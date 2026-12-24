// README에 넣을 화면 캡처 세 장: 첫 화면(first), 휴대폰 화면 넷(phone), 오류·빈 결과 여섯(states). 오류는 실제 화면에 정해 둔 응답을 넣어 찍는다. 실행 방법은 og.mjs와 같다.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const URL_HOME = 'http://localhost:4173/'; mkdirSync('docs', { recursive: true }); const b = await chromium.launch();
const json = (o) => (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
const wait = (ms) => new Promise((d) => setTimeout(d, ms));
const WEEKDAY_NOON = new Date('2026-12-24T12:00:00+09:00'); // 언제 찍어도 같은 장이 나오게 평일 낮으로 정해 둔다.
const open = async (options = {}) => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', ...options })).newPage(); await p.clock.setFixedTime(WEEKDAY_NOON); return p; };
async function shot(status, prepare, target) {
  const p = await open(); await p.route('**/data/status.json', status); await p.goto(URL_HOME, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => document.fonts.ready); await prepare(p);
  const box = await (await p.$(target)).boundingBox(); const top = await p.evaluate(() => scrollY);
  return (await p.screenshot({ fullPage: true, clip: { x: 0, y: Math.max(0, box.y + top - 130), width: 390, height: 270 } })).toString('base64');
}
/** 화면 아래 알림(토스트)이 뜨는 상태는 알림 자리를 찍는다. */
async function toastShot(act) {
  const p = await open(); await p.goto(URL_HOME, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => scrollTo(0, 420));
  await act(p); await p.waitForSelector('#toast.show'); await wait(400); return (await p.screenshot({ clip: { x: 0, y: 574, width: 390, height: 270 } })).toString('base64');
}
const shots = await Promise.all([
  shot(json({ ok: false, code: 'QUOTA_EXCEEDED' }), (p) => p.waitForSelector('#stale'), '#stale'),
  shot(async (r) => { await wait(7000); await r.abort().catch(() => {}); }, (p) => p.waitForSelector('#stale'), '#stale'),
  shot((r) => r.fulfill({ status: 503, body: '' }), (p) => p.waitForSelector('#stale'), '#stale'),
  shot(json({ ok: true }), async (p) => { await p.fill('#paste', '교통사고 전문 변호사로 김 변호사를 추천합니다. 상담료를 확인하세요.'); await p.click('#check'); }, '#paste-out'),
  toastShot((p) => p.setInputFiles('#photo', { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('no date') })),
  toastShot((p) => p.evaluate(() => dispatchEvent(new Event('offline')))),
]);
const row = (width, height, items) => `<div style="display:grid;grid-template-columns:repeat(${items.length > 4 ? 3 : 4},${width}px);gap:20px;padding:0 10px;font:700 19px 'Malgun Gothic',sans-serif">${items.map(([t, img]) => `<figure style="margin:0"><figcaption style="padding:12px 0">${t}</figcaption><img width="${width}" height="${height}" src="data:image/png;base64,${img}"></figure>`).join('')}</div>`;
const sheetOf = async (file, width, height, items) => { const page = await b.newPage({ viewport: { width: items.length > 4 ? width * 3 + 60 : width * 4 + 80, height: (height + 52) * (items.length > 4 ? 2 : 1) + (items.length > 4 ? 30 : 10) } }); await page.setContent(row(width, height, items)); await page.screenshot({ path: `docs/${file}.png` }); };
const phone = async (path, prepare = async () => {}) => { const p = await open({ isMobile: true, hasTouch: true }); await p.goto(URL_HOME + path); await p.evaluate(() => document.fonts.ready); await prepare(p); return p; };
const mine = async (p) => { await p.click('#find'); await p.waitForTimeout(900); };
const album = async (p) => { await p.evaluate(() => document.querySelector('#album').scrollIntoView()); await p.waitForTimeout(200); };
/** 이번 주에 가장 많은 AI가 댄 이름을 골라 전화할 말을 찍는다. */
const call = async (p) => { await mine(p); const slug = await p.evaluate(async () => { const { CASES } = await import('./js/cases.js'); return CASES.find((c) => c.id === document.querySelector('#case').value).names.reduce((a, n) => (n.by > a.by ? n : a)).slug; }); await p.selectOption('#firm', slug); await p.evaluate(() => scrollTo(0, document.querySelector('#call').parentElement.getBoundingClientRect().top + scrollY - 24)); await p.waitForTimeout(200); };
const first = await phone(''); await first.screenshot({ path: 'docs/first.png' });
const views = await Promise.all([['첫 화면', ''], ['사진첩 벽 (고르기 전)', '', album], ['내 마지막 날', '', mine], ['전화할 말', '', call]].map(async ([t, path, prepare]) => [t, (await (await phone(path, prepare)).screenshot()).toString('base64')]));
await sheetOf('phone', 390, 844, views);
await sheetOf('states', 390, 270, ['하루 한도를 다 썼을 때', '확인이 늦어질 때', '확인에 실패했을 때', '받은 답에 기한이 없을 때', '사진에 날짜가 없을 때', '인터넷이 끊겼을 때'].map((t, i) => [t, shots[i]]));
await b.close();
