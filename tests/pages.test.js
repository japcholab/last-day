import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { AIS } from '../dist/js/ais.js'; import { CASES, COUNTED } from '../dist/js/cases.js'; import { MEASURED } from '../dist/js/measured.js';
import * as states from '../dist/js/states.js'; import { sourceText } from '../dist/js/view.js';
const paths = readdirSync('dist', { recursive: true }).map(String).filter((p) => p.endsWith('index.html')).map((p) => p.replaceAll('\\', '/').replace('index.html', ''));
const html = new Map(paths.map((p) => [p, readFileSync(`dist/${p}index.html`, 'utf8')])); const pick = (re) => [...html.values()].map((h) => h.match(re)?.[1]);
describe('따로 열리는 주소', () => {
  it('일, 질문, AI, 날짜마다 쪽이 있다', () => { CASES.forEach((c) => expect(html.has(`${c.id}/`)).toBe(true)); COUNTED.forEach((c) => expect(html.has(`q/${c.slug}/`)).toBe(true)); AIS.forEach((a) => expect(html.has(`ai/${a.id}/`)).toBe(true)); expect(html.has('d/2026-12-22/')).toBe(true); });
  it('제목, 설명, 대표 주소가 쪽마다 모두 다르다', () => { for (const re of [/<title>([^<]+)/, /name="description" content="([^"]+)/, /rel="canonical" href="([^"]+)/]) { const all = pick(re); expect(all.every(Boolean)).toBe(true); expect(new Set(all).size).toBe(paths.length); } });
  it('공유 그림 파일이 실제로 있다', () => { const all = pick(/og:image" content="[^"]*?\/(og\/[^"]+)/); expect(all.every((f) => f && existsSync(`dist/${f}`))).toBe(true); });
  it('검색을 막지 않고, 쪽마다 GenRank.com 출처와 측정 주가 첫 HTML에 있다', () => { for (const h of html.values()) { expect(/noindex/.test(h)).toBe(false); expect(h.includes('AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>')).toBe(true); expect(/\d+월 \d+일 주 측정/.test(h)).toBe(true); } });
  it('질문 쪽은 그 질문의 GenRank.com 답으로 간다', () => COUNTED.forEach((c) => expect(html.get(`q/${c.slug}/`).includes(`https://www.genrank.com/ko-kr/q/${c.slug}`)).toBe(true)));
  it('안에서 거는 주소가 모두 열린다', () => { for (const [p, h] of html) for (const [, href] of h.matchAll(/href="(\.\.?\/[^"#]*)"/g)) { const to = new URL(href, `http://x/${p}`).pathname.slice(1); expect([p, href, existsSync(`dist/${to}`)]).toEqual([p, href, true]); } });
});
describe('AI마다 센 값', () => {
  const add = (k, f) => MEASURED.ais.reduce((a, x) => a + x[k][f], 0);
  it('AI별 합이 전체 합과 같다', () => { expect(add('law', 'said')).toBe(MEASURED.law.said); expect(add('law', 'total')).toBe(MEASURED.law.total); expect(add('law', 'named')).toBe(MEASURED.law.named); expect(add('long', 'said')).toBe(MEASURED.longWeeks.said); });
});
describe('화면에 적는 상태', () => {
  it('느림, 실패, 한도 초과, 새 오류마다 다른 말을 한다', () => { const week = '12월 20일 주'; const all = [sourceText.slow, sourceText.failed, sourceText.status({ ok: false, code: 'QUOTA_EXCEEDED' }), sourceText.status({ ok: false, code: 'UNAVAILABLE' }), sourceText.status({ ok: false, code: 'NEW' })]; expect(new Set(all).size).toBe(5); expect(sourceText.status({ ok: true })).toBe(''); expect(states.oldWeek(week).includes(week)).toBe(true); });
});
