// README에 넣을 오류·빈 결과 화면 캡처. 실제 화면에 정해 둔 응답을 넣어 찍는다. 실행 방법은 og.mjs와 같다.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const URL_HOME = 'http://localhost:4173/'; mkdirSync('docs', { recursive: true }); const b = await chromium.launch();
const json = (o) => (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
const wait = (ms) => new Promise((d) => setTimeout(d, ms));
async function shot(status, prepare, target) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await p.route('**/data/status.json', status); await p.goto(URL_HOME, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => document.fonts.ready); await prepare(p);
  const box = await (await p.$(target)).boundingBox(); const top = await p.evaluate(() => scrollY);
  return (await p.screenshot({ fullPage: true, clip: { x: 0, y: Math.max(0, box.y + top - 130), width: 390, height: 270 } })).toString('base64');
}
const shots = await Promise.all([
  shot(json({ ok: false, code: 'QUOTA_EXCEEDED' }), (p) => p.waitForSelector('#stale:not([hidden])'), '#stale'),
  shot(async (r) => { await wait(7000); await r.abort().catch(() => {}); }, (p) => p.waitForSelector('#stale:not([hidden])'), '#stale'),
  shot((r) => r.fulfill({ status: 503, body: '' }), (p) => p.waitForSelector('#stale:not([hidden])'), '#stale'),
  shot(json({ ok: true }), async (p) => { await p.fill('#paste', '교통사고 전문 변호사로 김 변호사를 추천합니다. 상담료를 확인하세요.'); await p.click('#check'); }, '#paste-out'),
]);
const page = await b.newPage({ viewport: { width: 1640, height: 330 } });
await page.setContent(`<div style="display:grid;grid-template-columns:repeat(4,390px);gap:20px;padding:0 10px;font:700 19px 'Malgun Gothic',sans-serif">${['하루 한도를 다 썼을 때', '확인이 늦어질 때', '확인에 실패했을 때', '받은 답에 기한이 없을 때'].map((t, i) => `<figure style="margin:0"><figcaption style="padding:12px 0">${t}</figcaption><img src="data:image/png;base64,${shots[i]}"></figure>`).join('')}</div>`);
await page.screenshot({ path: 'docs/states.png' }); await b.close();
