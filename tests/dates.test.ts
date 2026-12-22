import { describe, expect, it } from './expect.js';
import { diffDays, endOfMonthsPeriod, isDayKey, lastDayOfMonth } from '../dist/js/dates.js';

describe('민법 제160조 월 단위 기간 계산', () => {
  it('보통 날짜는 다음 달 같은 날짜에 끝난다', () => {
    expect(endOfMonthsPeriod('2026-01-15', 1)).toBe('2026-02-15');
    expect(endOfMonthsPeriod('2026-08-10', 3)).toBe('2026-11-10');
  });

  it('기준일이 말일이면 기산일이 1일이라 마지막 달 말일에 끝난다', () => {
    expect(endOfMonthsPeriod('2027-01-31', 1)).toBe('2027-02-28');
    expect(endOfMonthsPeriod('2027-02-28', 1)).toBe('2027-03-31');
    expect(endOfMonthsPeriod('2026-05-31', 3)).toBe('2026-08-31');
  });

  it('마지막 달에 같은 날이 없으면 그 달 말일에 끝난다 (31일 없는 달)', () => {
    expect(endOfMonthsPeriod('2026-01-30', 1)).toBe('2026-02-28');
    expect(endOfMonthsPeriod('2026-11-29', 3)).toBe('2027-02-28');
    expect(endOfMonthsPeriod('2026-03-30', 1)).toBe('2026-04-30');
  });

  it('윤년 2월은 29일까지 센다', () => {
    expect(endOfMonthsPeriod('2028-01-30', 1)).toBe('2028-02-29');
    expect(endOfMonthsPeriod('2028-01-28', 1)).toBe('2028-02-28');
  });

  it('해를 넘기는 기간도 계산한다', () => {
    expect(endOfMonthsPeriod('2026-11-10', 60)).toBe('2031-11-10');
    expect(endOfMonthsPeriod('2026-03-31', 12)).toBe('2027-03-31');
  });
});

describe('날짜 도우미', () => {
  it('달 말일을 구한다', () => {
    expect(lastDayOfMonth('2028-02-03')).toBe('2028-02-29');
    expect(lastDayOfMonth('2027-02-03')).toBe('2027-02-28');
  });
  it('없는 날짜는 날짜로 받지 않는다', () => {
    expect(isDayKey('2027-02-29')).toBe(false);
    expect(isDayKey('2028-02-29')).toBe(true);
    expect(isDayKey('2026-13-01')).toBe(false);
  });
  it('날 차이를 센다', () => {
    expect(diffDays('2026-11-10', '2026-11-13')).toBe(3);
    expect(diffDays('2026-12-31', '2027-01-01')).toBe(1);
  });
});
