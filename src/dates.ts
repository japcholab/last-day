// 날짜는 'YYYY-MM-DD' 문자열 키로 다룬다. 시간대 영향을 없애려고 내부 계산은 UTC로 한다.

export type DayKey = string;

const pad = (value: number): string => String(value).padStart(2, '0');
const DAY_MS = 24 * 60 * 60 * 1000;

export function dayKey(year: number, month: number, day: number): DayKey {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = parts(value);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

export function todayKey(now: Date = new Date()): DayKey {
  return dayKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function parts(key: DayKey): [number, number, number] {
  const [year, month, day] = key.split('-').map(Number);
  return [year, month, day];
}

function toUtc(key: DayKey): Date {
  const [year, month, day] = parts(key);
  return new Date(Date.UTC(year, month - 1, day));
}

function fromUtc(date: Date): DayKey {
  return dayKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function addDays(key: DayKey, days: number): DayKey {
  const date = toUtc(key);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** b - a (일). */
export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / DAY_MS);
}

/** 일요일 0 … 토요일 6. */
export function weekday(key: DayKey): number {
  return toUtc(key).getUTCDay();
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function lastDayOfMonth(key: DayKey): DayKey {
  const [year, month] = parts(key);
  return dayKey(year, month, daysInMonth(year, month));
}

/**
 * 민법 제157조·제160조에 따라 "기준일부터 N개월"의 만료일을 구한다.
 * - 제157조: 기간의 첫날(기준일)은 넣지 않는다 → 다음 날부터 센다(기산일).
 * - 제160조②: 기산일이 달의 1일이 아니면, 마지막 달에서 기산일과 같은 날의 전날에 끝난다.
 *   기산일이 1일이면 "월의 처음부터" 센 것이므로 마지막 달의 말일에 끝난다.
 * - 제160조③: 마지막 달에 그 날이 없으면(예: 2월 30일) 그 달의 말일에 끝난다.
 * https://www.law.go.kr/법령/민법/제160조
 */
export function endOfMonthsPeriod(baseDay: DayKey, months: number): DayKey {
  const start = addDays(baseDay, 1);
  const [startYear, startMonth, startDay] = parts(start);
  if (startDay === 1) {
    const last = shiftMonth(startYear, startMonth, months - 1);
    return dayKey(last.year, last.month, daysInMonth(last.year, last.month));
  }
  const target = shiftMonth(startYear, startMonth, months);
  const targetLength = daysInMonth(target.year, target.month);
  if (startDay > targetLength) return dayKey(target.year, target.month, targetLength);
  return addDays(dayKey(target.year, target.month, startDay), -1);
}

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

/** 2026년 12월 9일(수) */
export function formatLong(key: DayKey): string {
  const [year, month, day] = parts(key);
  return `${year}년 ${month}월 ${day}일(${WEEKDAY_LABELS[weekday(key)]})`;
}

/** 12월 9일(수) */
export function formatShort(key: DayKey): string {
  const [, month, day] = parts(key);
  return `${month}월 ${day}일(${WEEKDAY_LABELS[weekday(key)]})`;
}
