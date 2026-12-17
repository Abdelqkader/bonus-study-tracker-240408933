// The one helper that wraps fetch(). Components never call fetch() directly.
// Every URL is relative (/api/...): no host name and no port in the client.

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  const options = { method, signal, headers: { Accept: 'application/json' } };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection.', 0);
  }

  // 204 No Content: nothing to parse.
  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // The API always answers { error: { status, message, details } }.
    const message = data?.error?.message ?? `Request failed with status ${response.status}`;
    const details = Array.isArray(data?.error?.details) ? data.error.details : [];
    throw new ApiError(message, response.status, details);
  }
  return data;
}

// Builds "?a=1&b=2" from an object, leaving out empty values.
export function toQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value !== null && value !== undefined) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}
