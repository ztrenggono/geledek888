const logger = require('../utils/logger');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    logger.error(err);
  }
  res.status(statusCode).json({
    message: err.message || 'Internal server error',
    details: err.details
  });
};

module.exports = errorHandler;
