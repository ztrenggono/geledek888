const prisma = require('../lib/prisma');
const { verifyAccessToken } = require('../utils/crypto');
const { unauthorized, forbidden } = require('../utils/errors');

const authenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw unauthorized('Missing authorization header');
    }
    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, status: true }
    });
    if (!user) {
      throw unauthorized('User not found');
    }
    if (user.status !== 'active') {
      throw forbidden('Account is not active');
    }
    req.user = { id: user.id, role: user.role };
    next();
  } catch (error) {
    next(error.statusCode ? error : unauthorized('Invalid or expired token'));
  }
};

const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(unauthorized());
  }
  if (roles.length > 0 && !roles.includes(req.user.role)) {
    return next(forbidden());
  }
  return next();
};

module.exports = {
  authenticate,
  authorize
};
