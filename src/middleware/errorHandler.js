/**
 * NOIZY.ai - Error Handler Middleware
 */

export function errorHandler(error, c) {
  const requestId = c.get('requestId') || 'unknown';

  console.error(`[${requestId}] Error:`, {
    message: error.message,
    stack: error.stack,
    path: c.req.path,
    method: c.req.method,
  });

  // Zod validation errors
  if (error.name === 'ZodError') {
    return c.json({
      error: 'Validation Error',
      message: 'Invalid request data',
      code: 'VALIDATION_ERROR',
      details: error.errors.map(e => ({
        path: e.path.join('.'),
        message: e.message,
      })),
      requestId,
    }, 400);
  }

  // Custom API errors
  if (error.status && error.code) {
    return c.json({
      error: error.name || 'Error',
      message: error.message,
      code: error.code,
      requestId,
    }, error.status);
  }

  // Database errors
  if (error.message?.includes('D1_ERROR') || error.message?.includes('SQLITE')) {
    return c.json({
      error: 'Database Error',
      message: 'An error occurred while processing your request',
      code: 'DATABASE_ERROR',
      requestId,
    }, 500);
  }

  // Default error
  return c.json({
    error: 'Internal Server Error',
    message: c.env.ENVIRONMENT === 'development' ? error.message : 'An unexpected error occurred',
    code: 'INTERNAL_ERROR',
    requestId,
  }, 500);
}

export class ApiError extends Error {
  constructor(message, status = 400, code = 'ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export class NotFoundError extends ApiError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Access denied') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'Resource already exists') {
    super(message, 409, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class ValidationError extends ApiError {
  constructor(message = 'Validation failed', details = []) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
    this.details = details;
  }
}
