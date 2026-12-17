import HttpError from './HttpError.js';

// Every URL that no router matched becomes a JSON 404 (never an HTML page).
export default function notFound(req, res, next) {
  next(new HttpError(404, `Cannot ${req.method} ${req.originalUrl}`));
}
