'use client';

import { getTodayString } from '@/lib/domain/time';
import { DatePicker } from './DatePicker';

type Props = {
  value: string;
  onChange: (date: string) => void;
};

export function BookingCalendar({ value, onChange }: Props) {
  const today = getTodayString();

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <label htmlFor="booking-date" className="text-sm font-medium text-gray-700">
        Дата
      </label>
      <div className="w-full sm:w-48">
        <DatePicker value={value} onChange={onChange} />
      </div>
      <button
        type="button"
        onClick={() => onChange(today)}
        className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600 sm:w-auto"
      >
        Сегодня
      </button>
    </div>
  );
}
