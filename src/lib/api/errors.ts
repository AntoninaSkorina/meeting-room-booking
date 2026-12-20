import type { ApiErrorPayload, Booking, ValidationErrorItem } from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorPayload['code'];
  readonly errors?: ValidationErrorItem[];
  readonly conflicting?: Booking;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.errors = payload.errors;
    this.conflicting = payload.conflicting;
  }
}

export class ConflictError extends ApiError {
  constructor(payload: ApiErrorPayload) {
    super(409, payload);
    this.name = 'ConflictError';
  }
}

export class ValidationError extends ApiError {
  constructor(payload: ApiErrorPayload) {
    super(422, payload);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends ApiError {
  constructor(payload: ApiErrorPayload) {
    super(404, payload);
    this.name = 'NotFoundError';
  }
}

export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Не удалось связаться с сервером');
    this.name = 'NetworkError';
    this.cause = cause;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
