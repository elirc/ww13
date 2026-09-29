/**
 * What this file does:
 * Defines typed HTTP-facing errors so validation, auth, and domain failures map to stable status codes.
 * What calls it:
 * Validation modules, request-context helpers, and services.
 * What it calls:
 * No downstream modules.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Throwing plain strings from business logic and forcing route handlers to guess the right status code.
 */

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export class AuthenticationError extends ApiError {
  constructor(message = "Authentication required") {
    super(401, message, "UNAUTHENTICATED");
  }
}

export class AuthorizationError extends ApiError {
  constructor(message = "You do not have permission to perform this action") {
    super(403, message, "FORBIDDEN");
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, details?: unknown) {
    super(422, message, "VALIDATION_ERROR", details);
  }
}

export class ConflictError extends ApiError {
  constructor(message: string) {
    super(409, message, "CONFLICT");
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string) {
    super(404, message, "NOT_FOUND");
  }
}
