'use client';

import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { ru, enUS } from 'date-fns/locale';
import { format as formatDateFns } from 'date-fns';
import type { Locale } from 'date-fns';
import 'react-day-picker/style.css';
import { Calendar } from 'lucide-react';

const LOCALES: Record<string, Locale> = {
  ru,
  en: enUS,
};

type Props = {
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
  /** Код языка: 'ru' (по умолчанию) или 'en' */
  localeCode?: string;
};

function parseDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DatePicker({ value, onChange, localeCode = 'ru' }: Props) {
  const [open, setOpen] = useState(false);
  const locale = LOCALES[localeCode] ?? ru;
  const selected = parseDate(value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full min-w-0 items-center justify-between rounded border border-gray-300 bg-white px-3 py-2 text-left text-sm focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span>{value || 'Выберите дату'}</span>
        <span aria-hidden className="text-gray-400">
          <Calendar size={16} />
        </span>
      </button>

      {open && (
        <>
          {/* Клик по фону закрывает */}
          <div className="fixed inset-0 z-[65]" onClick={() => setOpen(false)} aria-hidden />
          <div
            className="fixed top-20 z-[70] mx-auto max-w-[calc(100vw-1rem)] overflow-auto rounded border border-gray-200 bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:z-[70] sm:mt-1"
            role="dialog"
            aria-label="Выбор даты"
          >
            <DayPicker
              mode="single"
              selected={selected}
              onSelect={(day) => {
                if (day) {
                  onChange(formatDate(day));
                  setOpen(false);
                }
              }}
              locale={locale}
              weekStartsOn={1}
              showOutsideDays
              formatters={{
                formatCaption: (month, options) => {
                  const raw = formatDateFns(month, 'LLLL yyyy', { locale: options?.locale });
                  return raw.charAt(0).toUpperCase() + raw.slice(1);
                },
                formatWeekdayName: (day, options) =>
                  formatDateFns(day, 'EEEEEE', { locale: options?.locale }),
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
