class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

const notFound = (message = 'Resource not found') => new AppError(message, 404);
const badRequest = (message = 'Bad request', details) => new AppError(message, 400, details);
const unauthorized = (message = 'Unauthorized') => new AppError(message, 401);
const forbidden = (message = 'Forbidden') => new AppError(message, 403);

module.exports = {
  AppError,
  notFound,
  badRequest,
  unauthorized,
  forbidden
};
