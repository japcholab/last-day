import { readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { changedOn, message, OWNER } from '../scripts/notify.mjs'; import { savedWeeks } from '../scripts/count.mjs'; import { REVISED } from '../scripts/pages.mjs';
import { addDays, todayKey } from '../dist/js/dates.js';
const sitemap = readFileSync('dist/sitemap.xml', 'utf8'); const today = todayKey();
const rows = [...sitemap.matchAll(/<url><loc>https?:\/\/[^/]+\/(?:last-day\/)?([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?<\/url>/g)].map(([, path, at]) => ({ path, at }));
const seoulDay = (time) => new Date(Date.parse(time) + 9 * 3600e3).toISOString().slice(0, 10);
describe('검색엔진에 바뀐 쪽 알리기', () => {
  it('sitemap.xml의 모든 쪽에 바뀐 날이 있고, 오늘보다 뒤인 날은 없다', () => { expect(rows.length > 60).toBe(true); expect(rows.every(({ at }) => /^\d{4}-\d{2}-\d{2}$/.test(at) && at <= today)).toBe(true); });
  it('일력과 일마다의 쪽은 매일, AI 쪽은 새 답을 센 날, 질문·이름·분야 쪽은 새 답을 센 날과 글을 고친 날 가운데 늦은 날 바뀐 것으로 적는다', () => {
    const counted = seoulDay(savedWeeks()[0].countedAt); const edited = REVISED > counted ? REVISED : counted; const kinds = new Set();
    for (const { path, at } of rows) if (!path.startsWith('d/')) { const kind = path.match(/^(q|firm|c|ai)\//)?.[1] || 'daily'; kinds.add(kind); expect([path, at]).toEqual([path, { ai: counted, daily: today }[kind] || edited]); }
    expect(['ai', 'c', 'daily', 'q'].every((k) => kinds.has(k))).toBe(true);
  });
  it('날짜 쪽은 처음 올린 날과 새 답을 센 날 가운데 늦은 날을 적는다', () => {
    const last = rows.filter(({ path }) => path.startsWith('d/')).at(-1); const counted = seoulDay(savedWeeks()[0].countedAt); const opened = addDays(last.path.slice(2, 12), -60);
    expect(last.at).toBe(opened > counted ? opened : counted);
  });
  it('그날 바뀐 쪽만 고른다', () => {
    const xml = '<url><loc>https://a.b/x/</loc><lastmod>2026-12-25</lastmod></url><url><loc>https://a.b/x/q/1/</loc><lastmod>2026-12-24</lastmod></url>';
    expect(changedOn(xml, '2026-12-25')).toEqual(['https://a.b/x/']); expect(changedOn(xml, '2026-12-23')).toEqual([]);
  });
  it('사이트 주인임을 보이는 글이 배포한 파일에 그대로 있고, 보내는 글이 그 파일을 가리킨다', () => {
    expect(readFileSync(`dist/${OWNER}.txt`, 'utf8')).toBe(OWNER); expect(/^[a-zA-Z0-9-]{8,128}$/.test(OWNER)).toBe(true);
    const site = 'https://japcholab.github.io/last-day'; const m = message([`${site}/`], site);
    expect(m).toEqual({ host: 'japcholab.github.io', key: OWNER, keyLocation: `${site}/${OWNER}.txt`, urlList: [`${site}/`] });
  });
});
