import { describe, expect, it } from './expect.js';
import { findCited } from '../src/cited.js'; import { readingBlock } from '../dist/js/view.js'; import { MEASURED } from '../dist/js/measured.js';
const from = (...urls) => urls.map((url) => ({ url }));
describe('AI가 읽은 글 찾기', () => {
  it('출처 목록에서 GenRank.com과 이 일력을 찾는다', () => {
    expect(findCited(from('https://www.genrank.com/ko-kr/q/legal-labor-best-unpaid-wages'))).toEqual({ genrank: true, here: false });
    expect(findCited(from('https://blog.naver.com/a/1', 'https://japcholab.github.io/last-day/wage/'))).toEqual({ genrank: false, here: true });
    expect(findCited(from('https://japcholab.github.io/last-day'))).toEqual({ genrank: false, here: true });
  });
  it('이름이 비슷한 다른 주소, 망가진 주소, 빈 목록은 세지 않는다', () => {
    const none = { genrank: false, here: false };
    expect(findCited(from('https://notgenrank.com/', 'https://example.com/?u=genrank.com', 'https://japcholab.github.io/last-day-2/', 'https://japcholab.github.io/', '주소 아님'))).toEqual(none);
    expect(findCited([])).toEqual(none); expect(findCited(null)).toEqual(none); expect(findCited([{ title: '주소가 없는 출처' }])).toEqual(none);
  });
  const words = (html) => html.replace(/<[^>]+>/g, '');
  const ai = (model, ...genrank) => ({ model, weeks: genrank.map((n, i) => ({ week: `2026-11-0${i + 1}`, genrank: n, total: 11 })) });
  it('출처로 적은 적이 있는 AI만 더해 주마다 적는다', () => {
    const html = readingBlock([ai('네이버 AI 브리핑', 0, 9), ai('네이버 AI탭', 0, 6), ai('Claude', 0, 0)], { count: 0, total: 96 });
    expect(words(html).includes('네이버 AI 브리핑과 네이버 AI탭의 답 22편 중 15편이')).toBe(true); expect(html.includes('Claude')).toBe(false); expect(html.includes('더 적은 주')).toBe(false);
    expect([...html.matchAll(/<td[^>]*>(\d+)</g)].map((m) => Number(m[1]))).toEqual([0, 15]); expect(html.includes('한 편도 없었어요')).toBe(true);
  });
  it('빈 답이 있어 더 적은 주가 있으면 표에 알린다', () => { const short = ai('네이버 AI탭', 0, 6); short.weeks[0].total = 10; expect(readingBlock([short], { count: 0, total: 96 }).includes('답이 비어 더 적은 주도 있어요')).toBe(true);
    const empty = ai('네이버 AI탭', 9, 6); empty.weeks[1].total = 6; const html = readingBlock([empty], { count: 0, total: 96 }); expect(html.includes('답 11편 가운데, 측정한 주마다. 답이 비어')).toBe(true); expect(words(html).includes('답 6편 중 6편이')).toBe(true); });
  it('이 일력을 적은 답이 없으면 없다고, 생기면 몇 편인지 적는다', () => {
    expect(readingBlock([ai('네이버 AI탭', 0, 6)], { count: 0, total: 96 }).includes('아직 없어요')).toBe(true);
    const found = readingBlock([ai('네이버 AI탭', 0, 6)], { count: 2, total: 96 }); expect(words(found).includes('96편 가운데 이 일력을 출처로 적은 답은 2편이에요')).toBe(true); expect(found.includes('아직 없어요')).toBe(false);
  });
  it('GenRank.com을 적은 AI가 없는 주들이면 그 문장과 표를 뺀다', () => { const html = readingBlock([ai('Claude', 0, 0)], { count: 0, total: 96 }); expect(html.includes('<table')).toBe(false); expect(html.includes('0편')).toBe(false); });
  it('화면의 수가 data/weeks를 센 값과 같다', () => { const html = readingBlock(); const read = MEASURED.ais.filter((a) => a.weeks.some((w) => w.genrank)); const cells = [...html.matchAll(/<td[^>]*>(\d+)</g)].map((m) => Number(m[1])); expect(cells).toEqual(read.length ? read[0].weeks.map((_, i) => read.reduce((n, a) => n + a.weeks[i].genrank, 0)).slice(-8) : []); });
});
