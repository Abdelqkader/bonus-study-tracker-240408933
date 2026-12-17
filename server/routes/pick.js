import HttpError from '../middleware/HttpError.js';

// Copies only the allowed fields from the request body.
// Anything else (id, _id, createdAt, updatedAt, __v, ...) is ignored.
export default function pick(body, allowed) {
  if (body === undefined || body === null) return {};
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  const result = {};
  for (const key of allowed) {
    if (Object.hasOwn(body, key)) result[key] = body[key];
  }
  return result;
}
