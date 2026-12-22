function errorHandler(err, req, res, next) {
  const statusCode = err.status || err.statusCode || 500;

  console.error('[ErrorHandler] Caught error:', {
    status: statusCode,
    message: err.message,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  if (process.env.NODE_ENV === 'development') {
    console.error('[ErrorHandler] Stack trace:', err.stack);
  }

  const response = {
    error: err.message || 'Internal Server Error',
    status: statusCode,
    timestamp: new Date().toISOString()
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
