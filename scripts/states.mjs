// README에 넣을 화면 캡처 세 장: 첫 화면(first), 휴대폰 화면 여섯(phone), 오류·빈 결과 여섯(states). 오류는 실제 화면에 정해 둔 응답을 넣어 찍는다. 실행 방법은 og.mjs와 같다.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { samplePhoto } from './sample-photo.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const URL_HOME = 'http://localhost:4173/'; mkdirSync('docs', { recursive: true }); const b = await chromium.launch();
const json = (o) => (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
const wait = (ms) => new Promise((d) => setTimeout(d, ms));
const WEEKDAY_NOON = new Date('2026-12-28T12:00:00+09:00'); // 언제 찍어도 같은 장이 나오게 평일 낮으로 정해 둔다.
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
const GAP = 20; const CAPTION = 52; const TORN_MS = 1300; // 여러 장이 다 뜯길 때까지
/** 화면 여러 장을 이름과 함께 한 장의 그림으로 잇는다. */
const sheetOf = async (file, width, height, columns, items) => {
  const page = await b.newPage({ viewport: { width: (width + GAP) * columns, height: (height + CAPTION) * Math.ceil(items.length / columns) + 10 } });
  await page.setContent(`<div style="display:grid;grid-template-columns:repeat(${columns},${width}px);gap:0 ${GAP}px;padding:0 2px;font:700 19px 'Malgun Gothic',sans-serif">${items.map(([t, img]) => `<figure style="margin:0"><figcaption style="padding:12px 0">${t}</figcaption><img width="${width}" height="${height}" src="data:image/png;base64,${img}"></figure>`).join('')}</div>`); await page.screenshot({ path: `docs/${file}.png` });
};
const phone = async (path = '') => { const p = await open({ isMobile: true, hasTouch: true }); await p.goto(URL_HOME + path); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '#toast{display:none!important}' }); return p; };
const scrolled = async (p, selector, above) => { await p.evaluate(([s, gap]) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - gap), [selector, above]); await p.waitForTimeout(200); return p.screenshot(); };
/** 가장 많은 질문에 이름이 나온 로펌에서 못 받은 월급을 누르고 날짜를 고른 쪽. */
const FIRM = await (await phone()).evaluate(() => [...document.querySelectorAll('#firms li')].map((li) => [li.querySelector('a').getAttribute('href'), Number(li.querySelector('.tallied').textContent.match(/\d+/)[0])]).sort((x, y) => y[1] - x[1])[0][0]);
const counted = async () => { const p = await phone(FIRM); await p.click('#matters a[href*="/wage/"]'); await p.waitForSelector('#date'); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: '#toast{display:none!important}' }); await p.fill('#date', '2024-01-10'); await p.waitForTimeout(900); return p; };
/** 일마다 여는 쪽에서 날짜를 고른 화면. */
const dated = async (path, day) => { const p = await phone(path); await p.fill('#date', day); await p.waitForTimeout(900); return p; };
const views = await Promise.all([
  ['첫 화면', async () => { const p = await phone(); await p.screenshot({ path: 'docs/first.png' }); return p.screenshot(); }],
  ['사진을 누른 뒤', async () => { const p = await phone(); await p.click('[data-shot=traffic]'); await p.waitForTimeout(TORN_MS); return p.screenshot(); }],
  ['마지막 날이 찍힌 내 사진', async () => { const p = await phone(); await p.setInputFiles('#photo', await samplePhoto(b)); await p.waitForSelector('#card'); await p.waitForTimeout(TORN_MS); await p.selectOption('#photo-case', 'traffic'); await p.waitForTimeout(TORN_MS); return scrolled(p, '#card', 250); }],
  ['사진첩 벽 (고르기 전)', async () => scrolled(await phone(), '#album h2', 0)],
  ['내 마지막 날', async () => scrolled(await dated('wage/', '2024-01-10'), '.wall', 0)],
  ['로펌에 전화할 말', async () => scrolled(await counted(), 'section:has(#call) h2', 26)],
].map(async ([name, take]) => [name, (await take()).toString('base64')]));
await sheetOf('phone', 390, 844, 3, views);
await sheetOf('states', 390, 270, 3, ['하루 한도를 다 썼을 때', '확인이 늦어질 때', '확인에 실패했을 때', '받은 답에 기한이 없을 때', '사진에 날짜가 없을 때', '인터넷이 끊겼을 때'].map((t, i) => [t, shots[i]]));
await b.close();
