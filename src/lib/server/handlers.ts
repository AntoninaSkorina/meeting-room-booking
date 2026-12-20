import type { ApiErrorPayload, Booking, BookingInput } from '@/lib/api/types';
import { validateBooking } from '@/lib/domain/validation';
import { bookingStore } from './store';

export type HandlerResult<T> =
  | { status: number; body: T }
  | { status: number; body: ApiErrorPayload };

export function handleList(date: string | null): HandlerResult<{ bookings: Booking[] }> {
  if (!date) {
    return {
      status: 400,
      body: { code: 'BAD_REQUEST', message: 'Параметр date обязателен' },
    };
  }
  return { status: 200, body: { bookings: bookingStore.listByDate(date) } };
}

export function handleCreate(input: BookingInput): HandlerResult<{ booking: Booking }> {
  const existing = bookingStore.listByDate(input.date);
  const result = validateBooking(input, { existing, now: new Date() });

  if (!result.ok) {
    const hasConflict = result.errors.some((e) => e.code === 'CONFLICT');
    if (hasConflict) {
      const conflicting = existing.find((b) => b.start < input.end && input.start < b.end);
      return {
        status: 409,
        body: {
          code: 'CONFLICT',
          message: 'Выбранный слот уже занят',
          conflicting,
          errors: result.errors,
        },
      };
    }
    return {
      status: 422,
      body: { code: 'VALIDATION', message: 'Проверьте данные', errors: result.errors },
    };
  }

  const booking = bookingStore.create({
    date: input.date,
    start: input.start,
    end: input.end,
    title: input.title,
  });
  return { status: 201, body: { booking } };
}

export function handleUpdate(id: string, input: BookingInput): HandlerResult<{ booking: Booking }> {
  const current = bookingStore.getById(id);
  if (!current) {
    return { status: 404, body: { code: 'NOT_FOUND', message: 'Бронирование не найдено' } };
  }

  const existing = bookingStore.listByDate(input.date);
  const result = validateBooking(input, { existing, now: new Date(), excludeId: id });

  if (!result.ok) {
    const hasConflict = result.errors.some((e) => e.code === 'CONFLICT');
    if (hasConflict) {
      const conflicting = existing.find(
        (b) => b.id !== id && b.start < input.end && input.start < b.end,
      );
      return {
        status: 409,
        body: {
          code: 'CONFLICT',
          message: 'Выбранный слот уже занят',
          conflicting,
          errors: result.errors,
        },
      };
    }
    return {
      status: 422,
      body: { code: 'VALIDATION', message: 'Проверьте данные', errors: result.errors },
    };
  }

  const booking = bookingStore.update(id, {
    date: input.date,
    start: input.start,
    end: input.end,
    title: input.title,
  });
  return { status: 200, body: { booking: booking! } };
}

export function handleDelete(id: string): HandlerResult<null> {
  const removed = bookingStore.remove(id);
  if (!removed) {
    return { status: 404, body: { code: 'NOT_FOUND', message: 'Бронирование не найдено' } };
  }
  return { status: 204, body: null };
}
