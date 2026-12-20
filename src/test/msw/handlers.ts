import { http, HttpResponse } from 'msw';
import type { Booking } from '@/lib/api/types';

let bookings: Booking[] = [];

export const handlers = [
  http.get('/api/bookings', ({ request }) => {
    const url = new URL(request.url);
    const date = url.searchParams.get('date');
    return HttpResponse.json({
      bookings: bookings.filter((b) => b.date === date),
    });
  }),

  http.post('/api/bookings', async ({ request }) => {
    const body = (await request.json()) as Omit<Booking, 'id'>;
    const booking: Booking = { ...body, id: crypto.randomUUID() };
    bookings.push(booking);
    return HttpResponse.json({ booking }, { status: 201 });
  }),

  http.patch('/api/bookings/:id', async ({ request, params }) => {
    const id = String(params.id);
    const body = (await request.json()) as Omit<Booking, 'id'>;
    const index = bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      return HttpResponse.json(
        { code: 'NOT_FOUND', message: 'Бронирование не найдено' },
        { status: 404 },
      );
    }
    const updated: Booking = { ...body, id };
    bookings[index] = updated;
    return HttpResponse.json({ booking: updated });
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

/** Сброс/сидирование in-memory состояния между тестами */
export function resetMockBookings(seed: Booking[] = []) {
  bookings = [...seed];
}
