// An error we THROW ON PURPOSE, carrying the HTTP status to answer with.
// WHY: services say "this is a 404" without knowing anything about Express;
// the error-handling middleware translates it into an HTTP response in one place.
class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details; // optional, e.g. a list of field errors
  }
}

module.exports = AppError;
