import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { resetMockBookings } from '@/test/msw/handlers';
import HomePage from '@/app/page';

function renderPage() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <HomePage />
    </QueryClientProvider>,
  );
}

async function openCreateAndFill(start: string, end: string) {
  await userEvent.click(screen.getByRole('button', { name: /\+ новое бронирование/i }));

  // Ждём открытия диалога и ищем кнопки/поля внутри него
  const dialog = await screen.findByRole('dialog');
  const startSelect = within(dialog).getByLabelText(/начало/i);
  const endSelect = within(dialog).getByLabelText(/окончание/i);
  await userEvent.selectOptions(startSelect, start);
  await userEvent.selectOptions(endSelect, end);

  return dialog;
}

describe('Сохранение бронирования (интеграционные)', () => {
  beforeEach(() => {
    resetMockBookings();
  });

  it('успешное создание: форма закрывается, тост, список обновлён', async () => {
    renderPage();
    const dialog = await openCreateAndFill('10:00', '11:00');
    await userEvent.click(within(dialog).getByRole('button', { name: /создать/i }));

    await waitFor(() => {
      expect(screen.getByText(/бронирование сохранено/i)).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText('10:00–11:00')).toBeInTheDocument();
    });
  });

  it('409 конфликт: понятное сообщение, список обновлён, данные формы сохранены', async () => {
    // Слот уже занят на сервере
    resetMockBookings([
      {
        id: 'b1',
        date: new Date().toISOString().slice(0, 10),
        start: '10:00',
        end: '11:00',
        title: 'Занято',
      },
    ]);
    renderPage();
    const dialog = await openCreateAndFill('10:00', '11:00');
    await userEvent.click(within(dialog).getByRole('button', { name: /создать/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/слот уже занят/i);
    });
    // Данные формы не потеряны
    expect(screen.getByLabelText(/начало/i)).toHaveValue('10:00');
    expect(screen.getByLabelText(/окончание/i)).toHaveValue('11:00');
    // Список обновлён и показывает конфликтующую бронь
    await waitFor(() => {
      expect(screen.getByText('Занято')).toBeInTheDocument();
    });
  });

  it('422 валидация: ошибки по полям показываются под полями', async () => {
    server.use(
      http.post('/api/bookings', () =>
        HttpResponse.json(
          {
            code: 'VALIDATION',
            message: 'Проверьте данные',
            errors: [
              { field: 'end', code: 'TOO_LONG', message: 'Максимальная длительность — 2 часа' },
            ],
          },
          { status: 422 },
        ),
      ),
    );
    renderPage();
    const dialog = await openCreateAndFill('10:00', '14:00');
    await userEvent.click(within(dialog).getByRole('button', { name: /создать/i }));

    await waitFor(() => {
      expect(screen.getByText('Максимальная длительность — 2 часа')).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/окончание/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('сетевая ошибка/500: форма сообщает причину и не теряет данные', async () => {
    server.use(
      http.post('/api/bookings', () =>
        HttpResponse.json({ code: 'SERVER', message: 'Внутренняя ошибка' }, { status: 500 }),
      ),
    );
    renderPage();
    const dialog = await openCreateAndFill('10:00', '11:00');
    await userEvent.click(within(dialog).getByRole('button', { name: /создать/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/внутренняя ошибка/i);
    });
    expect(screen.getByLabelText(/начало/i)).toHaveValue('10:00');
    expect(screen.getByLabelText(/окончание/i)).toHaveValue('11:00');
  });
});
