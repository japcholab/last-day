// 사진 300장을 고르고 벽에 걸릴 때까지 얼마나 걸리는지 재서 docs/album.md에 적는다. 휴대폰 사진 크기(1,200만 화소)로 만들어 잰다. 실행 방법은 og.mjs와 같다.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const COUNT = 300; const WIDTH = 4000; const HEIGHT = 3000; const SLOW = 4; // 휴대폰을 흉내 내 CPU를 네 배 느리게 한 값도 잰다.
/** 브라우저 안에서 실행한다. 사진 한 장을 그려 두고, 찍은 날(EXIF)만 다르게 붙여 여러 장을 만든다. */
async function measure({ count, width, height }) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }); const pen = canvas.getContext('2d'); const noise = pen.createImageData(width, height);
  for (let i = 0; i < noise.data.length; i += 1) noise.data[i] = i % 4 === 3 ? 255 : 90 + ((i * 2654435761) >>> 26) + (i % 977) / 12; // 실제 사진처럼 압축이 덜 되는 무늬
  pen.putImageData(noise, 0, 0); const body = (await new Promise((done) => { canvas.toBlob(done, 'image/jpeg', 0.8); })).slice(2);
  const exif = (day) => { // SOI + APP1(Exif): 0번 묶음은 1번 묶음의 자리만, 1번 묶음은 찍은 날만 갖는다.
    const text = `${day.replaceAll('-', ':')} 09:00:00\0`; const v = new DataView(new ArrayBuffer(2 + 4 + 6 + 8 + 18 + 18 + text.length)); const base = 12; let at = 0;
    const u16 = (n) => { v.setUint16(at, n); at += 2; }; const u32 = (n) => { v.setUint32(at, n); at += 4; };
    u16(0xffd8); u16(0xffe1); u16(v.byteLength - 4); u32(0x45786966); u16(0); u16(0x4d4d); u16(42); u32(8);
    u16(1); u16(0x8769); u16(4); u32(1); u32(26); u32(0); u16(1); u16(0x9003); u16(2); u32(text.length); u32(44); u32(0);
    [...text].forEach((c, i) => v.setUint8(base + 44 + i, c.charCodeAt(0))); return v.buffer;
  };
  const files = new DataTransfer(); const start = Date.UTC(2023, 10, 1); const DAY = 86_400_000;
  for (let i = 0; i < count; i += 1) files.items.add(new File([exif(new Date(start + i * 3 * DAY).toISOString().slice(0, 10)), body], `IMG_${i}.jpg`, { type: 'image/jpeg' }));
  const input = document.querySelector('#photo'); const note = document.querySelector('#album-lead'); const { size } = files.files[0]; const from = performance.now(); input.files = files.files; input.dispatchEvent(new Event('change'));
  while (!note.textContent.startsWith('날짜가 있는 사진')) await new Promise((next) => { requestAnimationFrame(next); });
  const read = performance.now() - from; const seen = [...document.querySelectorAll('#album-wall img')].slice(0, 9); await Promise.all(seen.map((img) => img.decode()));
  return { read, shown: performance.now() - from, size, text: note.textContent };
}
const b = await chromium.launch(); const rows = [];
for (const [name, rate] of [['노트북 크롬', 1], [`CPU ${SLOW}배 느리게`, SLOW]]) {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); await p.goto('http://localhost:4173/', { waitUntil: 'load' });
  if (rate > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate });
  rows.push({ name, ...(await p.evaluate(measure, { count: COUNT, width: WIDTH, height: HEIGHT })) }); await p.close();
}
await b.close(); const sec = (ms) => `${(ms / 1000).toFixed(1)}초`; const mb = (rows[0].size / 1024 / 1024).toFixed(1);
mkdirSync('docs', { recursive: true });
writeFileSync('docs/album.md', `# 사진첩을 읽는 데 걸리는 시간

\`scripts/album-check.mjs\`가 ${WIDTH.toLocaleString('ko-KR')}×${HEIGHT.toLocaleString('ko-KR')} 사진(${mb}MB) ${COUNT}장을 만들어 한꺼번에 고르고 잰 값입니다. 사진마다 찍은 날(EXIF)을 다르게 넣었습니다. 사진은 앞 256KB만 읽습니다(\`src/photo.js\`). 브라우저 안에서 만든 파일이라 휴대폰 저장 장치에서 읽어 오는 시간은 들어 있지 않습니다.

| 잰 곳 | ${COUNT}장의 날짜를 읽고 벽에 걸 때까지 | 첫 아홉 장의 그림이 보일 때까지 |
|---|---|---|
${rows.map((r) => `| ${r.name} | ${sec(r.read)} | ${sec(r.shown)} |`).join('\n')}
`);
console.log(`사진 한 장 ${mb}MB`, rows.map((r) => `${r.name}: ${sec(r.read)} / ${sec(r.shown)} (${r.text})`).join('\n'));
