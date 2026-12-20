import { ApiError, ConflictError, NetworkError, NotFoundError, ValidationError } from './errors';
import type { ApiErrorPayload, Booking, BookingInput } from './types';

async function parseError(res: Response): Promise<never> {
  let payload: ApiErrorPayload;
  try {
    payload = (await res.json()) as ApiErrorPayload;
  } catch {
    payload = { code: 'SERVER', message: `Ошибка сервера (${res.status})` };
  }
  if (res.status === 409) throw new ConflictError(payload);
  if (res.status === 422 || res.status === 400) throw new ValidationError(payload);
  if (res.status === 404) throw new NotFoundError(payload);
  throw new ApiError(res.status, payload);
}

async function request<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch (e) {
    throw new NetworkError(e);
  }
  if (!res.ok) return parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const bookingsApi = {
  async list(date: string): Promise<Booking[]> {
    const data = await request<{ bookings: Booking[] }>(
      `/api/bookings?date=${encodeURIComponent(date)}`,
    );
    return data.bookings;
  },

  async create(input: BookingInput): Promise<Booking> {
    const data = await request<{ booking: Booking }>('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return data.booking;
  },

  async update(id: string, input: BookingInput): Promise<Booking> {
    const data = await request<{ booking: Booking }>(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return data.booking;
  },

  async remove(id: string): Promise<void> {
    await request<void>(`/api/bookings/${id}`, { method: 'DELETE' });
  },
};
