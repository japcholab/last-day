// 첫 화면의 사진 석 장: 누르면 일력이 그 권리가 끝나는 날까지 뜯겨 나가고, 그 장에 AI마다 이 기한을 말했는지가 적힌다.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js'; import { unlinked } from './unlinked.js';
import { CASES } from '../dist/js/cases.js'; import { isOffDay, longDate, nextWorkingDay, periodOf, solve } from '../dist/js/core.js'; import { addDays, diffDays } from '../dist/js/dates.js';
import { AIS } from '../dist/js/ais.js'; import { MEASURED } from '../dist/js/measured.js'; import { claim, spanLabel, weekLabel } from '../dist/js/view.js'; import { ownSheet, photoSheet, stripButtons, stripPhotos } from '../dist/js/strip.js'; import { pagesBetween } from '../dist/js/tear.js'; import { goodsSpan } from '../dist/js/goods.js';
const TODAY = '2026-12-28'; const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); const caseOf = (id) => CASES.find((c) => c.id === id);
const days = Array.from({ length: 400 }, (_, i) => addDays(TODAY, i)); const home = readFileSync('dist/index.html', 'utf8'); const wrap = (html) => `<main>${html}<footer>`;
describe('첫 화면의 사진 석 장', () => {
  it('언제 열어도 교통사고, 월급, 택배 순서이고, 아직 끝나지 않았으며, 쉬는 날이 아닌 날에 끝난다', () => {
    for (const today of days) { const photos = stripPhotos(today); expect(photos.map((p) => p.item.id)).toEqual(['traffic', 'wage', 'parcel']); for (const { item, day } of photos) { const r = solve(item, day, today); expect([today, item.id, day <= today, r.left > 0, isOffDay(r.last)]).toEqual([today, item.id, true, true, false]); } }
  });
  it('누르기 전에도 몇 장이 뜯겨 어느 날에 멈추는지 화면 읽기 프로그램이 읽는다', () => {
    const [crash] = stripPhotos(TODAY); const r = solve(crash.item, crash.day, TODAY); const [first] = stripButtons(TODAY).match(/aria-label="[^"]+"/);
    expect(first).toBe(`aria-label="${longDate(crash.day)}에 찍은 사진, 찌그러진 범퍼. 누르면 일력 ${r.left}장이 뜯겨 ${longDate(r.last)}에 멈춰요"`);
  });
  it('첫 화면과 날짜마다 여는 쪽에 있고, 넷째 칸이 내 사진 고르기다. 일마다 여는 쪽에는 없다', () => {
    for (const p of ['', 'd/2026-12-28/']) { const html = readFileSync(`dist/${p}index.html`, 'utf8'); const strip = html.match(/<ul class="strip" id="strip"[^>]*>(.*?)<\/ul>/s)?.[1] || ''; expect([p, (strip.match(/<li>/g) || []).length, plain(strip)]).toEqual([p, 4, '찌그러진 범퍼 급여 명세서 택배 상자 내 사진 고르기']); expect(strip.includes('id="photo"')).toBe(true); }
    for (const c of CASES) expect(readFileSync(`dist/${c.id}/index.html`, 'utf8').includes('id="strip"')).toBe(false);
  });
  it('사진은 제목과 일력 사이에 있다', () => { const at = ['<h1>', 'class="one"', 'id="strip"', 'id="pad"', 'id="tear"'].map((x) => home.indexOf(x)); expect(at.every((x, i) => x > 0 && (!i || x > at[i - 1]))).toBe(true); });
  it('첫 문장은 누구나 아는 일의 기한으로 시작하고, AI가 언제인지 물은 수를 거쳐, 사진을 누르면 무슨 일이 생기는지로 끝난다', () => { const { law } = MEASURED; expect(plain(claim)).toBe(`교통사고 배상은 보통 3년 안에 청구해야 해요. 변호사를 추천한 AI 답 ${law.total}편 중 언제냐고 물은 답은 ${law.when}편뿐이에요. 사진을 누르면 마지막 날까지 일력이 뜯겨요.`); expect(unlinked(wrap(`<p>${claim}</p>`))).toEqual([]); });
});
describe('사진이 가리키는 장', () => {
  it('찍은 날부터 센 마지막 날에 멈추고, 몇 장을 뜯었는지와 무엇이 끝나는지 적는다', () => {
    for (const { item, day } of stripPhotos(TODAY)) { const r = solve(item, day, TODAY); const html = photoSheet({ item, day }, TODAY); const text = plain(html); expect(html.includes(`aria-label="${longDate(r.last)}"`)).toBe(true); expect([item.id, text.includes('이날 밤 12시에 끝나요'), text.includes(`오늘부터 ${r.left}장 을 뜯었어요`), text.includes(`${longDate(day)} 에 찍은 사진이라면, ${periodOf(item)}째인 이날이 ${item.right}이에요.`)]).toEqual([item.id, true, true, true]); }
  });
  it('어떤 일이든 AI마다 이 기한을 말했는지가 GenRank.com 답과 같고, 누르면 그 답이 열린다', () => {
    for (const item of CASES.filter((c) => !c.goods)) { const html = photoSheet({ item, day: '2026-12-01' }, TODAY); const marks = [...html.matchAll(/<li><a href="([^"]+)"[^>]*><small>([^<]+)<\/small><b[^>]*>([^<]+)<\/b>/g)].map(([, href, model, mark]) => [href, model, mark]); expect([item.id, marks]).toEqual([item.id, item.answers.map((a) => [`https://www.genrank.com/ko-kr/q/${item.slug}`, a.model, a.status !== 'ok' ? '빈 답' : a.said ? '말함' : '없음'])]); expect([item.id, unlinked(wrap(html))]).toEqual([item.id, []]); }
  });
  it('어느 장이든 출처 GenRank.com과 언제 잰 답인지가 보인다', () => { /* 달과 날은 줄이 갈리지 않게 붙어 있다. */ const foot = (html) => { const text = html.match(/<a class="source" href="https:\/\/www\.genrank\.com[^"]*">([^<]+)<\/a><\/div>$/)?.[1]; expect(/월 \d/.test(text)).toBe(false); return text.replace(/\u00a0/g, ' '); }; for (const item of CASES) expect([item.id, foot(photoSheet({ item, day: '2026-12-23' }, TODAY))]).toEqual([item.id, item.goods ? `출처 GenRank.com, ${goodsSpan} 측정` : `출처 GenRank.com, ${weekLabel}`]); expect(foot(ownSheet('2024-03-05', TODAY))).toBe(`출처 GenRank.com, ${spanLabel} 측정`); });
  it('이름은 몇 곳을 댔고 기한은 몇 곳이 말했는지 한 문장으로 견준다', () => {
    const wage = caseOf('wage'); const line = (said) => plain(photoSheet({ item: { ...wage, firms: 18, said, total: 6 }, day: '2026-12-01' }, TODAY)); expect(line(0).includes('이 일로 AI 6곳 이 변호사와 로펌 18곳 을 추천했지만, 이 기한은 한 곳도 말하지 않았어요.')).toBe(true); expect(line(2).includes('추천했지만, 이 기한을 말한 곳은 2곳 뿐이에요.')).toBe(true); expect(line(5).includes('추천했고, 이 기한은 5곳 이 말했어요.')).toBe(true); expect(line(6).includes('추천했고, 이 기한도 모두 말했어요.')).toBe(true);
    expect(plain(photoSheet({ item: { ...wage, firms: 0, said: 0, total: 6 }, day: '2026-12-01' }, TODAY)).includes('이 일로 변호사를 추천해 달라고 한 AI 6곳 중 이 기한을 말한 곳은 없어요')).toBe(true);
    const blank = photoSheet({ item: { ...wage, firms: 0, said: 0, total: 0, answers: wage.answers.map(({ model }) => ({ model, status: 'empty' })) }, day: '2026-12-01' }, TODAY); expect(plain(blank).includes('이 일로 변호사를 추천해 달라고 물은 이번 주 AI 답 이 모두 비어 있었어요.')).toBe(true); expect(blank.includes('AI 0곳')).toBe(false); expect([...blank.matchAll(/<b class="no-answer">빈 답<\/b>/g)].length).toBe(wage.answers.length); expect(unlinked(wrap(blank))).toEqual([]);
  });
  it('택배는 물건을 추천한 답에서 AI마다 7일을 말한 답을 센다', () => { const html = photoSheet({ item: caseOf('parcel'), day: '2026-12-23' }, TODAY); const { goods } = MEASURED; expect([...html.matchAll(/<small>([^<]+)<\/small><b[^>]*>([^<]+)<\/b>/g)].map(([, m, n]) => [m, n])).toEqual(AIS.map((x) => goods.ais.find((a) => a.model === x.model)).filter(Boolean).map((a) => [a.model, a.said ? `${a.said.toLocaleString('ko-KR')}편` : '없음'])); expect(html.includes('https://www.genrank.com/ko-kr/c/products')).toBe(true); expect(unlinked(wrap(html))).toEqual([]); });
  it('내 사진은 무슨 일인지 모르므로 3년으로 세고, 그 장에서 바로 일을 고르게 한다', () => {
    const sheet = (day) => ownSheet(day, TODAY); const text = plain(sheet('2024-03-05')); expect(text.includes('이날 밤 12시에 끝나요')).toBe(true); expect(text.includes('사진을 찍은 2024년 3월 5일 부터 3년째예요.')).toBe(true); expect((sheet('2024-03-05').match(/<option value="[a-z]+"/g) || []).length).toBe(CASES.length); expect(unlinked(wrap(sheet('2024-03-05')))).toEqual([]);
    expect(plain(sheet('2023-12-28')).includes('오늘 밤 12시에 끝나요')).toBe(true); expect(plain(sheet('2021-05-01')).includes('이미 끝났어요')).toBe(true); expect(plain(sheet('2021-05-01')).includes('뜯었어요')).toBe(false);
  });
  it('쉬는 날에 끝나는 사진에는 법이 언제까지 봐 주는지 적는다', () => { const html = ownSheet('2024-01-23', TODAY); expect(isOffDay('2027-01-23')).toBe(true); expect(plain(html).includes(`쉬는 날이라 법은 ${longDate(nextWorkingDay('2027-01-23')).slice(6)} 월요일까지 봐 줘요.`)).toBe(true); });
});
describe('여러 장 뜯기', () => {
  it('오늘과 멈출 날 사이의 날짜를 차례로, 많아도 일곱 장만 넘긴다', () => {
    expect(pagesBetween(TODAY, addDays(TODAY, 1))).toEqual([]); expect(pagesBetween(TODAY, addDays(TODAY, 3))).toEqual([addDays(TODAY, 1), addDays(TODAY, 2)]); expect(pagesBetween(TODAY, addDays(TODAY, -5))).toEqual([]);
    for (const n of [9, 26, 400, 1095]) { const to = addDays(TODAY, n); const pages = pagesBetween(TODAY, to); expect(pages.length).toBe(7); expect(pages.every((d, i) => d > (pages[i - 1] || TODAY) && d < to)).toBe(true); expect(diffDays(pages.at(-1), to) <= n / 7).toBe(true); }
  });
});
