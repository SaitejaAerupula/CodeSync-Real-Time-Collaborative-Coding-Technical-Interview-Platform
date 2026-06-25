const AppError = require('../utils/AppError');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.isOperational ? err.message : 'Internal server error';

  if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR') {
    statusCode = 503;
    message = process.env.NODE_ENV === 'production'
      ? 'Database unavailable'
      : `Database error: ${err.message}. Run "npm run setup-db" then "npm run migrate" in the backend folder.`;
  }
  if (err.code === 'ER_NO_SUCH_TABLE') {
    statusCode = 503;
    message = process.env.NODE_ENV === 'production'
      ? 'Database not initialized'
      : 'Database tables missing. Run "npm run migrate" in the backend folder.';
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack, code: err.code }),
  });
};

const notFound = (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
};

module.exports = { errorHandler, notFound };
