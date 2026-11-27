import { ErrorCode, type ErrorCodeValue } from './errorCodes';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCodeValue,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static validation(message: string, details?: unknown) {
    return new AppError(400, ErrorCode.Validation, message, details);
  }
  static invalidCredentials() {
    return new AppError(401, ErrorCode.InvalidCredentials, 'Invalid email or password.');
  }
  static tokenExpired() {
    return new AppError(401, ErrorCode.TokenExpired, 'Access token expired.');
  }
  static sessionExpired() {
    return new AppError(401, ErrorCode.SessionExpired, 'Your session has expired. Please sign in again.');
  }
  static unauthorized() {
    return new AppError(401, ErrorCode.Unauthorized, 'Authentication required.');
  }
  static forbidden(message = 'You do not have permission to perform this action.') {
    return new AppError(403, ErrorCode.Forbidden, message);
  }
  static schoolSuspended() {
    return new AppError(403, ErrorCode.SchoolSuspended, 'This school account is suspended.');
  }
  static schoolPending() {
    return new AppError(
      403,
      ErrorCode.SchoolPending,
      'Your school registration is awaiting approval. You will be able to sign in once it is approved.',
    );
  }
  static conflict(message: string) {
    return new AppError(409, ErrorCode.Conflict, message);
  }
  static notConfigured(message: string) {
    return new AppError(503, ErrorCode.NotConfigured, message);
  }
  static notFound(message = 'Resource not found.') {
    return new AppError(404, ErrorCode.NotFound, message);
  }
}
