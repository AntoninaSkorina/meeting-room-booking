import { describe, expect, it } from 'vitest';
import { validateBooking } from './validation';
import type { Booking } from '@/lib/api/types';

const now = new Date('2025-06-10T12:00:00');
const base = { date: '2025-06-11', start: '10:00', end: '11:00', title: 'Sync' };

const existing: Booking[] = [
  { id: 'b1', date: '2025-06-11', start: '11:00', end: '12:00' },
  { id: 'b2', date: '2025-06-11', start: '14:00', end: '15:00' },
];

describe('validateBooking', () => {
  it('ok for valid slot', () => {
    expect(validateBooking(base, { existing, now }).ok).toBe(true);
  });

  it('touching boundaries is allowed', () => {
    const res = validateBooking({ ...base, start: '12:00', end: '13:00' }, { existing, now });
    expect(res.ok).toBe(true);
  });

  it('start >= end fails', () => {
    const res = validateBooking({ ...base, start: '11:00', end: '11:00' }, { existing, now });
    expect(res.ok).toBe(false);
  });

  it('outside workday fails', () => {
    const res = validateBooking({ ...base, start: '08:00', end: '09:00' }, { existing, now });
    expect(res.ok).toBe(false);
  });

  it('too short / too long', () => {
    expect(validateBooking({ ...base, start: '10:00', end: '10:20' }, { existing, now }).ok).toBe(
      false,
    );
    expect(validateBooking({ ...base, start: '10:00', end: '12:30' }, { existing, now }).ok).toBe(
      false,
    );
  });

  it('conflict is detected', () => {
    const res = validateBooking({ ...base, start: '11:30', end: '12:30' }, { existing, now });
    expect(res.ok).toBe(false);
  });

  it('excludeId ignores self', () => {
    const res = validateBooking(
      { ...base, start: '11:00', end: '12:00' },
      { existing, now, excludeId: 'b1' },
    );
    expect(res.ok).toBe(true);
  });

  it('past time fails for today', () => {
    const res = validateBooking(
      { ...base, date: '2025-06-10', start: '10:00', end: '11:00' },
      { existing: [], now },
    );
    expect(res.ok).toBe(false);
  });
});
