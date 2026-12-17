// An error that already knows its HTTP status.
// Routes throw it; the central error handler turns it into JSON.
export default class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    if (details !== undefined) this.details = details;
  }
}
