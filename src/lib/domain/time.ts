export const WORKDAY_START = '09:00';
export const WORKDAY_END = '18:00';
export const MIN_DURATION_MIN = 30;
export const MAX_DURATION_MIN = 120;

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimeFormat(value: string): boolean {
  return TIME_RE.test(value);
}

export function isValidDateFormat(value: string): boolean {
  return DATE_RE.test(value);
}

export function toMinutes(time: string): number {
  if (!isValidTimeFormat(time)) {
    throw new Error(`Invalid time format: "${time}"`);
  }
  const [h, m] = time.split(':').map(Number) as [number, number];
  return h * 60 + m;
}

export function fromMinutes(total: number): string {
  if (!Number.isInteger(total) || total < 0 || total > 24 * 60) {
    throw new Error(`Invalid minutes: ${total}`);
  }
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function durationMinutes(start: string, end: string): number {
  return toMinutes(end) - toMinutes(start);
}

export function isWithinWorkday(start: string, end: string): boolean {
  return toMinutes(start) >= toMinutes(WORKDAY_START) && toMinutes(end) <= toMinutes(WORKDAY_END);
}

/** Касание границ конфликтом не считается. */
export function intervalsOverlap(
  a: { start: string; end: string },
  b: { start: string; end: string },
): boolean {
  return !(toMinutes(a.end) <= toMinutes(b.start) || toMinutes(b.end) <= toMinutes(a.start));
}

export function getLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTimeString(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
    2,
    '0',
  )}`;
}

/** Проверка «в прошлом» по дате + времени начала. */
export function isPastDateTime(date: string, start: string, now: Date): boolean {
  const today = getLocalDateString(now);
  if (date < today) return true;
  if (date > today) return false;
  return toMinutes(start) < toMinutes(getLocalTimeString(now));
}

export function getTodayString(now: Date = new Date()): string {
  return getLocalDateString(now);
}

/** Слоты по 30 минут в пределах рабочего дня (для UI-сетки/select). */
export function buildTimeSlots(stepMin = 30): string[] {
  const out: string[] = [];
  for (let m = toMinutes(WORKDAY_START); m <= toMinutes(WORKDAY_END); m += stepMin) {
    out.push(fromMinutes(m));
  }
  return out;
}
