const AppError = require('../errors/AppError');

// Runs when no route matched.
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express recognises an error handler by its FOUR arguments, so keep `next` even if unused.
// Express 5 forwards errors from async functions here automatically.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Known, intentional errors: safe to show the message to the client.
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, details: err.details });
  }

  // Malformed JSON body sent by a client is their mistake (400), not ours (500).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  // Anything else is a bug or an infrastructure failure. Log the full error for us,
  // but send a generic message so internals (SQL, stack traces) never leak to clients.
  console.error('Unhandled error:', err);
  return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}

module.exports = { notFound, errorHandler };
