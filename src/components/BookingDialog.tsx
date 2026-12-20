'use client';

import { useEffect } from 'react';
import type { Booking, BookingInput, ValidationErrorItem } from '@/lib/api/types';
import { BookingForm } from './BookingForm';

type Props = {
  open: boolean;
  initial?: Booking;
  defaultDate: string;
  submitting: boolean;
  serverError: string | null;
  serverFieldErrors?: ValidationErrorItem[];
  onSubmit: (input: BookingInput) => void;
  onClose: () => void;
};

export function BookingDialog({
  open,
  initial,
  defaultDate,
  submitting,
  serverError,
  serverFieldErrors,
  onSubmit,
  onClose,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="presentation"
    >
      {/* Клик по фону закрывает модалку */}
      <button
        type="button"
        aria-label="Закрыть модальное окно"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={() => {
          if (!submitting) onClose();
        }}
        tabIndex={-1}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="relative w-full max-w-md rounded bg-white p-5 shadow-xl"
      >
        <h2 id="dialog-title" className="mb-4 text-lg font-semibold text-gray-900">
          {initial ? 'Редактировать бронирование' : 'Новое бронирование'}
        </h2>
        <BookingForm
          initial={initial}
          defaultDate={defaultDate}
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
