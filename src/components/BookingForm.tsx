'use client';

import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Booking, BookingInput, ValidationErrorItem } from '@/lib/api/types';
import { buildTimeSlots, durationMinutes, toMinutes } from '@/lib/domain/time';
import { Button } from './ui/Button';
import { DatePicker } from './DatePicker';

const slots = buildTimeSlots(30);

const schema = z
  .object({
    date: z.string().min(1, 'Выберите дату'),
    start: z.string().min(1, 'Выберите время начала'),
    end: z.string().min(1, 'Выберите время окончания'),
    title: z.string().max(100, 'Не более 100 символов').optional(),
  })
  .superRefine((val, ctx) => {
    if (!val.start || !val.end) return;
    if (toMinutes(val.start) >= toMinutes(val.end)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end'],
        message: 'Время окончания должно быть позже времени начала',
      });
      return;
    }
    const dur = durationMinutes(val.start, val.end);
    if (dur < 30) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end'],
        message: 'Минимальная длительность — 30 минут',
      });
    }
    if (dur > 120) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end'],
        message: 'Максимальная длительность — 2 часа',
      });
    }
  });

type FormValues = z.infer<typeof schema>;

type Props = {
  initial?: Booking;
  defaultDate: string;
  submitting: boolean;
  serverError: string | null;
  /** Ошибки по полям от сервера (ValidationErrorItem[] из ApiError) */
  serverFieldErrors?: ValidationErrorItem[];
  onSubmit: (input: BookingInput) => void;
  onCancel: () => void;
};

export function BookingForm({
  initial,
  defaultDate,
  submitting,
  serverError,
  serverFieldErrors,
  onSubmit,
  onCancel,
}: Props) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: initial?.date ?? defaultDate,
      start: initial?.start ?? '',
      end: initial?.end ?? '',
      title: initial?.title ?? '',
    },
  });

  useEffect(() => {
    reset({
      date: initial?.date ?? defaultDate,
      start: initial?.start ?? '',
      end: initial?.end ?? '',
      title: initial?.title ?? '',
    });
  }, [initial, defaultDate, reset]);

  // Прокидываем серверные ошибки в react-hook-form по полям
  useEffect(() => {
    if (!serverFieldErrors?.length) return;
    for (const err of serverFieldErrors) {
      if (err.field === 'form') continue; // общая ошибка — показываем отдельно
      setError(err.field, { type: 'server', message: err.message });
    }
  }, [serverFieldErrors, setError]);

  const submit = handleSubmit((values) => {
    clearErrors();
    onSubmit({
      date: values.date,
      start: values.start,
      end: values.end,
      title: values.title?.trim() || undefined,
    });
  });

  const fieldClass =
    'w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600';

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="date" className="mb-1 block text-sm font-medium text-gray-700">
          Дата
        </label>
        <Controller
          control={control}
          name="date"
          render={({ field }) => (
            <DatePicker
              value={field.value}
              onChange={(d) => {
                field.onChange(d);
                clearErrors('date');
              }}
            />
          )}
        />
        {errors.date && (
          <p id="date-err" role="alert" className="mt-1 text-sm text-red-600">
            {errors.date.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="f-start" className="mb-1 block text-sm font-medium text-gray-700">
            Начало
          </label>
          <select
            id="f-start"
            {...register('start', { onChange: () => clearErrors('start') })}
            aria-invalid={Boolean(errors.start)}
            aria-describedby={errors.start ? 'f-start-err' : undefined}
            className={fieldClass}
          >
            <option value="">—</option>
            {slots.slice(0, -1).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-end" className="mb-1 block text-sm font-medium text-gray-700">
            Окончание
          </label>
          <select
            id="f-end"
            {...register('end', { onChange: () => clearErrors('end') })}
            aria-invalid={Boolean(errors.end)}
            aria-describedby={errors.end ? 'f-end-err' : undefined}
            className={fieldClass}
          >
            <option value="">—</option>
            {slots.slice(1).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-full">
          {errors.start && (
            <p id="f-start-err" role="alert" className="mt-1 text-sm text-red-600">
              {errors.start.message}
            </p>
          )}
          {errors.end && (
            <p id="f-end-err" role="alert" className="mt-1 text-sm text-red-600">
              {errors.end.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="f-title" className="mb-1 block text-sm font-medium text-gray-700">
          Название (необязательно)
        </label>
        <input
          id="f-title"
          type="text"
          {...register('title', { onChange: () => clearErrors('title') })}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'f-title-err' : undefined}
          className={fieldClass}
        />
        {errors.title && (
          <p id="f-title-err" role="alert" className="mt-1 text-sm text-red-600">
            {errors.title.message}
          </p>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {serverError}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Отмена
        </Button>
        <Button type="submit" loading={submitting}>
          {initial ? 'Сохранить' : 'Создать'}
        </Button>
      </div>
    </form>
  );
}
