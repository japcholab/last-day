// 택배 반품 7일: 물건을 추천한 AI 답 가운데 거의 아무도 말하지 않은 날짜를, 오늘 장의 한 줄부터 쇼핑몰에 보낼 글까지 잇는다.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { CASES } from '../dist/js/cases.js'; import { endingOn, exampleOf, nextWorkingDay, solve } from '../dist/js/core.js'; import { addDays } from '../dist/js/dates.js'; import { MEASURED } from '../dist/js/measured.js';
import { adviceText, callBlock, callTitle, daySheet, endings, heardLine, sayLines } from '../dist/js/view.js'; import { goodsBlock, goodsSpan } from '../dist/js/goods.js'; import { calendarOf } from '../dist/js/calendar.js'; import { savedGoods } from '../scripts/goods.mjs';
const parcel = CASES.find((c) => c.id === 'parcel'); const PRODUCTS = 'https://www.genrank.com/ko-kr/c/products'; const CHRISTMAS = '2026-12-25'; const comma = (n) => n.toLocaleString('ko-KR');
const plain = (html) => html.replace(/<[^>]+>/g, ''); const page = (path) => readFileSync(`dist/${path}index.html`, 'utf8');
const lines = (base, today) => sayLines(parcel, base, solve(parcel, base, today));

describe('택배 반품의 마지막 날', () => {
  it('받은 날은 빼고 이레째 밤 12시에 끝난다', () => { const r = solve(parcel, '2026-12-22', CHRISTMAS); expect([r.last, r.total, r.left]).toEqual(['2026-12-29', 7, 4]); });
  it('이레째가 쉬는 날이면 다음 평일까지라서, 성탄절 뒤 월요일에 나흘 치가 모인다', () => { expect(solve(parcel, '2026-12-18', CHRISTMAS).last).toBe('2026-12-28'); expect(endingOn([parcel], '2026-12-28')[0].bases).toEqual(['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21']); });
  it('처음에 적어 두는 날짜는 다가오는 밤 12시에 끝나는 날이고, 아직 오지 않은 날을 적지 않는다', () => { for (let today = CHRISTMAS, i = 0; i < 400; i += 1, today = addDays(today, 1)) { const base = exampleOf(parcel, today); expect([today, base <= today, endingOn([parcel], nextWorkingDay(today))[0].bases.includes(base)]).toEqual([today, true, true]); } });
});
describe('오늘 장의 택배 줄', () => {
  const { goods } = MEASURED; const sheet = daySheet('2026-12-28', '2026-12-26', './'); const rows = [...sheet.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
  const mine = rows.find((r) => r.includes('./parcel/')); const percent = ({ item }) => Math.round((item.all.said / item.all.total) * 100);
  it('첫 문장이 변호사 이야기라 변호사 일을 먼저 적고, 물건 답에서 센 택배는 어느 날이든 맨 뒤에 적는다', () => { for (let day = '2026-12-28', i = 0; i < 400; i += 1, day = nextWorkingDay(addDays(day, 1))) { const ids = endings(day).map(({ item }) => item.id); expect([day, ids.indexOf('parcel') === ids.length - 1, ids.length > 3]).toEqual([day, true, true]); } });
  it('택배의 편수가 어떤 답인지는 그 줄 바로 아래에 적는다', () => { const hidden = plain(sheet.match(/<details>.*?<\/details>/s)[0]); expect(hidden.includes(`택배의 ${comma(goods.total)}편은 전자기기, 옷, 화장품처럼 택배로 받는 물건을 추천해 달라는 질문 ${goods.questions}개의 답이에요. ${goodsSpan} 측정`)).toBe(true); expect(hidden.indexOf('택배의 ') > hidden.indexOf('받은 택배의 반품')).toBe(true); });
  it('기한을 말한 답의 비율(1% 단위)이 같으면 오래된 일부터 적는다', () => { const list = endings('2026-12-28').filter(({ item }) => !item.goods); expect(list.every((e, i) => !i || percent(list[i - 1]) < percent(e) || (percent(list[i - 1]) === percent(e) && list[i - 1].bases[0] <= e.bases[0]))).toBe(true); expect(plain(mine).includes(`AI 답 ${comma(goods.total)}편 중`)).toBe(true); expect(plain(mine).includes(`알려 준 답 ${comma(goods.said)}편`)).toBe(true); });
  it('줄마다 왼쪽은 그 일로 세어 보는 쪽, 오른쪽은 그 수가 나온 GenRank.com 쪽으로 간다', () => { const links = rows.map((r) => [...r.matchAll(/href="([^"]+)"/g)].map((m) => m[1])); expect(links.find(([left]) => left === './parcel/')).toEqual(['./parcel/', PRODUCTS]); expect(links.every(([mine, theirs]) => /^\.\/[a-z]+\/$/.test(mine) && theirs.startsWith('https://www.genrank.com/ko-kr/'))).toBe(true); });
  it('수의 출처를 장 안에도 적는다', () => expect(sheet.includes('<a class="source" href="https://www.genrank.com/ko-kr">출처 GenRank.com</a>')).toBe(true));
});
describe('쇼핑몰에 보낼 글', () => {
  it('받은 날과 법 조문, 보낼 곳과 환불 날짜를 묻는 말을 적는다', () => expect(lines('2026-12-22', CHRISTMAS)).toEqual(['안녕하세요. 2026년 12월 22일에 받은 물건을 반품하겠습니다.', '전자상거래법 제17조에 따라 받은 날부터 7일 안에 알려 드립니다.', '물건을 보낼 곳을 알려 주시고, 돌려받으신 날부터 3영업일 안에 환불해 주세요.']));
  it('이레째가 쉬는 날이라 넘어왔으면 왜 오늘도 되는지 적는다', () => expect(lines('2026-12-18', CHRISTMAS)[1]).toBe('전자상거래법 제17조의 7일째가 쉬는 날이라, 민법 제161조에 따라 12월 28일까지 알려 드릴 수 있습니다.'));
  it('이레가 지났으면 설명과 다른 물건일 때만 보낼 글이라고 먼저 적는다', () => { const r = solve(parcel, '2026-12-01', CHRISTMAS); expect(lines('2026-12-01', CHRISTMAS)[0]).toBe('안녕하세요. 2026년 12월 1일에 받은 물건이 상품 설명과 달라 반품하겠습니다.'); const block = plain(callBlock(parcel, '2026-12-01', r)); expect(block.includes('7일이 지났어요. 물건이 설명과 다를 때만 보낼 수 있는 글이에요.')).toBe(true); expect(adviceText(r, parcel).includes('받은 날부터 3개월')).toBe(true); });
  it('설명과 다른 물건도 석 달이 지났으면 글 대신 물어볼 곳을 적는다', () => { const r = solve(parcel, '2026-09-01', CHRISTMAS); const block = callBlock(parcel, '2026-09-01', r); expect(block.includes('<blockquote')).toBe(false); expect(block.includes('이렇게 적어 보내세요')).toBe(false); expect(block.includes('1372')).toBe(true); expect(adviceText(r, parcel).includes('3개월')).toBe(true); });
  it('전화가 아니라 글로 남기라고 하고, 왜 글이 나은지 적는다', () => { expect(callTitle(parcel)).toBe('반품은 글로 남기세요'); expect(plain(callBlock(parcel, '2026-12-22', solve(parcel, '2026-12-22', CHRISTMAS))).includes('글은 보낸 날에 효력이 생겨요')).toBe(true); expect(adviceText(solve(parcel, '2026-12-22', CHRISTMAS), parcel)).toBe('<strong>12월 29일 화요일</strong>까지 쇼핑몰에 글로 남기세요.'); });
});
describe('물건을 추천한 답', () => {
  const { goods } = MEASURED; const block = goodsBlock(); const saved = savedGoods();
  const sum = (key) => saved.flatMap((w) => w.kinds.flatMap((k) => Object.values(k.answers))).reduce((n, a) => n + a[key], 0);
  it('화면의 수는 세어 둔 주를 더한 것이고, 분야를 더해도 같다', () => { for (const key of ['total', 'talk', 'said', 'named']) { expect([key, goods[key]]).toEqual([key, sum(key)]); expect([key, goods.kinds.reduce((n, k) => n + k[key], 0)]).toEqual([key, goods[key]]); } expect(goods.weeks).toBe(saved.length); });
  it('분야마다 수를 적고 그 분야의 GenRank.com 쪽으로 간다', () => { for (const k of goods.kinds) expect([k.key, block.includes(`<a href="https://www.genrank.com/ko-kr/c/${k.key}"`), plain(block).includes(`${comma(k.total)}편 중 ${comma(k.said)}편`)]).toEqual([k.key, true, true]); });
  it('7일을 말한 답이 있으면 그 말과 답으로 가는 링크를 적는다', () => { if (!goods.heard) return; expect(block.includes(goods.heard.quote)).toBe(true); expect(block.includes(`https://www.genrank.com/ko-kr/q/${goods.heard.slug}`)).toBe(true); });
  it('30일처럼 다른 날수를 말한 답도 있으므로, 센 것이 7일이라고 못 박아 적는다', () => { const home = plain(page('')); expect(home.includes('산 물건을 7일 안에 돌려보낼 수 있다고 말한 답은')).toBe(true); expect(plain(page('parcel/')).includes('7일 안이라고 말한 답')).toBe(true); expect(home.includes('며칠 안인지는 적지 않았어요')).toBe(false); });
  it('택배 쪽과 첫 화면에 같은 수가 적힌다', () => { const said = `물건을 추천한 AI 답 ${comma(goods.total)}편 중 이 기한을 말한 답은 ${goods.said ? `${comma(goods.said)}편이에요` : '없어요'}`; expect(heardLine(parcel)).toBe(said); expect(page('parcel/').includes(said)).toBe(true); expect(plain(page('')).includes(`AI 답 ${comma(goods.total)}편 중알려 준 답 ${comma(goods.said)}편`)).toBe(true); });
});
describe('달력 파일', () => {
  const ics = (id, base, today) => { const item = CASES.find((c) => c.id === id); return calendarOf(item, base, solve(item, base, today), today); }; const alarms = (text) => [...text.matchAll(/TRIGGER:(\S+)/g)].map((m) => m[1]);
  it('기한이 짧아도 하루 전 아침 9시에 알린다', () => expect(alarms(ics('parcel', '2026-12-22', CHRISTMAS))).toEqual(['-PT15H']));
  it('남은 날보다 먼 알림은 넣지 않고, 알림은 밤이 아니라 아침 9시에 울린다', () => { expect(alarms(ics('dismissal', '2026-11-30', CHRISTMAS))).toEqual(['-P29DT15H', '-P6DT15H', '-PT15H']); expect(alarms(ics('wage', '2024-05-10', CHRISTMAS))).toEqual(['-P89DT15H', '-P29DT15H', '-P6DT15H', '-PT15H']); });
  it('그날 할 일과 조문을 적는다', () => { const text = ics('parcel', '2026-12-22', CHRISTMAS); expect(text.includes('SUMMARY:택배 반품 마지막 평일')).toBe(true); expect(text.includes('DTSTART;VALUE=DATE:20261229')).toBe(true); expect(text.includes('전자상거래법 제17조 제1항')).toBe(true); });
});
