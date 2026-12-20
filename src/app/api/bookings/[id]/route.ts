import { NextResponse } from 'next/server';
import type { BookingInput } from '@/lib/api/types';
import { handleDelete, handleUpdate } from '@/lib/server/handlers';

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: 'Некорректный JSON' },
      { status: 400 },
    );
  }
  const result = handleUpdate(params.id, body as BookingInput);
  return NextResponse.json(result.body, { status: result.status });
}

export async function DELETE(_request: Request, { params }: Params) {
  const result = handleDelete(params.id);
  if (result.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(result.body, { status: result.status });
}
