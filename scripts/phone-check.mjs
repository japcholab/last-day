// 휴대폰 여섯 폭에서 쪽마다 넘침, 글자 크기, 누르는 자리, 글자 대비를 재서 docs/phone.md에 적는다. 실행 방법은 og.mjs와 같다.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { samplePhoto } from './sample-photo.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const SIZES = [[320, 568], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932]];
const PAGES = [['첫 화면, 평일', '', '2026-12-24'], ['첫 화면, 쉬는 날', '', '2026-12-26'], ['첫 화면, 사진을 누른 뒤', '', '2026-12-28', (p) => p.click('[data-shot=traffic]')], ['첫 화면, 내 사진을 고른 뒤', '', '2026-12-28', (p) => p.setInputFiles('#photo', { name: 'IMG_20240305_101010.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no exif') })], ['첫 화면, 마지막 날이 찍힌 내 사진', '', '2026-12-28', async (p) => { await p.setInputFiles('#photo', PHOTO); await p.waitForSelector('#card'); }], ['일: 택배 반품', 'parcel/'], ['일: 못 받은 월급', 'wage/'], ['질문: 교통사고', 'q/legal-personal-injury-best-traffic-accident/'], ['질문: 부당해고', 'q/labor-lawyers-unfair-dismissal-cases-ko/'], ['이름: 법무법인 대륜', 'firm/법무법인-대륜/'], ['분야: 노동', 'c/labor/'], ['AI: Claude', 'ai/claude/'], ['날짜: 12월 28일', 'd/2026-12-28/']];
const TORN_MS = 1300; // 여러 장이 다 뜯길 때까지
const LIMIT = { tap: 44, font: 13, contrast: 4.5, skew: 1 };
/** 화면 안에서 실행한다. 문장 속 링크는 누르는 자리 크기를 재지 않는다(WCAG 2.5.8의 예외). */
function measure() {
  const STAMP_EDGE = 4;
  document.querySelectorAll('details').forEach((d) => { d.open = true; });
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number); const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0) return c; } return [255, 255, 255]; };
  const texts = [...document.querySelectorAll('body *')].filter((e) => !e.closest('#toast') && shown(e) && Number(getComputedStyle(e).opacity) > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const ratio = (e) => { const a = lum(rgb(getComputedStyle(e).color)); const b = lum(back(e)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const taps = [...document.querySelectorAll('button, a, summary, label, textarea, .pick')].filter((e) => shown(e) && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline'));
  const small = taps.map((e) => ({ h: Math.round(e.getBoundingClientRect().height), t: e.textContent.trim().slice(0, 14) })).sort((a, b) => a.h - b.h);
  const low = texts.map((e) => ({ r: ratio(e), t: e.textContent.trim().slice(0, 14) })).sort((a, b) => a.r - b.r)[0];
  const edge = document.querySelector('h1').getBoundingClientRect().left; const skew = Math.max(...[...document.querySelectorAll('header > a:first-child, h2')].filter(shown).map((e) => Math.abs(e.getBoundingClientRect().left - edge))); // 머리글과 제목의 왼쪽 끝이 한 줄로 맞는지
  const big = document.querySelector('.sheet-day'); const inside = big.closest('.sheet').getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(big); const word = range.getBoundingClientRect(); const wide = Math.max(0, ...[...document.querySelectorAll('.strip .stamp')].map((e) => parseFloat(getComputedStyle(e).width) + STAMP_EDGE * 2 - e.parentElement.clientWidth)); // 사진에 찍힌 날짜가 사진 칸 밖으로 나가는지
  const out = Math.ceil(Math.max(inside.left - word.left, word.right - inside.right, wide)); // 큰 글자가 종이 밖으로 나가는지
  return { skew: Math.round(skew), over: Math.max(out, document.documentElement.scrollWidth - innerWidth), font: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), tap: small[0], contrast: low, first: [...document.querySelectorAll('.sheet-day, .tonight, .ends li, .go, .left')].filter((e) => e.getBoundingClientRect().bottom <= innerHeight).length };
}
/** 첫 화면에 위에서부터 무엇이 어떤 크기로 놓이는지. 그림을 열지 않아도 배치를 알 수 있게 글로 남긴다. */
const PARTS = [['제목', 'h1'], ['한 줄 설명', '.one'], ['누르면 일력이 뜯기는 사진 석 장', '#strip'], ['내 사진 고르기', '#album-open'], ['일력을 묶은 검은 띠', '.bind'], ['오늘 날짜', '.day .sheet-day'], ['요일', '.day-side b'], ['오늘 밤 12시에 끝나요', '.tonight'], ['남은 시간', '.clock'], ['끝나는 일 첫 줄', '.ends li'], ['기한을 알려 준 AI 답의 수', '.ends .told'], ['남은 장의 두께', '#stack']];
const layout = (parts) => parts.map(([name, sel]) => { const e = document.querySelector(sel); const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { name, top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height), font: c.fontFamily.split(',')[0].replaceAll('"', ''), size: Math.round(parseFloat(c.fontSize)), weight: c.fontWeight, text: e.innerText.trim().length > 0 }; });
const b = await chromium.launch(); const PHOTO = await samplePhoto(b); const rows = []; let parts = [];
// 폭 여섯 가지를 동시에 잰다. 한 폭 안에서는 쪽을 차례로 열어 컴퓨터에 부담을 주지 않는다.
await Promise.all(SIZES.map(async ([width, height]) => {
  for (const [name, path, date, act] of PAGES) {
    const c = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Seoul' }); const p = await c.newPage(); if (date) await p.clock.setFixedTime(new Date(`${date}T12:00:00+09:00`)); // 첫 화면은 날마다 달라 평일과 쉬는 날을 정해 두고 잰다.
    await p.goto(`http://localhost:4173/${path}`, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    if (act) { await act(p); await p.waitForTimeout(TORN_MS); }
    if (name === PAGES[0][0] && width === 390) parts = await p.evaluate(layout, PARTS);
    rows.push({ name, path, width, height, ...(await p.evaluate(measure)) }); await c.close();
  }
}));
await b.close(); rows.sort((x, y) => PAGES.findIndex(([n]) => n === x.name) - PAGES.findIndex(([n]) => n === y.name) || x.width - y.width);
const ok = (r) => r.over <= 0 && r.font >= LIMIT.font && r.tap.h >= LIMIT.tap && r.contrast.r >= LIMIT.contrast && r.skew <= LIMIT.skew; const bad = rows.filter((r) => !ok(r));
mkdirSync('docs', { recursive: true });
writeFileSync('docs/phone.md', `# 휴대폰에서 잰 값

\`scripts/phone-check.mjs\`가 쪽 ${PAGES.length}가지를 휴대폰 폭 ${SIZES.length}가지로 열어 잰 값입니다. 접어 둔 표도 모두 펼치고 쟀습니다. 문장 속 링크는 WCAG 2.5.8의 예외라 누르는 자리에서 뺐습니다. 기준은 화면과 종이 밖으로 넘침 0px, 글자 ${LIMIT.font}px 이상, 누르는 자리 높이 ${LIMIT.tap}px 이상, 글자 대비 ${LIMIT.contrast}:1 이상, 머리글과 제목의 왼쪽 끝 차이 ${LIMIT.skew}px 이하입니다. ${rows.length}칸 중 **${rows.length - bad.length}칸이 통과**했습니다.

![첫 화면, 사진을 누른 뒤, 마지막 날이 찍힌 내 사진, 사진첩 벽, 내 마지막 날, 로펌에 전화할 말](phone.png)

## 첫 화면의 배치 (390×844)

노란 벽(#e9b52e)에 흰 종이 일력(#fdfdfb) 한 장이 걸려 있습니다. 제목과 일력 사이에 찍은 날이 적힌 사진 석 장과 내 사진을 고르는 검은 칸이 나란히 있고, 사진을 누르면 그 날짜가 빨간 마지막 날로 바뀌면서 아래 일력이 그 마지막 날까지 뜯겨 나갑니다. 가장 큰 것은 날짜이고, 빨강(#c4161c)은 사진에 찍힌 마지막 날, 밤 12시에 끝난다는 말, 남은 시간, AI가 기한을 말하지 않은 칸, 쉬는 날의 날짜에만 씁니다. 주황은 사진에 찍힌 찍은 날에만 씁니다.

| 위에서부터 | 시작 높이 | 크기(가로×세로) | 글꼴 | 글자 크기 |
|---|---|---|---|---|
${parts.map((x) => `| ${x.name} | ${x.top}px | ${x.width}×${x.height}px | ${x.text ? `${x.font} ${x.weight}` : '-'} | ${x.text ? `${x.size}px` : '-'} |`).join('\n')}

## 여섯 폭에서 잰 값

| 쪽 | 화면 | 밖으로 넘침 | 가장 작은 글자 | 가장 낮은 누르는 자리 | 가장 낮은 대비 | 왼쪽 끝 차이 |
|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.name} | ${r.width}×${r.height} | ${Math.max(0, r.over)}px | ${r.font}px | ${r.tap.h}px | ${r.contrast.r.toFixed(1)}:1 | ${r.skew}px |`).join('\n')}
`);
console.log(parts.map((x) => `${x.name} ${x.top}~${x.top + x.height}`).join(', ')); console.log(`${rows.length}칸 중 ${rows.length - bad.length}칸 통과`); for (const r of bad.slice(0, 12)) console.log(r.name, r.width, JSON.stringify({ skew: r.skew, over: r.over, font: r.font, tap: r.tap, contrast: r.contrast })); if (bad.length) process.exitCode = 1;
