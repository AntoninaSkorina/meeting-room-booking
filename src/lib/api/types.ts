export type Booking = {
  id: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:mm
  end: string; // HH:mm
  title?: string;
};

export type BookingInput = {
  date: string;
  start: string;
  end: string;
  title?: string;
};

export type ValidationErrorItem = {
  field: 'date' | 'start' | 'end' | 'title' | 'form';
  code: string;
  message: string;
};

export type ApiErrorPayload = {
  code: 'CONFLICT' | 'VALIDATION' | 'NOT_FOUND' | 'BAD_REQUEST' | 'SERVER';
  message: string;
  errors?: ValidationErrorItem[];
  conflicting?: Booking;
};
