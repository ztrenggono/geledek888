const prisma = require('../lib/prisma');
const env = require('../config/env');
const {
  hashPassword,
  comparePassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateTokenString,
  generateNumericCode,
  generateTwoFactorSecret,
  verifyTotp
} = require('../utils/crypto');
const { ttlToMs } = require('../utils/time');
const { sanitizeUser } = require('../utils/serializers');
const { badRequest, unauthorized } = require('../utils/errors');

const twoFactorWindow = Math.max(1, Math.floor(env.twoFactorWindow / 30));

const buildTokens = async (userId, role, refreshSource) => {
  const basePayload = { sub: userId, role };
  const accessToken = signAccessToken(basePayload);
  const refreshToken = signRefreshToken({ ...basePayload, type: 'refresh', source: refreshSource });
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + ttlToMs(env.refreshTokenTtl));
  await prisma.refreshToken.create({ data: { tokenHash, userId, expiresAt } });
  return { accessToken, refreshToken };
};

const register = async ({ username, email, password, fullName }) => {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }]
    }
  });
  if (existing) {
    throw badRequest('Email or username already in use');
  }
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      passwordHash,
      fullName
    }
  });
  const emailTokenValue = generateTokenString(24);
  await prisma.emailVerificationToken.create({
    data: {
      token: emailTokenValue,
      userId: user.id,
      expiresAt: new Date(Date.now() + env.emailVerificationTtl * 1000)
    }
  });
  const tokens = await buildTokens(user.id, user.role, 'register');
  return {
    user: sanitizeUser(user),
    ...tokens,
    emailVerificationToken: emailTokenValue
  };
};

const login = async ({ identifier, password, twoFactorCode }) => {
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier.toLowerCase() }, { username: identifier.toLowerCase() }]
    }
  });
  if (!user) {
    throw unauthorized('Invalid credentials');
  }
  const passwordValid = await comparePassword(password, user.passwordHash);
  if (!passwordValid) {
    throw unauthorized('Invalid credentials');
  }
  if (user.twoFactorEnabled) {
    if (!twoFactorCode) {
      throw badRequest('Two-factor code required');
    }
    const totpValid = verifyTotp(user.twoFactorSecret, twoFactorCode, twoFactorWindow);
    if (!totpValid) {
      throw unauthorized('Invalid two-factor code');
    }
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });
  const tokens = await buildTokens(user.id, user.role, 'login');
  return {
    user: sanitizeUser(user),
    ...tokens
  };
};

const refreshSession = async (refreshToken) => {
  if (!refreshToken) {
    throw unauthorized('Missing refresh token');
  }
  const payload = verifyRefreshToken(refreshToken);
  if (payload.type !== 'refresh') {
    throw unauthorized('Invalid refresh token');
  }
  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw unauthorized('Refresh token expired');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.status !== 'active') {
    throw unauthorized('User no longer active');
  }
  await prisma.refreshToken.update({ where: { tokenHash }, data: { revokedAt: new Date() } });
  const tokens = await buildTokens(user.id, user.role, 'refresh');
  return { user: sanitizeUser(user), ...tokens };
};

const logout = async (refreshToken) => {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });
};

const requestPasswordReset = async (email) => {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    return { message: 'If the email exists, a reset link will be sent.' };
  }
  const tokenValue = generateTokenString(24);
  await prisma.passwordResetToken.create({
    data: {
      token: tokenValue,
      userId: user.id,
      expiresAt: new Date(Date.now() + env.passwordResetTtl * 1000)
    }
  });
  return { token: tokenValue };
};

const resetPassword = async ({ token, password }) => {
  const record = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw badRequest('Invalid or expired reset token');
  }
  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { token }, data: { usedAt: new Date() } })
  ]);
};

const verifyEmail = async (token) => {
  const record = await prisma.emailVerificationToken.findUnique({ where: { token } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw badRequest('Invalid or expired verification token');
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
    prisma.emailVerificationToken.update({ where: { token }, data: { usedAt: new Date() } })
  ]);
};

const enableTwoFactor = async (userId) => {
  const { secret, hexSecret, otpauthUrl } = generateTwoFactorSecret('Geledek888', 'Geledek888');
  await prisma.user.update({ where: { id: userId }, data: { twoFactorSecret: hexSecret, twoFactorEnabled: false } });
  return { secret, otpauthUrl };
};

const confirmTwoFactor = async (userId, code) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.twoFactorSecret) {
    throw badRequest('Two-factor is not initialized');
  }
  if (!verifyTotp(user.twoFactorSecret, code, twoFactorWindow)) {
    throw unauthorized('Invalid two-factor code');
  }
  await prisma.user.update({ where: { id: userId }, data: { twoFactorEnabled: true } });
};

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
  enableTwoFactor,
  confirmTwoFactor
};
