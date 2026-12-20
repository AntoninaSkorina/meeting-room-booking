'use client';

import type { Booking } from '@/lib/api/types';
import { Button } from './ui/Button';

type Props = {
  bookings: Booking[];
  onEdit: (b: Booking) => void;
  onDelete: (b: Booking) => void;
  deletingId?: string | null;
  /** Для прошедших дат — скрываем действия */
  readOnly?: boolean;
};

export function BookingList({ bookings, onEdit, onDelete, deletingId, readOnly = false }: Props) {
  return (
    <ul className="divide-y divide-gray-200 rounded border border-gray-200 bg-white">
      {bookings.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="min-w-0">
            <p className="font-medium text-gray-900">
              {b.start}–{b.end}
            </p>
            {b.title && <p className="truncate text-sm text-gray-500">{b.title}</p>}
          </div>
          {!readOnly && (
            <div className="flex w-full gap-2 sm:w-auto">
              <Button variant="secondary" className="flex-1 sm:flex-none" onClick={() => onEdit(b)}>
                Изменить
              </Button>
              <Button
                variant="danger"
                className="flex-1 sm:flex-none"
                loading={deletingId === b.id}
                onClick={() => onDelete(b)}
              >
                Удалить
              </Button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
