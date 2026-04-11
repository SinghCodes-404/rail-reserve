/**
 * Error Handler Middleware
 * ========================
 * Centralized error handling for the Express application.
 * This middleware catches all errors passed via next(err) in route handlers.
 * 
 * Features:
 *   - Standardized error response formatting
 *   - Automatic HTTP status code mapping
 *   - Stack trace logging in development mode
 *   - Console error logging for debugging
 */

/**
 * Global error handler middleware
 * 
 * Usage in routes/controllers:
 *   try {
 *     // some operation
 *   } catch (err) {
 *     next(err);  // Pass to error handler
 *   }
 * 
 * @param {Error} err - The error object
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function errorHandler(err, req, res, next) {
  // Determine HTTP status code
  // If error has a status property, use it; otherwise default to 500
  const statusCode = err.status || err.statusCode || 500;
  
  // Log the error to console for debugging
  console.error('[ErrorHandler] Caught error:', {
    status: statusCode,
    message: err.message,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });
  
  // In development, also log the full stack trace
  if (process.env.NODE_ENV === 'development') {
    console.error('[ErrorHandler] Stack trace:', err.stack);
  }
  
  // Build response object
  const response = {
    error: err.message || 'Internal Server Error',
    status: statusCode,
    timestamp: new Date().toISOString()
  };
  
  // In development, include stack trace in response
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }
  
  // Send error response
  res.status(statusCode).json(response);
}

module.exports = errorHandler;
