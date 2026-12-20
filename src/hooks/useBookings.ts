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

export function useBookingMutations(date: string) {
  const qc = useQueryClient();

  const invalidate = () => qc.invalidateQueries({ queryKey: bookingsQueryKey(date) });

  const create = useMutation({
    mutationFn: (input: BookingInput) => bookingsApi.create(input),
    onSuccess: invalidate,
    // при ошибке (включая 409) тоже рефетчим — правило 8
    onError: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: BookingInput }) =>
      bookingsApi.update(id, input),
    onSuccess: invalidate,
    onError: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => bookingsApi.remove(id),
    onSuccess: invalidate,
    onError: invalidate,
  });

  return { create, update, remove };
}
