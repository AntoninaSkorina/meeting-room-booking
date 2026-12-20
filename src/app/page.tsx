'use client';

import { useEffect, useState } from 'react';
import { BookingCalendar } from '@/components/BookingCalendar';
import { BookingList } from '@/components/BookingList';
import { BookingDialog } from '@/components/BookingDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { useBookingMutations, useBookings } from '@/hooks/useBookings';
import { isApiError } from '@/lib/api/errors';
import type { Booking, BookingInput, ValidationErrorItem } from '@/lib/api/types';
import { getTodayString } from '@/lib/domain/time';

export default function HomePage() {
  const [date, setDate] = useState(getTodayString());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Booking | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverFieldErrors, setServerFieldErrors] = useState<ValidationErrorItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Booking | null>(null);

  const { data, isLoading, isError, refetch } = useBookings(date);
  const { create, update, remove } = useBookingMutations(date);

  const bookings = data ?? [];
  const submitting = create.isPending || update.isPending;

  // Прошедшая ли выбранная дата
  const today = getTodayString();
  const isPastDate = date < today;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // ... openCreate / openEdit / closeDialog / submit / confirmDelete ...

  const openCreate = () => {
    if (isPastDate) return;
    setEditing(undefined);
    setServerError(null);
    setServerFieldErrors([]);
    setDialogOpen(true);
  };

  const openEdit = (b: Booking) => {
    if (isPastDate) return;
    setEditing(b);
    setServerError(null);
    setServerFieldErrors([]);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (submitting) return;
    setDialogOpen(false);
    setEditing(undefined);
    setServerError(null);
    setServerFieldErrors([]);
  };

  const submit = async (input: BookingInput) => {
    setServerError(null);
    setServerFieldErrors([]);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, input });
      } else {
        await create.mutateAsync(input);
      }
      setDialogOpen(false);
      setEditing(undefined);
      setToast('Бронирование сохранено');
    } catch (e) {
      if (isApiError(e)) {
        const fieldErrors = e.errors ?? [];
        setServerFieldErrors(fieldErrors);

        const hasFormLevel = fieldErrors.some((fe) => fe.field === 'form');
        if (e.code === 'CONFLICT' || hasFormLevel) {
          const conflictingText = e.conflicting
            ? ` (${e.conflicting.start}–${e.conflicting.end})`
            : '';
          setServerError(`${e.message}${conflictingText}. Выберите другое время.`);
          setToast('Слот уже занят — список броней обновлён');
        } else {
          setServerError(null);
        }
      } else {
        setServerError('Не удалось сохранить бронирование');
      }
    }
  };

  const onDelete = (b: Booking) => {
    if (isPastDate) return;
    setPendingDelete(b);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    try {
      await remove.mutateAsync(target.id);
      setToast('Бронирование удалено');
    } catch (e) {
      setToast(isApiError(e) ? e.message : 'Не удалось удалить');
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 sm:text-xl">
            Бронирование переговорной
          </h1>
          <p className="text-sm text-gray-500">Рабочий день 09:00–18:00</p>
        </div>
        <Button onClick={openCreate} disabled={isPastDate} className="w-full sm:w-auto">
          + Новое бронирование
        </Button>
      </header>

      <section className="mb-4">
        <BookingCalendar value={date} onChange={setDate} />
        {isPastDate && (
          <p className="mt-2 text-sm text-amber-600">
            Выбрана прошедшая дата — доступен только просмотр.
          </p>
        )}
      </section>

      {isLoading && (
        <div aria-busy="true" className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded bg-gray-200" />
          ))}
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          Не удалось загрузить бронирования.{' '}
          <button type="button" onClick={() => refetch()} className="font-medium underline">
            Повторить
          </button>
        </div>
      )}

      {!isLoading && !isError && bookings.length === 0 && (
        <div className="rounded border border-dashed border-gray-300 bg-white p-8 text-center">
          <p className="text-gray-600">На эту дату броней нет</p>
          {!isPastDate && (
            <Button className="mt-3" onClick={openCreate}>
              Создать бронирование
            </Button>
          )}
        </div>
      )}

      {!isLoading && !isError && bookings.length > 0 && (
        <BookingList
          bookings={bookings}
          onEdit={openEdit}
          onDelete={onDelete}
          deletingId={remove.isPending ? (pendingDelete?.id ?? null) : null}
          readOnly={isPastDate}
        />
      )}

      <BookingDialog
        open={dialogOpen}
        initial={editing}
        defaultDate={date}
        submitting={submitting}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        onSubmit={submit}
        onClose={closeDialog}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Удалить бронирование?"
        description={
          pendingDelete
            ? `Бронь ${pendingDelete.start}–${pendingDelete.end}${
                pendingDelete.title ? ` (${pendingDelete.title})` : ''
              } будет удалена без возможности восстановления.`
            : undefined
        }
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!remove.isPending) setPendingDelete(null);
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded bg-gray-900 px-4 py-2 text-sm text-white shadow-lg"
        >
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Закрыть уведомление"
            className="text-white/70 hover:text-white"
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
