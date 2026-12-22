import { addDays, dayKey, type DayKey, weekday } from './dates';

/*
 * 기한의 마지막 날이 쉬는 날이면 다음 날로 미룬다.
 * - 민법 제161조: 기간의 말일이 토요일 또는 공휴일이면 그 다음 날로 만료한다.
 *   https://www.law.go.kr/법령/민법/제161조
 * - 국세기본법 제5조①·지방세기본법 제24조①: 토요일·일요일, 「공휴일에 관한 법률」의 공휴일·대체공휴일,
 *   노동절이면 그 다음 날이 기한이다.
 *   https://www.law.go.kr/법령/국세기본법/제5조 · https://www.law.go.kr/법령/지방세기본법/제24조
 * 두 기준 모두 "토·일 + 관공서 공휴일 + 대체공휴일"로 같아서 한 함수로 처리한다.
 *
 * 공휴일 목록은 「관공서의 공휴일에 관한 규정」 제2조, 대체공휴일은 같은 규정 제3조를 따른다.
 *   https://www.law.go.kr/법령/관공서의공휴일에관한규정/제2조 (2026. 4. 30. 개정: 노동절 추가, 국경일 전체 → 제헌절 포함)
 *   https://www.law.go.kr/법령/관공서의공휴일에관한규정/제3조
 */

/** 2026. 4. 30. 개정으로 노동절(5/1)·제헌절(7/17)이 관공서 공휴일이 됐다. 이 날 이후부터 적용한다. */
const AMENDMENT_2026 = '2026-04-30';

/**
 * 음력 공휴일(양력 환산). 설날·추석은 "당일" 날짜이고 전날·다음 날은 계산한다.
 * 2025~2027은 우주항공청 월력요항 보도로 날짜를 대조했다.
 * 2028~2035는 한국 음력(Intl `ko-KR-u-ca-dangi`)으로 만든 값이다. 중국 음력(`chinese`)은 서울과 베이징의
 * 시차 때문에 2028·2030 설날이 하루 이르게 나와서 쓰지 않는다. 월력요항과는 대조하지 못했다(README 미확인 항목).
 * 앱 실행 환경(토스 웹뷰)의 ICU가 dangi를 지원하는지 모르므로 실행 중에 계산하지 않고 표로 둔다.
 */
const LUNAR: Record<number, { seol: DayKey; buddha: DayKey; chuseok: DayKey }> = {
  2025: { seol: '2025-01-29', buddha: '2025-05-05', chuseok: '2025-10-06' },
  2026: { seol: '2026-02-17', buddha: '2026-05-24', chuseok: '2026-09-25' },
  2027: { seol: '2027-02-07', buddha: '2027-05-13', chuseok: '2027-09-15' },
  2028: { seol: '2028-01-27', buddha: '2028-05-02', chuseok: '2028-10-03' },
  2029: { seol: '2029-02-13', buddha: '2029-05-20', chuseok: '2029-09-22' },
  2030: { seol: '2030-02-03', buddha: '2030-05-09', chuseok: '2030-09-12' },
  2031: { seol: '2031-01-23', buddha: '2031-05-28', chuseok: '2031-10-01' },
  2032: { seol: '2032-02-11', buddha: '2032-05-16', chuseok: '2032-09-19' },
  2033: { seol: '2033-01-31', buddha: '2033-05-06', chuseok: '2033-09-08' },
  2034: { seol: '2034-02-19', buddha: '2034-05-25', chuseok: '2034-09-27' },
  2035: { seol: '2035-02-08', buddha: '2035-05-15', chuseok: '2035-09-16' },
};

export const HOLIDAY_YEARS = { first: 2025, last: 2035 };

/** 선거일·정부가 따로 지정한 임시공휴일(규정 제2조 제10호의2·제11호). 알려진 것만 넣었다. */
const EXTRA: DayKey[] = [
  '2025-01-27', // 임시공휴일(설 연휴)
  '2025-06-03', // 제21대 대통령선거일(임시공휴일 지정)
  '2026-06-03', // 제9회 전국동시지방선거일
  // 공직선거법 제34조①2: 국회 임기만료일(2028-05-29) 전 50일 이후 첫 번째 수요일
  '2028-04-12', // 제23대 국회의원선거일
];

type Kind = 'national' | 'newYear' | 'seolChuseok' | 'buddha' | 'labor' | 'children' | 'memorial' | 'christmas' | 'extra';

/** 토·일과 겹치면 대체공휴일이 생기는 공휴일(규정 제3조①1호): 국경일, 부처님 오신 날, 노동절, 어린이날, 기독탄신일. */
const SUB_ON_WEEKEND: Kind[] = ['national', 'buddha', 'labor', 'children', 'christmas'];
/** 다른 공휴일과 겹치면 대체공휴일이 생기는 공휴일(제3조①3호): 1월 1일·현충일을 뺀 제2호~제10호. */
const SUB_ON_OVERLAP: Kind[] = ['national', 'seolChuseok', 'buddha', 'labor', 'children', 'christmas'];

function baseHolidays(year: number): Map<DayKey, Kind[]> {
  const map = new Map<DayKey, Kind[]>();
  const add = (key: DayKey, kind: Kind): void => {
    map.set(key, [...(map.get(key) ?? []), kind]);
  };
  const amended = (key: DayKey): boolean => key > AMENDMENT_2026;

  add(dayKey(year, 1, 1), 'newYear');
  add(dayKey(year, 3, 1), 'national');
  if (amended(dayKey(year, 7, 17))) add(dayKey(year, 7, 17), 'national');
  add(dayKey(year, 8, 15), 'national');
  add(dayKey(year, 10, 3), 'national');
  add(dayKey(year, 10, 9), 'national');
  if (amended(dayKey(year, 5, 1))) add(dayKey(year, 5, 1), 'labor');
  add(dayKey(year, 5, 5), 'children');
  add(dayKey(year, 6, 6), 'memorial');
  add(dayKey(year, 12, 25), 'christmas');

  const lunar = LUNAR[year];
  if (lunar) {
    for (const center of [lunar.seol, lunar.chuseok]) {
      for (const offset of [-1, 0, 1]) add(addDays(center, offset), 'seolChuseok');
    }
    add(lunar.buddha, 'buddha');
  }
  for (const key of EXTRA) if (key.startsWith(`${year}-`)) add(key, 'extra');
  return map;
}

function substitutesFor(base: Map<DayKey, Kind[]>): Set<DayKey> {
  const triggers: DayKey[] = [];
  for (const [key, kinds] of [...base.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const day = weekday(key);
    const weekend = day === 0 || day === 6;
    // 제3조①1호: 토·일과 겹침
    const onWeekend = weekend && kinds.some((kind) => SUB_ON_WEEKEND.includes(kind));
    // 제3조①2호: 설·추석 연휴가 일요일과 겹침
    const seolOnSunday = day === 0 && kinds.includes('seolChuseok');
    // 제3조①3호: 평일에 다른 공휴일과 겹침
    const overlap = !weekend && kinds.length > 1 && kinds.some((kind) => SUB_ON_OVERLAP.includes(kind));
    if (onWeekend || seolOnSunday || overlap) triggers.push(key);
  }

  const result = new Set<DayKey>();
  for (const trigger of triggers) {
    // 그 공휴일 다음의 첫 번째 비공휴일. 토요일이면 다시 다음 비공휴일(제3조③), 겹치면 그다음(제3조②).
    let candidate = addDays(trigger, 1);
    while (base.has(candidate) || weekday(candidate) === 0 || weekday(candidate) === 6 || result.has(candidate)) {
      candidate = addDays(candidate, 1);
    }
    result.add(candidate);
  }
  return result;
}

const cache = new Map<number, Set<DayKey>>();

/** 그 해의 관공서 공휴일 + 대체공휴일(일요일 제외). */
export function holidaysOf(year: number): Set<DayKey> {
  let set = cache.get(year);
  if (!set) {
    const base = baseHolidays(year);
    set = new Set([...base.keys(), ...substitutesFor(base)]);
    cache.set(year, set);
  }
  return set;
}

export function isOffDay(key: DayKey): boolean {
  const day = weekday(key);
  if (day === 0 || day === 6) return true;
  return holidaysOf(Number(key.slice(0, 4))).has(key);
}

/** 쉬는 날이면 다음 첫 평일로 미룬다. */
export function nextWorkingDay(key: DayKey): DayKey {
  let candidate = key;
  while (isOffDay(candidate)) candidate = addDays(candidate, 1);
  return candidate;
}
