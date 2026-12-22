import { describe, expect, it } from './expect.js';
import { addDays } from '../dist/js/dates.js';
import { HOLIDAY_YEARS, isOffDay, nextWorkingDay } from '../dist/js/holidays.js';

describe('관공서 공휴일·대체공휴일', () => {
  it('2026년 대체공휴일을 계산한다', () => {
    expect(isOffDay('2026-03-02')).toBe(true); // 삼일절(일)
    expect(isOffDay('2026-05-25')).toBe(true); // 부처님 오신 날(일)
    expect(isOffDay('2026-08-17')).toBe(true); // 광복절(토)
    expect(isOffDay('2026-10-05')).toBe(true); // 개천절(토)
  });

  it('현충일은 주말과 겹쳐도 대체공휴일이 없다', () => {
    expect(isOffDay('2026-06-08')).toBe(false);
  });

  it('설·추석 연휴와 선거일을 쉬는 날로 본다', () => {
    for (const key of ['2026-02-16', '2026-02-17', '2026-02-18', '2026-09-24', '2026-09-25', '2026-06-03']) {
      expect(isOffDay(key)).toBe(true);
    }
  });

  it('설 연휴가 일요일과 겹치면 연휴 다음 평일이 대체공휴일이다 (2027년)', () => {
    expect(isOffDay('2027-02-08')).toBe(true);
    expect(isOffDay('2027-02-09')).toBe(true);
    expect(isOffDay('2027-02-10')).toBe(false);
  });

  it('2027년 개천절·한글날 대체공휴일 (월력요항 보도와 같다)', () => {
    expect(isOffDay('2027-10-04')).toBe(true);
    expect(isOffDay('2027-10-11')).toBe(true);
  });

  it('2026. 4. 30. 개정 전에는 노동절·제헌절이 관공서 공휴일이 아니다', () => {
    expect(isOffDay('2025-05-01')).toBe(false);
    expect(isOffDay('2025-07-17')).toBe(false);
    expect(isOffDay('2027-05-03')).toBe(true); // 2027 노동절(토) 대체
    expect(isOffDay('2027-07-19')).toBe(true); // 2027 제헌절(토) 대체
  });

  it('평일에 공휴일끼리 겹치거나 추석이 일요일이면 다음 비공휴일이 대체공휴일이다', () => {
    expect(isOffDay('2025-05-06')).toBe(true); // 어린이날 = 부처님 오신 날
    expect(isOffDay('2025-10-08')).toBe(true); // 추석 연휴 일요일
    expect(isOffDay('2028-10-05')).toBe(true); // 추석 = 개천절
  });

  it('쉬는 날이면 다음 평일로 미룬다', () => {
    expect(nextWorkingDay('2026-02-15')).toBe('2026-02-19'); // 일요일 + 설 연휴
    expect(nextWorkingDay('2026-11-10')).toBe('2026-11-10');
    expect(nextWorkingDay('2026-11-14')).toBe('2026-11-16'); // 토요일
  });

  it('설·추석·부처님 오신 날 표가 한국 음력(dangi)과 같다 (2025~2035)', () => {
    // Node의 ICU로 한국 음력 1/1·4/8·8/15를 양력으로 찾아 표와 대조한다(윤달은 제외).
    const lunar = new Intl.DateTimeFormat('ko-KR-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
    const lunarDay = (key: string) => {
      const parts = lunar.formatToParts(new Date(`${key}T00:00:00Z`));
      const month = parts.find((part) => part.type === 'month')!.value;
      const day = parts.find((part) => part.type === 'day')!.value;
      return `${month}/${day}`;
    };
    for (let year = HOLIDAY_YEARS.first; year <= HOLIDAY_YEARS.last; year++) {
      let found = 0;
      for (let key = `${year}-01-01`; key.startsWith(`${year}`); key = addDays(key, 1)) {
        if (['1/1', '4/8', '8/15'].includes(lunarDay(key))) {
          expect(isOffDay(key), `${key} (${lunarDay(key)})`).toBe(true);
          found++;
        }
      }
      expect(found, `${year}년`).toBe(3);
    }
  });

  it('2028·2030 설날은 중국 음력이 아니라 한국 음력 날짜다', () => {
    expect(isOffDay('2028-01-25')).toBe(false); // 중국 음력으로는 설 전날
    expect(isOffDay('2028-01-28')).toBe(true); // 한국 음력 설 다음 날
    expect(isOffDay('2030-02-01')).toBe(false);
    expect(isOffDay('2030-02-04')).toBe(true);
  });

  it('2030~2035 설·추석 연휴가 일요일과 겹치면 대체공휴일을 만든다', () => {
    expect(isOffDay('2030-02-05')).toBe(true); // 설 당일이 일요일
    expect(isOffDay('2032-09-21')).toBe(true); // 추석 당일이 일요일
    expect(isOffDay('2034-02-21')).toBe(true); // 설 당일이 일요일
    expect(isOffDay('2035-09-18')).toBe(true); // 추석 당일이 일요일
    expect(isOffDay('2033-09-12')).toBe(false); // 추석 연휴(수~금)는 일요일과 안 겹침
  });
});

describe('선거일', () => {
  it('2028-04-12 국회의원선거일에 끝나는 기한은 다음 날로 미룬다', () => {
    expect(isOffDay('2028-04-12')).toBe(true);
    expect(nextWorkingDay('2028-04-12')).toBe('2028-04-13');
  });
});
