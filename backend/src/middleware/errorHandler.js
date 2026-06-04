/**
 * Centralised error handler — must be registered LAST in app.js.
 * Catches any error passed via next(err).
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Joi validation errors come through as 400
  if (err.isJoi) {
    return res.status(400).json({
      message: 'Validation error',
      details: err.details.map((d) => d.message),
    });
  }

  // PostgreSQL unique violation (e.g. duplicate email)
  if (err.code === '23505') {
    return res.status(409).json({ message: 'A record with that value already exists.' });
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Referenced record does not exist.' });
  }

  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Internal server error.',
  });
};

module.exports = errorHandler;
