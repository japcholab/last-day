import { addDays, dayKey, daysInMonth, diffDays, endOfMonthsPeriod, parts, shiftMonth, weekday } from './dates.js';
import { HOLIDAY_YEARS, isOffDay, nextWorkingDay } from './holidays.js';

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
export const weekdayName = (key) => WEEKDAYS[weekday(key)];
export const longDate = (key) => { const [y, m, d] = parts(key); return `${y}년 ${m}월 ${d}일`; };
export const monthDay = (key) => { const [, m, d] = parts(key); return `${m}월 ${d}일`; };
export const shortDate = (key) => { const [, m, d] = parts(key); return `${m}월 ${d}일 ${weekdayName(key)}`; };
/** 답을 받은 주: '11월 1일~12월 20일 주, 8주'. */
export const weeksText = ({ from, to, weeks }) => (weeks > 1 ? `${monthDay(from)}~${monthDay(to)} 주, ${weeks}주` : `${monthDay(to)} 주`);
export const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/** 기준일부터 센 마지막 날. 90일처럼 날로 정한 기한도 첫날은 빼고 센다(민법 제157조). */
const endFrom = (item, base) => (item.days ? addDays(base, item.days) : endOfMonthsPeriod(base, item.months));
/** 법으로 정해진 마지막 날(last)과, 그날이 쉬는 날이면 그 전에 움직여야 할 평일(work). */
export function solve(item, base, today) {
  const end = endFrom(item, base);
  let work = end;
  // 법은 쉬는 날이면 다음 평일까지로 보지만, 여기서는 일부러 더 이른 평일을 알려 준다.
  while (Number(work.slice(0, 4)) <= HOLIDAY_YEARS.last && isOffDay(work)) work = addDays(work, -1);
  // 그 평일마저 지났으면 아직 끝난 것이 아니다. 법이 봐 주는 다음 평일이 마지막 날이 된다(민법 제161조).
  const moved = work !== end && work < today; const last = moved ? nextWorkingDay(end) : end; if (moved) work = last;
  return { last, work, total: diffDays(base, last), left: diffDays(today, last), leftWork: diffDays(today, work), off: work !== last, moved };
}
const EXAMPLE_LEFT = 7;
/** 처음에 보기로 적어 두는 날짜. 마지막 날이 이레 안으로 다가오면 한 달씩 뒤로 옮긴다. 보기가 지난 날이 되면 "지났어요"부터 보이기 때문이다. */
export function exampleOf(item, today) {
  if (item.days <= EXAMPLE_LEFT) return endingOn([item], nextWorkingDay(today))[0].bases.at(-1); // 이레짜리를 뒤로 옮기면 아직 오지 않은 날이 된다. 다가오는 밤 12시에 끝나는 날을 적는다.
  const [y, m, d] = parts(item.example); let base = item.example;
  for (let k = 1; solve(item, base, today).left < EXAMPLE_LEFT; k += 1) { const t = shiftMonth(y, m, k); base = dayKey(t.year, t.month, Math.min(d, daysInMonth(t.year, t.month))); }
  return base;
}

/** 그날 밤 12시에 끝나는 기한. 쉬는 날에 끝날 기한은 다음 평일로 넘어가므로(민법 제161조) 평일 장에 모인다. */
export function endingOn(cases, day) {
  if (isOffDay(day)) return [];
  const lasts = [day];
  for (let d = addDays(day, -1); isOffDay(d); d = addDays(d, -1)) lasts.push(d);
  return cases.map((item) => {
    const bases = item.days ? lasts.map((last) => addDays(last, -item.days)) : lasts.flatMap((last) => {
      const [y, m, d] = parts(last); const back = new Date(Date.UTC(y, m - 1 - item.months, 1));
      const near = addDays(`${back.getUTCFullYear()}-${String(back.getUTCMonth() + 1).padStart(2, '0')}-01`, d - 1);
      return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((n) => addDays(near, n)).filter((b) => endOfMonthsPeriod(b, item.months) === last);
    });
    return { item, bases: [...new Set(bases)].sort() };
  }).filter((x) => x.bases.length);
}
export { nextWorkingDay, isOffDay };

const periodName = (months) => (months % 12 ? `${months}개월` : `${months / 12}년`);
/** 일마다 법이 정한 기한: '90일', '3개월', '10년'. */
export const periodOf = (item) => (item.days ? `${item.days}일` : periodName(item.months));
/** '90일로', '3년으로'. */
export const byPeriod = (item) => `${periodOf(item)}${item.days || item.months % 12 ? '로' : '으로'}`;
export { findDeadlineTalk, findExactDeadline } from './deadline-talk.js';
