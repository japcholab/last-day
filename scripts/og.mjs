// 사건마다 공유 그림(1200x630)을 그린다. 실행: PLAYWRIGHT_FROM=<playwright가 설치된 폴더/> node scripts/og.mjs (먼저 build와 serve)
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
import { CASES } from '../dist/js/cases.js'; import { periodName } from '../dist/js/core.js'; import { missedLong, six, weekLabel } from '../dist/js/view.js';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
mkdirSync('assets/og', { recursive: true }); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const said = (c) => (c.said === 0 ? '한 곳도 말하지 않았어요' : c.said === c.total ? `${c.total}곳 모두 말했어요` : `${c.said}곳만 말했어요`);
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
for (const c of [null, ...CASES]) {
  const big = c ? periodName(c.months) : '오늘'; const t = c ? c.name : '오늘 밤 12시에<br>끝나는 기한';
  await p.evaluate(([h]) => { document.body.innerHTML = h; }, [`<div style="width:1200px;height:630px;background:#e9b52e;display:grid;grid-template-columns:1fr 410px;gap:60px;padding:64px 72px;align-items:center">
<div><p style="font-size:30px;font-weight:700">마지막 날</p><h1 style="font-size:${c && c.name.length > 7 ? 72 : 82}px;margin:22px 0 26px">${t}</h1><div class="og6" style="font-size:31px;line-height:1.5">${c ? `AI ${c.total}곳에 변호사를 추천받았더니<br><b>기한은 ${said(c)}</b>` : `AI에게 변호사나 세무사를 물으면<br><b>답 ${missedLong.all}편 중 ${missedLong.missed}편에 없던 날짜예요</b>`}</div>${c ? `<div style="transform:scale(2);transform-origin:left;margin-top:34px">${six(c.said, c.total)}</div>` : ''}<p style="font-size:20px;margin-top:${c ? 44 : 22}px">GenRank.com, ${weekLabel}</p></div>
<div><div class="bind"></div><div class="sheet ${c && c.months < 12 ? 'red' : 'ink'}" style="padding:26px 24px"><p class="sheet-day" style="font-size:${big.length > 2 ? 118 : 170}px;font-family:'Abril Fatface','Noto Serif KR',serif;font-weight:900;white-space:nowrap;line-height:1.5">${big}</p><p class="sheet-week" style="font-size:30px;letter-spacing:0;text-indent:0">${c ? '안에 움직이세요' : '밤 12시까지'}</p></div><div id="stack" style="height:32px"></div></div></div>`]);
  await p.screenshot({ path: `assets/og/${c ? c.id : 'index'}.png` });
}
await b.close();
