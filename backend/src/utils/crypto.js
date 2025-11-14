const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const hashPassword = async (plain) => bcrypt.hash(plain, 12);
const comparePassword = (plain, hash) => bcrypt.compare(plain, hash);

const signAccessToken = (payload) =>
  jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.accessTokenTtl });

const signRefreshToken = (payload) =>
  jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: env.refreshTokenTtl });

const verifyAccessToken = (token) => jwt.verify(token, env.jwtAccessSecret);
const verifyRefreshToken = (token) => jwt.verify(token, env.jwtRefreshSecret);

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const base32Encode = (buffer) => {
  let bits = 0;
  let value = 0;
  let output = '';
  buffer.forEach((byte) => {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  });
  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }
  return output;
};

const generateTokenString = (bytes = 48) => crypto.randomBytes(bytes).toString('hex');

const generateTwoFactorSecret = (label = 'Geledek888', issuer = 'Geledek888') => {
  const buffer = crypto.randomBytes(20);
  const base32Secret = base32Encode(buffer);
  const otpauthUrl = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(label)}?secret=${base32Secret}&issuer=${encodeURIComponent(issuer)}`;
  return {
    secret: base32Secret,
    hexSecret: buffer.toString('hex'),
    otpauthUrl
  };
};
const generateNumericCode = (digits = 6) =>
  `${Math.floor(Math.random() * 10 ** digits)}`.padStart(digits, '0');

const generateTotp = (secretHex, digits = 6, step = 30, time = Date.now()) => {
  const counter = Math.floor(time / 1000 / step);
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', Buffer.from(secretHex, 'hex')).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits;
  return code.toString().padStart(digits, '0');
};

const verifyTotp = (secretHex, code, window = 1, digits = 6, step = 30) => {
  const now = Date.now();
  for (let errorWindow = -window; errorWindow <= window; errorWindow += 1) {
    const time = now + errorWindow * step * 1000;
    if (generateTotp(secretHex, digits, step, time) === code) {
      return true;
    }
  }
  return false;
};

module.exports = {
  hashPassword,
  comparePassword,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  generateTokenString,
  generateNumericCode,
  generateTwoFactorSecret,
  generateTotp,
  verifyTotp
};
