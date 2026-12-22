import { http, HttpResponse } from 'msw';
import type { Booking } from '@/lib/api/types';

let bookings: Booking[] = [];
let forceError: { status: number; body: unknown } | null = null;

export const handlers = [
  http.get('/api/bookings', ({ request }) => {
    const url = new URL(request.url);
    const date = url.searchParams.get('date');
    return HttpResponse.json({ bookings: bookings.filter((b) => b.date === date) });
  }),

  http.post('/api/bookings', async ({ request }) => {
    if (forceError)
      return HttpResponse.json(forceError.body as object, { status: forceError.status });
    const body = (await request.json()) as Omit<Booking, 'id'>;
    const conflict = bookings.find(
      (b) => b.date === body.date && b.start < body.end && body.start < b.end,
    );
    if (conflict) {
      return HttpResponse.json(
        {
          code: 'CONFLICT',
          message: 'Выбранный слот уже занят',
          conflicting: conflict,
          errors: [{ field: 'form', code: 'CONFLICT', message: 'Слот занят' }],
        },
        { status: 409 },
      );
    }
    const booking: Booking = { ...body, id: crypto.randomUUID() };
    bookings.push(booking);
    return HttpResponse.json({ booking }, { status: 201 });
  }),

  http.patch('/api/bookings/:id', async ({ request, params }) => {
    if (forceError)
      return HttpResponse.json(forceError.body as object, { status: forceError.status });
    const id = String(params.id);
    const body = (await request.json()) as Omit<Booking, 'id'>;
    const index = bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Бронирование не найдено' },
        { status: 404 },
      );
    }
    bookings[index] = { ...body, id };
    return HttpResponse.json({ booking: bookings[index] });
  }),

  http.delete('/api/bookings/:id', ({ params }) => {
    const id = String(params.id);
    const index = bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Бронирование не найдено' },
        { status: 404 },
      );
    }
    bookings.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];

export function resetMockBookings(seed: Booking[] = []) {
  bookings = [...seed];
  forceError = null;
}

export function forceNextError(status: number, body: unknown) {
  forceError = { status, body };
}
