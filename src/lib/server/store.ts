import type { Booking } from '@/lib/api/types';

// Singleton, чтобы переживал hot-reload в dev
const globalForStore = globalThis as unknown as { __bookingsStore?: Map<string, Booking> };
const store: Map<string, Booking> = globalForStore.__bookingsStore ?? new Map<string, Booking>();
globalForStore.__bookingsStore = store;

function seed() {
  if (store.size > 0) return;
  const today = new Date();
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(
      2,
      '0',
    )}`;
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const seeds: Booking[] = [
    { id: 'seed-1', date: fmt(today), start: '10:00', end: '11:00', title: 'Daily' },
    { id: 'seed-2', date: fmt(today), start: '14:00', end: '15:30', title: 'Ревью' },
    { id: 'seed-3', date: fmt(tomorrow), start: '09:30', end: '10:30', title: 'Планирование' },
  ];
  seeds.forEach((b) => store.set(b.id, b));
}

seed();

export const bookingStore = {
  listByDate(date: string): Booking[] {
    return [...store.values()]
      .filter((b) => b.date === date)
      .sort((a, b) => a.start.localeCompare(b.start));
  },
  getAll(): Booking[] {
    return [...store.values()];
  },
  getById(id: string): Booking | undefined {
    return store.get(id);
  },
  create(input: Omit<Booking, 'id'>): Booking {
    const booking: Booking = { ...input, id: crypto.randomUUID() };
    store.set(booking.id, booking);
    return booking;
  },
  update(id: string, input: Omit<Booking, 'id'>): Booking | undefined {
    if (!store.has(id)) return undefined;
    const booking: Booking = { ...input, id };
    store.set(id, booking);
    return booking;
  },
  remove(id: string): boolean {
    return store.delete(id);
  },
};
