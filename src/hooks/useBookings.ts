'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '@/lib/api/bookings';
import type { BookingInput } from '@/lib/api/types';

export function bookingsQueryKey(date: string) {
  return ['bookings', date] as const;
}

export function useBookings(date: string) {
  return useQuery({
    queryKey: bookingsQueryKey(date),
    queryFn: () => bookingsApi.list(date),
    enabled: Boolean(date),
  });
}

type UpdateArgs = {
  id: string;
  input: BookingInput;
  /** Дата, на которой бронь была до редактирования (если дата менялась) */
  previousDate?: string;
};

export function useBookingMutations() {
  const qc = useQueryClient();
  const invalidateDate = (date?: string) => {
    if (date) qc.invalidateQueries({ queryKey: bookingsQueryKey(date) });
  };

  const create = useMutation({
    mutationFn: (input: BookingInput) => bookingsApi.create(input),
    // успех: инвалидируем дату новой брони
    onSuccess: (_b, input) => invalidateDate(input.date),
    // ошибка: сервер мог измениться — инвалидируем затронутую дату
    onError: (_e, input) => invalidateDate(input.date),
  });

  const update = useMutation({
    mutationFn: ({ id, input }: UpdateArgs) => bookingsApi.update(id, input),
    onSuccess: (_b, { input, previousDate }) => {
      invalidateDate(input.date);
      if (previousDate && previousDate !== input.date) invalidateDate(previousDate);
    },
    onError: (_e, { input, previousDate }) => {
      invalidateDate(input.date);
      if (previousDate && previousDate !== input.date) invalidateDate(previousDate);
    },
  });

  const remove = useMutation({
    mutationFn: ({ id }: { id: string; date: string }) => bookingsApi.remove(id),
    onSuccess: (_v, { date }) => invalidateDate(date),
    onError: (_e, { date }) => invalidateDate(date),
  });

  return { create, update, remove };
}
