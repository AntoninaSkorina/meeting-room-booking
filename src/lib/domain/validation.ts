import type { Booking, BookingInput, ValidationErrorItem } from '@/lib/api/types';
import {
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
  durationMinutes,
  intervalsOverlap,
  isPastDateTime,
  isValidDateFormat,
  isValidTimeFormat,
  isWithinWorkday,
  toMinutes,
} from './time';

export type ValidationContext = {
  existing: Booking[];
  now: Date;
  /** При редактировании — id текущей брони, чтобы не конфликтовать сама с собой. */
  excludeId?: string;
};

export type ValidationResult = { ok: true } | { ok: false; errors: ValidationErrorItem[] };

export function validateBooking(input: BookingInput, ctx: ValidationContext): ValidationResult {
  const errors: ValidationErrorItem[] = [];

  if (!isValidDateFormat(input.date)) {
    errors.push({ field: 'date', code: 'INVALID_DATE', message: 'Некорректная дата' });
  }

  if (!isValidTimeFormat(input.start)) {
    errors.push({ field: 'start', code: 'INVALID_TIME', message: 'Некорректное время начала' });
  }
  if (!isValidTimeFormat(input.end)) {
    errors.push({ field: 'end', code: 'INVALID_TIME', message: 'Некорректное время окончания' });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const startMin = toMinutes(input.start);
  const endMin = toMinutes(input.end);

  // Правило 2: start < end
  if (startMin >= endMin) {
    errors.push({
      field: 'end',
      code: 'START_NOT_BEFORE_END',
      message: 'Время окончания должно быть позже времени начала',
    });
  }

  // Правило 1: в пределах рабочего дня
  if (!isWithinWorkday(input.start, input.end)) {
    errors.push({
      field: 'start',
      code: 'OUTSIDE_WORKDAY',
      message: 'Время должно быть в пределах рабочего дня 09:00–18:00',
    });
  }

  // Правила 3–4: длительность
  if (startMin < endMin) {
    const dur = durationMinutes(input.start, input.end);
    if (dur < MIN_DURATION_MIN) {
      errors.push({
        field: 'end',
        code: 'TOO_SHORT',
        message: `Минимальная длительность — ${MIN_DURATION_MIN} минут`,
      });
    }
    if (dur > MAX_DURATION_MIN) {
      errors.push({
        field: 'end',
        code: 'TOO_LONG',
        message: `Максимальная длительность — ${MAX_DURATION_MIN} минут`,
      });
    }
  }

  // Правило 6: не в прошлом
  if (isPastDateTime(input.date, input.start, ctx.now)) {
    errors.push({
      field: 'start',
      code: 'IN_PAST',
      message: 'Нельзя бронировать прошедшее время',
    });
  }

  // Правило 5 + 7: пересечения, исключая саму себя
  if (startMin < endMin) {
    const conflict = ctx.existing.find(
      (b) =>
        b.date === input.date &&
        b.id !== ctx.excludeId &&
        intervalsOverlap({ start: input.start, end: input.end }, { start: b.start, end: b.end }),
    );
    if (conflict) {
      errors.push({
        field: 'form',
        code: 'CONFLICT',
        message: `Слот пересекается с бронью ${conflict.start}–${conflict.end}`,
      });
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true };
}
