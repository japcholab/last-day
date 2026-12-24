import { describe, expect, it } from './expect.js';
import { CASES, COUNTED } from '../dist/js/cases.js';
import { readFileSync } from 'node:fs';
import { LONG_SLUGS, SHORT_SLUGS, SLUGS } from '../src/questions.js';
import { savedWeeks, tally } from '../scripts/count.mjs';
import { endingOn, findDeadlineTalk, findExactDeadline, solve } from '../dist/js/core.js';
const of = (id) => CASES.find((c) => c.id === id);
describe('사건별 마지막 날', () => {
  it('일요일에 끝나는 월급은 앞선 금요일을 알려 준다', () => { const r = solve(of('wage'), '2024-01-10', '2026-12-22'); expect(r.last).toBe('2027-01-10'); expect(r.work).toBe('2027-01-08'); expect(r.left).toBe(19); });
  it('윤년 2월 29일 월급은 2월 28일에 끝난다', () => expect(solve(of('wage'), '2024-02-29', '2026-12-22').last).toBe('2027-02-28'));
  it('11월 30일 해고는 2월 말일에 끝난다', () => expect(solve(of('dismissal'), '2026-11-30', '2026-12-22').last).toBe('2027-02-28'));
  it('이혼 재산분할은 2년이다', () => expect(solve(of('divorce'), '2025-06-20', '2026-12-22').last).toBe('2027-06-20'));
  it('지난 날짜는 음수로 센다', () => { expect(solve(of('wage'), '2023-05-12', '2026-12-22').left).toBe(-224); expect(solve(of('wage'), '2023-05-10', '2026-12-22').left).toBe(-225); }); // 5월 10일은 일요일이라 11일부터 센다.
});
describe('법 조문', () => {
  it('조문 자리에는 기한이 적힌 법 문장이 나온다', () => CASES.forEach((c) => { expect([c.id, /(\d년|3개월|3월)/.test(c.text) && c.text.endsWith('다.')]).toEqual([c.id, true]); expect(c.text === c.ask || c.text === c.asked).toBe(false); }));
});
describe('AI 답에서 기한 찾기', () => {
  it('폐기한, 제기한은 기한이 아니다', () => { expect(findDeadlineTalk('고정성을 폐기한 이후 소송이 늘었다').length).toBe(0); expect(findDeadlineTalk('소를 제기한 사람').length).toBe(0); });
  it('3개월 이내, 소멸시효를 찾는다', () => { expect(findDeadlineTalk('해고일부터 3개월 이내에 신청한다').length).toBe(1); expect(findDeadlineTalk('소멸시효는 3년이다').length).toBe(1); });
});
describe('기한의 길이까지 말했는지', () => {
  const yes = (text, ...l) => expect(findExactDeadline(text, l).length).toBe(1); const no = (text, ...l) => expect(findExactDeadline(text, l).length).toBe(0);
  it('실제 답에서 나온 여러 말투를 찾는다', () => { yes('손해배상 청구권은 임대차 종료일부터 3년이 지나면 소멸하므로 서두르세요', '3년'); yes('사고 발생일로부터 3년이라고 나와 있어요', '3년'); yes('행정심판 청구기간이 원칙적으로 90일이다', '90일'); yes('불승인 시 90일 내 심사청구', '90일'); yes('최근 5년 동안 더 낸 세금을 돌려받는 제도', '5년'); });
  it('다른 기한과 변호사 경력은 세지 않는다', () => { no('퇴직 시점부터 14일 이내에 지급해야 한다', '3년'); no('조정은 60일 이내에 처리한다', '3년'); no('경력 3년 이상, 3년 내 30건 이상의 사건 경험', '3년'); no('10년 이상 경력의 변호사', '3년', '10년'); no('소멸시효를 확인하세요', '3년'); no('13년 이내', '3년'); no('최근 3년 내 승소 사례를 직접 보여줄 수 있는가', '3년'); no('최근 5년 이내에 직원을 고용했거나 청년 창업에 해당하는 법인', '5년'); });
});
describe('센 결과', () => {
  const hand = JSON.parse(readFileSync('tests/fixtures/read-by-hand.json', 'utf8')); const week = savedWeeks().find((w) => w.week === hand.week);
  it('API 답을 자동으로 센 값이 사람이 읽고 센 값과 질문마다 같다', () => { expect(SLUGS.length).toBe(SHORT_SLUGS.length + LONG_SLUGS.length); expect(Object.fromEntries(SLUGS.map((s) => [s, tally(week.questions[s]).said]))).toEqual(hand.counts); });
  it('화면의 수는 코드에 적지 않고 data/weeks에서만 온다', () => { for (const f of ['questions', 'cases', 'view', 'app']) expect(/\b(said|where|when|total|named): ?[1-9]/.test(readFileSync(`src/${f}.js`, 'utf8'))).toBe(false); });
  it('표의 순서와 질문 순서가 같다', () => expect(COUNTED.map((c) => c.slug)).toEqual(SLUGS));
  it('첫 화면의 수와 표의 수가 같다', () => CASES.forEach((c) => { const t = COUNTED.find((x) => x.slug === c.slug); expect([t.said, t.total]).toEqual([c.said, c.total]); }));
});
describe('오늘 밤 끝나는 기한', () => {
  const ends = (id, day) => endingOn(CASES, day).find((x) => x.item.id === id)?.bases;
  it('평일에는 꼭 3년 전 월급날이 나온다', () => expect(ends('wage', '2026-12-22')).toEqual(['2023-12-22']));
  it('쉬는 날에는 없고 월요일에 사흘 치가 모인다', () => { expect(endingOn(CASES, '2027-01-10').length).toBe(0); expect(ends('wage', '2027-01-11')).toEqual(['2024-01-09', '2024-01-10', '2024-01-11']); });
  it('로펌 이름 목록은 가장 최근 주에만 남기고 지난 주 파일에는 수와 짧은 인용만 둔다', () => { const [now, ...old] = savedWeeks(); expect(Object.values(now.questions).every((q) => Array.isArray(q.names))).toBe(true); expect(old.filter((w) => Object.values(w.questions).some((q) => q.names || q.category)).map((w) => w.week)).toEqual([]); });
  it('2월 말일에는 윤년 29일 월급도 함께 끝난다', () => expect(ends('wage', '2027-03-02')).toEqual(['2024-02-27', '2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02']));
});
