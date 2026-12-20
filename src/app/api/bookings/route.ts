import { NextResponse } from 'next/server';
import type { BookingInput } from '@/lib/api/types';
import { handleCreate, handleList } from '@/lib/server/handlers';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get('date');
  const result = handleList(date);
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: 'Некорректный JSON' },
      { status: 400 },
    );
  }
  const result = handleCreate(body as BookingInput);
  return NextResponse.json(result.body, { status: result.status });
}
