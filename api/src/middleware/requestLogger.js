/**
 * Request Logger Middleware
 * =========================
 * Logs all incoming HTTP requests using Morgan logger.
 * 
 * Modes:
 *   - Development: 'dev' format (concise colored output)
 *   - Production: 'combined' format (detailed Apache Combined Log Format)
 */

const morgan = require('morgan');

/**
 * Determine log format based on environment
 * Development uses compact 'dev' format for quick debugging
 * Production uses detailed 'combined' format for comprehensive logging
 */
const format = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';

/**
 * Create and export Morgan middleware
 * Automatically logs:
 *   - HTTP method (GET, POST, etc.)
 *   - URL path
 *   - HTTP status code
 *   - Response time
 *   - Response size (in production)
 */
const requestLogger = morgan(format);

module.exports = requestLogger;
