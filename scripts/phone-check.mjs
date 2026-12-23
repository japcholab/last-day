// 휴대폰 여섯 폭에서 쪽마다 넘침, 글자 크기, 누르는 자리, 글자 대비를 재서 docs/phone.md에 적는다. 실행 방법은 og.mjs와 같다.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const SIZES = [[320, 568], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932]];
const PAGES = [['첫 화면', ''], ['일: 못 받은 월급', 'wage/'], ['질문: 교통사고', 'q/legal-personal-injury-best-traffic-accident/'], ['AI: Claude', 'ai/claude/'], ['날짜: 12월 28일', 'd/2026-12-28/']];
const LIMIT = { tap: 44, font: 13, contrast: 4.5 };
/** 화면 안에서 실행한다. 문장 속 링크는 누르는 자리 크기를 재지 않는다(WCAG 2.5.8의 예외). */
function measure() {
  document.querySelectorAll('details').forEach((d) => { d.open = true; });
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number); const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0) return c; } return [255, 255, 255]; };
  const texts = [...document.querySelectorAll('body *')].filter((e) => !e.closest('#toast') && shown(e) && Number(getComputedStyle(e).opacity) > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const ratio = (e) => { const a = lum(rgb(getComputedStyle(e).color)); const b = lum(back(e)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const taps = [...document.querySelectorAll('button, a, summary, label, textarea, .pick')].filter((e) => shown(e) && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline'));
  const small = taps.map((e) => ({ h: Math.round(e.getBoundingClientRect().height), t: e.textContent.trim().slice(0, 14) })).sort((a, b) => a.h - b.h);
  const low = texts.map((e) => ({ r: ratio(e), t: e.textContent.trim().slice(0, 14) })).sort((a, b) => a.r - b.r)[0];
  return { over: document.documentElement.scrollWidth - innerWidth, font: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), tap: small[0], contrast: low, first: [...document.querySelectorAll('.sheet-day, .tonight, .ends li, .go, .left')].filter((e) => e.getBoundingClientRect().bottom <= innerHeight).length };
}
const b = await chromium.launch(); const rows = [];
await Promise.all(PAGES.map(async ([name, path]) => {
  for (const [width, height] of SIZES) {
    const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }); const p = await c.newPage(); await p.goto(`http://localhost:4173/${path}`, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    rows.push({ name, path, width, height, ...(await p.evaluate(measure)) }); await c.close();
  }
}));
await b.close(); rows.sort((x, y) => PAGES.findIndex(([n]) => n === x.name) - PAGES.findIndex(([n]) => n === y.name) || x.width - y.width);
const ok = (r) => r.over <= 0 && r.font >= LIMIT.font && r.tap.h >= LIMIT.tap && r.contrast.r >= LIMIT.contrast; const bad = rows.filter((r) => !ok(r));
mkdirSync('docs', { recursive: true });
writeFileSync('docs/phone.md', `# 휴대폰에서 잰 값

\`scripts/phone-check.mjs\`가 쪽 ${PAGES.length}가지를 휴대폰 폭 ${SIZES.length}가지로 열어 잰 값입니다. 접어 둔 표도 모두 펼치고 쟀습니다. 문장 속 링크는 WCAG 2.5.8의 예외라 누르는 자리에서 뺐습니다. 기준은 옆으로 넘침 0px, 글자 ${LIMIT.font}px 이상, 누르는 자리 높이 ${LIMIT.tap}px 이상, 글자 대비 ${LIMIT.contrast}:1 이상입니다. ${rows.length}칸 중 **${rows.length - bad.length}칸이 통과**했습니다.

![왼쪽부터 첫 화면, 내 마지막 날, 질문 쪽, AI 쪽](phone.png)

| 쪽 | 화면 | 옆으로 넘침 | 가장 작은 글자 | 가장 낮은 누르는 자리 | 가장 낮은 대비 |
|---|---|---|---|---|---|
${rows.map((r) => `| ${r.name} | ${r.width}×${r.height} | ${Math.max(0, r.over)}px | ${r.font}px | ${r.tap.h}px | ${r.contrast.r.toFixed(1)}:1 |`).join('\n')}
`);
console.log(`${rows.length}칸 중 ${rows.length - bad.length}칸 통과`); for (const r of bad.slice(0, 12)) console.log(r.name, r.width, JSON.stringify({ over: r.over, font: r.font, tap: r.tap, contrast: r.contrast })); if (bad.length) process.exitCode = 1;
