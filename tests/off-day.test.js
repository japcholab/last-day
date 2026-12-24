// 쉬는 날에 열어도 첫 장에 볼 것이 있어야 한다. 그날 끝날 기한은 다음 평일 밤으로 넘어가 있다(민법 제161조).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { CASES } from '../dist/js/cases.js'; import { endingOn, exampleOf, isOffDay, nextWorkingDay, solve } from '../dist/js/core.js'; import { addDays } from '../dist/js/dates.js';
import { adviceText, clockText, dayLine, daySheet, homeTitle, leftText, yearEndText } from '../dist/js/view.js';
const THURSDAY = '2026-12-24'; const CHRISTMAS = '2026-12-25'; const SATURDAY = '2026-12-26'; const MONDAY = '2026-12-28'; // 성탄절이 금요일이라 나흘 치가 월요일에 모인다.
const rows = (html) => html.match(/<ul class="ends">.*<\/ul>/s)?.[0] ?? '';
const page = (path) => readFileSync(`dist/${path}index.html`, 'utf8'); const h1 = (html) => html.match(/<h1>(.*?)<\/h1>/)[1];
describe('쉬는 날의 첫 장', () => {
  it('다음 평일 밤에 끝나는 일이 그날 장과 똑같이 나온다', () => { expect(rows(daySheet(MONDAY, MONDAY)).length > 0).toBe(true); for (const day of [CHRISTMAS, SATURDAY]) { const sheet = daySheet(day, day); expect(rows(sheet)).toBe(rows(daySheet(MONDAY, MONDAY))); expect(sheet.includes('<p class="tonight">월요일 밤 12시에 끝나요</p>')).toBe(true); } });
  it('끝나는 기한이 없다고 말하지 않고, 큰 숫자는 오늘 날짜 그대로다', () => { const sheet = daySheet(SATURDAY, SATURDAY); expect(sheet.includes('없어요')).toBe(false); expect(sheet.includes('aria-label="2026년 12월 26일">26</p>')).toBe(true); });
  it('며칠 치가 모였는지 적고, 하루 치인 날에는 적지 않는다', () => { expect(daySheet(SATURDAY, SATURDAY).includes('나흘 치가')).toBe(true); expect(daySheet('2027-01-09', '2027-01-09').includes('사흘 치가')).toBe(true); expect(daySheet(MONDAY, MONDAY).includes('나흘 치가')).toBe(true); expect(/ 치가/.test(daySheet(THURSDAY, THURSDAY))).toBe(false); });
  it('첫 제목도 그날에 맞춘다', () => { expect(homeTitle(THURSDAY)).toBe('오늘 밤 12시에<br>끝나는 기한이 있어요'); expect(homeTitle(SATURDAY)).toBe('월요일 밤 12시에<br>끝나는 기한이 있어요'); });
  it('제목 태그는 날짜에 따라 바뀌지 않는다: 검색 결과에 오래 남는다', () => { const title = page('').match(/<title>([^<]+)/)[1]; expect(title).toBe('마지막 날: 밤 12시에 끝나는 법정 기한, 하루 한 장'); });
  it('남은 시간은 그 평일 밤 12시까지 센다', () => { const until = (day) => daySheet(day, day).match(/data-until="([^"]+)"/)[1]; expect([until(THURSDAY), until(SATURDAY)]).toEqual([THURSDAY, MONDAY]); expect(clockText(MONDAY, new Date(2026, 11, 26, 1, 10))).toBe('2일 22시간 남았어요'); expect(clockText(THURSDAY, new Date(2026, 11, 24, 0, 0))).toBe('24시간 남았어요'); expect(clockText(MONDAY, new Date(2026, 11, 27, 0, 0))).toBe('2일 남았어요'); expect(clockText(THURSDAY, new Date(2026, 11, 24, 12, 0))).toBe('12시간 남았어요'); expect(clockText(THURSDAY, new Date(2026, 11, 24, 23, 40))).toBe('20분 남았어요'); });
  it('지난 쉬는 날의 장은 끝났다고 적는다', () => { expect(daySheet(SATURDAY, MONDAY).includes('끝났어요')).toBe(false); expect(daySheet(SATURDAY, '2026-12-29').includes('<p class="tonight">월요일 밤 12시에 끝났어요</p>')).toBe(true); });
  it('쉬는 날 장을 보내면 언제로 넘어갔는지 적히고, 그 쪽의 제목도 같은 날이다', () => { expect(/^12월 26일은 쉬는 날이에요\. \d{4}년 \d+월 2\d~2\d일에 /.test(dayLine(SATURDAY))).toBe(true); expect(dayLine(SATURDAY).includes('12월 28일 월요일 밤 12시에 한꺼번에 끝나요.')).toBe(true); expect(dayLine(MONDAY).includes('쉬는 날 몫까지 12월 28일 밤 12시에 한꺼번에 끝나요.')).toBe(true); expect(/쉬는 날|한꺼번에/.test(dayLine(THURSDAY))).toBe(false); expect(h1(page(`d/${SATURDAY}/`))).toBe('12월 28일 밤<br>12시에 끝나요'); expect(h1(page(`d/${MONDAY}/`))).toBe('12월 28일 밤<br>12시에 끝나요'); });
});
describe('한 해의 마지막 장', () => {
  const LAST = '2026-12-31'; const plainText = (html) => html.replace(/<[^>]+>/g, '');
  it('12월에는 3년 전에 생긴 일이 언제 모두 끝나는지 적고, 해가 바뀌면 적지 않는다', () => { expect(plainText(yearEndText(SATURDAY))).toBe('2023년에 생긴 일이면 3년인 기한은 이미 지났거나, 늦어도 12월 31일 밤 12시에 끝나요.'); expect(plainText(yearEndText(LAST)).includes('늦어도 오늘 밤 12시에 끝나요.')).toBe(true); expect([yearEndText('2026-11-30'), yearEndText('2027-01-01')]).toEqual(['', '']); });
  it('연말 안내는 3년인 일에만 적고, 90일이나 10년인 일에는 적지 않는다', () => { const of = (id) => yearEndText(SATURDAY, CASES.find((c) => c.id === id)); expect(of('wage')).toBe(yearEndText(SATURDAY)); expect(['industrial', 'inherit', 'divorce', 'deposit'].map(of)).toEqual(['', '', '', '']); });
  it('12월 31일이 쉬는 날인 해에는 다음 평일을 적는다', () => { expect(isOffDay('2028-12-31')).toBe(true); expect(plainText(yearEndText('2028-12-20')).includes('1월 2일 밤 12시에')).toBe(true); });
  it('그해 마지막 장에만 마지막이라고 적고, 보내는 글도 그렇게 시작한다', () => { const line = '2023년에 생긴 3년 기한은 이 장이 마지막이에요.'; expect(daySheet(LAST, SATURDAY).includes(line)).toBe(true); expect(daySheet('2026-12-30', SATURDAY).includes('이 장이 마지막')).toBe(false); expect(dayLine(LAST).startsWith('2023년에 생긴 3년짜리 기한은 늦어도 12월 31일 밤 12시에 끝나요.')).toBe(true); });
  it('2023년에 생긴 3년짜리 일은 정말 12월 31일을 넘지 않는다', () => { for (const item of CASES.filter((c) => c.months === 36)) for (const base of ['2023-01-01', '2023-12-28', '2023-12-30', '2023-12-31']) expect([item.id, base, solve(item, base, '2023-12-31').last <= LAST]).toEqual([item.id, base, true]); });
});
/** 오늘부터 이만큼 뒤까지 날마다 본다. */
const daysFrom = (first, count) => Array.from({ length: count }, (_, i) => addDays(first, i)); const wage = CASES.find((c) => c.id === 'wage'); const plain = (html) => html.replace(/<[^>]+>/g, '');
describe('쉬는 날에 끝난 기한을 넣었을 때', () => {
  it('다음 평일 밤까지는 지났다고 하지 않는다', () => { const at = (today) => { const r = solve(wage, '2023-12-25', today); return [r.last, r.left, plain(leftText(r))]; }; expect(at(CHRISTMAS)).toEqual([MONDAY, 3, '3장 남았어요']); expect(at(SATURDAY)).toEqual([MONDAY, 2, '2장 남았어요']); expect(at(MONDAY)).toEqual([MONDAY, 0, '오늘이 마지막 날이에요']); expect(at('2026-12-29')).toEqual([MONDAY, -1, '1일 지났어요']); });
  it('앞선 평일이 남아 있으면 여전히 그 평일을 먼저 알려 준다', () => { const friday = solve(wage, '2024-01-10', '2027-01-08'); expect([friday.last, friday.work, friday.leftWork]).toEqual(['2027-01-10', '2027-01-08', 0]); expect(adviceText(friday).includes('오늘이 마지막 평일이에요')).toBe(true); expect(plain(adviceText(solve(wage, '2024-01-10', '2027-01-09')))).toBe('1월 11일 월요일까지 움직이세요. 쉬는 날에 끝날 기한이라 법이 그날 밤 12시까지 봐 줘요.'); });
  it('첫 장에 끝난다고 적은 일은 날짜를 넣어 세도 같은 날 끝난다', () => { for (const day of daysFrom(THURSDAY, 400)) { const due = nextWorkingDay(day); expect([day, endingOn(CASES, due).length > 0]).toEqual([day, true]); for (const { item, bases } of endingOn(CASES, due)) for (const base of bases) { const { last, left } = solve(item, base, due); expect([item.id, base, due, last, left]).toEqual([item.id, base, due, due, 0]); expect(solve(item, base, day).left >= 0).toBe(true); } } });
  it('보기로 적어 둔 날짜는 언제 열어도 이레 넘게 남아 있다', () => { for (const item of CASES) for (const today of daysFrom(CHRISTMAS, 1100)) { const base = exampleOf(item, today); expect([item.id, today, solve(item, base, today).left >= 7, base <= today]).toEqual([item.id, today, true, true]); } expect(exampleOf(wage, CHRISTMAS)).toBe('2024-01-10'); expect(exampleOf(wage, '2027-01-12')).toBe('2024-02-10'); expect(isOffDay('2027-01-10')).toBe(true); });
});
