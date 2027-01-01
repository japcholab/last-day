// 사진에 찍히는 날짜: 누르기 전에는 찍은 날, 누르면 마지막 날. 내 사진에 찍는 글의 수는 GenRank.com 답과 같아야 한다.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { CASES } from '../dist/js/cases.js'; import { comma, longDate, solve } from '../dist/js/core.js'; import { addDays } from '../dist/js/dates.js';
import { cardLines, fitPhoto, stampPath, stampSvg, stampText, wrap } from '../dist/js/stamp.js'; import { stripButtons, stripPhotos } from '../dist/js/strip.js'; import { THREE_YEARS } from '../dist/js/album.js';
import { claim, opening } from '../dist/js/view.js';
const TODAY = '2026-12-28'; const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); const caseOf = (id) => CASES.find((c) => c.id === id);
const home = readFileSync('dist/index.html', 'utf8');
describe('필름 사진의 날짜', () => {
  it('해는 두 자리, 달과 날은 앞에 0 없이 적는다', () => { expect(stampText('2027-01-05')).toBe("'27 1 5"); expect(stampText('2030-11-30')).toBe("'30 11 30"); });
  it('숫자 열 개가 모두 다르게 그려진다', () => { const shapes = Array.from({ length: 10 }, (_, n) => stampPath(String(n)).d); expect(new Set(shapes).size).toBe(10); expect(shapes.every((d) => d.startsWith('M'))).toBe(true); });
  it('글자가 늘면 폭도 늘고, 모르는 글자는 멈춘다', () => { expect(stampPath('11').width > stampPath('1').width).toBe(true); let error; try { stampPath('가'); } catch (e) { error = e; } expect(Boolean(error)).toBe(true); });
  it('그림으로만 보이므로 화면 읽기 프로그램에는 숨긴다. 같은 날짜는 단추의 이름표에 있다', () => { expect(stampSvg('2027-01-25', 'last').includes('aria-hidden="true"')).toBe(true); });
});
describe('첫 화면의 사진', () => {
  it('석 장 모두 찍은 날과 마지막 날을 함께 지녀, 누르면 바뀌어 보인다', () => {
    const html = stripButtons(TODAY); for (const { item, day } of stripPhotos(TODAY)) { const { last } = solve(item, day, TODAY); const button = html.match(new RegExp(`<button[^>]*data-shot="${item.id}".*?</button>`, 's'))[0]; expect([item.id, button.includes(stampSvg(day, 'taken')), button.includes(stampSvg(last, 'last'))]).toEqual([item.id, true, true]); }
  });
  it('사진 앞에는 두 문장만 있고, AI 답을 센 문장은 사진 바로 뒤에 온다', () => {
    expect(plain(opening)).toBe('교통사고 배상은 보통 3년 안에 청구해야 해요. 사진을 누르면 찍은 날이 마지막 날로 바뀌어요.'); const at = ['<h1>', 'class="one"', 'id="strip"', 'id="claim"', 'id="pad"'].map((x) => home.indexOf(x)); expect(at.every((x, i) => x > 0 && (!i || x > at[i - 1]))).toBe(true);
    const before = plain(home.slice(at[0], at[2]).replace(/<ul[^>]*$/, '')); expect([before, before.length <= 80]).toEqual([before, true]); expect(home.includes(claim)).toBe(true);
  });
});
describe('내 사진에 찍는 글', () => {
  it('무슨 일인지 고르면 그 일의 마지막 날과, 그 기한을 말한 AI 답의 수를 적는다', () => {
    for (const item of CASES) { const r = solve(item, addDays(TODAY, -3), TODAY); const [title, told] = cardLines(item, r); expect([item.id, title]).toEqual([item.id, `${item.name}, ${longDate(r.last)}까지`]); expect([item.id, told.includes(`AI 답 ${comma(item.all.total)}편 중`), told.endsWith('GenRank.com')]).toEqual([item.id, true, true]); }
  });
  it('고르기 전에는 3년으로 셌다고 밝히고, 지난 기한은 남은 것처럼 적지 않는다', () => {
    expect(cardLines(THREE_YEARS, solve(THREE_YEARS, '2024-03-05', TODAY))[0]).toBe('3년 기한이면 2027년 3월 5일까지'); const wage = caseOf('wage'); expect(cardLines(wage, solve(wage, '2021-05-01', TODAY))[0].endsWith('에 끝났어요')).toBe(true);
  });
  it('사진은 비율을 지키고, 긴 쪽이 정한 크기를 넘지 않으며, 작은 사진은 늘리지 않는다', () => { expect(fitPhoto(4000, 3000)).toEqual({ width: 1600, height: 1200 }); expect(fitPhoto(3000, 4000)).toEqual({ width: 1200, height: 1600 }); expect(fitPhoto(800, 600)).toEqual({ width: 800, height: 600 }); });
  it('글이 길면 띄어쓰기에서 줄을 바꾸고, 한 글자도 빠뜨리지 않는다', () => { const text = 'AI 답 324편 중 이 기한을 말한 답은 43편이에요 · GenRank.com'; const lines = wrap(text, 16, (t) => t.length); expect(lines.length > 1 && lines.every((x) => x.length <= 16)).toBe(true); expect(lines.join(' ')).toBe(text); expect(wrap('짧은 글', 100, (t) => t.length)).toEqual(['짧은 글']); });
  it('사진을 기기 밖으로 보내는 코드가 없다', () => { const code = readFileSync('src/stamp.js', 'utf8'); for (const word of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'http://', 'https://']) expect([word, code.includes(word)]).toEqual([word, false]); });
});
