import { addDays, diffDays, endOfMonthsPeriod, parts, weekday } from './dates.js';
import { HOLIDAY_YEARS, isOffDay, nextWorkingDay } from './holidays.js';

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
export const weekdayName = (key) => WEEKDAYS[weekday(key)];
export const longDate = (key) => { const [y, m, d] = parts(key); return `${y}년 ${m}월 ${d}일`; };
export const shortDate = (key) => { const [, m, d] = parts(key); return `${m}월 ${d}일 ${weekdayName(key)}`; };
export const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/** 법으로 정해진 마지막 날(last)과, 그날이 쉬는 날이면 그 전에 움직여야 할 평일(work). */
export function solve(item, base, today) {
  const last = endOfMonthsPeriod(base, item.months);
  let work = last;
  // 법은 쉬는 날이면 다음 평일까지로 보지만, 여기서는 일부러 더 이른 평일을 알려 준다.
  while (Number(work.slice(0, 4)) <= HOLIDAY_YEARS.last && isOffDay(work)) work = addDays(work, -1);
  return { last, work, total: diffDays(base, last), left: diffDays(today, last), leftWork: diffDays(today, work), off: work !== last };
}

/** 그날 밤 12시에 끝나는 기한. 쉬는 날에 끝날 기한은 다음 평일로 넘어가므로(민법 제161조) 평일 장에 모인다. */
export function endingOn(cases, day) {
  if (isOffDay(day)) return [];
  const lasts = [day];
  for (let d = addDays(day, -1); isOffDay(d); d = addDays(d, -1)) lasts.push(d);
  return cases.map((item) => {
    const bases = lasts.flatMap((last) => {
      const [y, m, d] = parts(last); const back = new Date(Date.UTC(y, m - 1 - item.months, 1));
      const near = addDays(`${back.getUTCFullYear()}-${String(back.getUTCMonth() + 1).padStart(2, '0')}-01`, d - 1);
      return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((n) => addDays(near, n)).filter((b) => endOfMonthsPeriod(b, item.months) === last);
    });
    return { item, bases: [...new Set(bases)].sort() };
  }).filter((x) => x.bases.length);
}
export { nextWorkingDay, isOffDay };

export const periodName = (months) => (months % 12 ? `${months}개월` : `${months / 12}년`);
export { findDeadlineTalk, findExactDeadline } from './deadline-talk.js';
