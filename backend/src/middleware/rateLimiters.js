const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const baseOptions = {
  windowMs: env.rateLimitWindowMs,
  standardHeaders: true,
  legacyHeaders: false
};

const authLimiter = rateLimit({
  ...baseOptions,
  max: Math.max(20, Math.floor(env.rateLimitMax / 2)),
  message: 'Too many authentication attempts, please try again later.'
});

const apiLimiter = rateLimit({
  ...baseOptions,
  max: env.rateLimitMax,
  message: 'Too many requests, please slow down.'
});

module.exports = {
  authLimiter,
  apiLimiter
};
