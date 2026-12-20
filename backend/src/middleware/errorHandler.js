import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (res.headersSent) return;

  let status = 500;
  let message = 'Internal server error.';
  let details = undefined;

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
    details = err.details;
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON.';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  } else if (err?.number === 2627 || err?.number === 2601) {
    status = 409;
    message = 'A record with the same unique value already exists.';
  } else if (err?.number === 547) {
    status = 409;
    message = 'This action conflicts with related records.';
  } else if (err?.name === 'RequestError' || err?.name === 'ConnectionError') {
    status = 503;
    message = 'Database error. Please try again later.';
  }

  if (status >= 500) {
    console.error('[error]', err);
  }

  const body = { success: false, message };
  if (details !== undefined) body.details = details;
  if (!env.isProduction && status >= 500 && err?.message) body.error = err.message;

  res.status(status).json(body);
}
