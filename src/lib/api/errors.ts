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

export function getErrorInfo(e: unknown): { message: string; fieldErrors: ValidationErrorItem[] } {
  if (e instanceof ConflictError) {
    const range = e.conflicting ? ` (${e.conflicting.start}–${e.conflicting.end})` : '';
    return {
      message: `Слот уже занят${range}. Список броней обновлён — выберите другое время.`,
      fieldErrors: e.errors ?? [],
    };
  }
  if (e instanceof ValidationError) {
    return {
      message: e.message || 'Проверьте данные формы',
      fieldErrors: e.errors ?? [],
    };
  }
  if (e instanceof NotFoundError) {
    return {
      message: 'Бронирование не найдено — возможно, оно уже удалено. Список обновлён.',
      fieldErrors: [],
    };
  }
  if (e instanceof NetworkError) {
    return {
      message: 'Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.',
      fieldErrors: [],
    };
  }
  if (e instanceof ApiError) {
    return {
      message: e.message || `Ошибка сервера (${e.status}). Попробуйте ещё раз.`,
      fieldErrors: e.errors ?? [],
    };
  }
  return {
    message: 'Не удалось сохранить бронирование. Попробуйте ещё раз.',
    fieldErrors: [],
  };
}
