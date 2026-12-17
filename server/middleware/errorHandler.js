import mongoose from 'mongoose';
import HttpError from './HttpError.js';

// Converts any error into an HttpError with a safe, public message.
function toHttpError(err) {
  if (err instanceof HttpError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.kind === 'ObjectId' || e.name === 'CastError' ? `Invalid value for ${e.path}` : e.message,
    }));
    return new HttpError(400, 'Validation failed', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new HttpError(400, 'Invalid id', [{ field: err.path === '_id' ? 'id' : err.path, message: `"${err.value}" is not a valid id` }]);
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyValue ?? err.keyPattern ?? {});
    return new HttpError(
      409,
      'Duplicate value',
      fields.map((field) => ({ field, message: `This ${field} is already used` })),
    );
  }

  // express.json() raises a SyntaxError with type "entity.parse.failed".
  if (err?.type === 'entity.parse.failed') {
    return new HttpError(400, 'Invalid JSON');
  }

  // Other errors created by body parsing (too large, wrong charset, ...) carry a 4xx status.
  if (Number.isInteger(err?.status) && err.status >= 400 && err.status < 500 && err.expose) {
    return new HttpError(err.status, err.message);
  }

  return null;
}

// The single error-handling middleware. Express recognises it by its 4 parameters.
// It is registered LAST in app.js.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    // The response already started: let Express close the connection.
    return next(err);
  }

  let httpError = toHttpError(err);
  if (!httpError) {
    // Unknown problem: log everything on the server, send only a generic message.
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
    httpError = new HttpError(500, 'Something went wrong on the server');
  }

  // One shape for every failure; details is always an array (empty when there is nothing to add).
  const body = {
    error: {
      status: httpError.status,
      message: httpError.message,
      details: httpError.details ?? [],
    },
  };

  res.status(httpError.status).json(body);
}
