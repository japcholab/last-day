// 사건마다 공유 그림(1200x630)을 그린다. 실행: PLAYWRIGHT_FROM=<playwright가 설치된 폴더/> node scripts/og.mjs [그림 이름의 앞부분, 예: firm] (먼저 build와 serve)
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
import { AIS } from '../dist/js/ais.js'; import { SAMPLES } from '../dist/js/album.js'; import { CASES, COUNTED } from '../dist/js/cases.js'; import { MEASURED } from '../dist/js/measured.js'; import { periodOf } from '../dist/js/core.js'; import { only as onlyOf, six, spanLabel, weekLabel } from '../dist/js/view.js'; import { comma } from '../dist/js/core.js'; import { goodsSpan } from '../dist/js/goods.js'; import { fieldsOf, firmsOf, ogName, spread } from './firms.mjs';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
mkdirSync('assets/og', { recursive: true }); const b = await chromium.launch();
const AT_ONCE = 6; const jobs = []; // 그림을 모아 두었다가 창 여섯 개에서 나눠 그린다.
const only = process.argv[2]; const paint = (file, html) => { if (!only || file.startsWith(only)) jobs.push({ file, html }); };
const allWeeks = `${spanLabel} 측정`; // 여러 주를 더한 수에는 기간을 적는다. 일 쪽의 여섯 칸만 가장 최근 주 값이다.
const said = (c) => (c.said === 0 ? '한 곳도 말하지 않았어요' : c.said === c.total ? `${c.total}곳 모두 말했어요` : `${onlyOf(c.said, c.total, '곳')} 말했어요`);
/** 날짜 쪽이 쓰는 문장. 첫 화면에서 센 수와 같다. */
const { goods, law } = MEASURED; const askLine = `변호사를 추천한 AI 답 ${comma(law.total)}편 중<br><b>‘어디’는 ${comma(law.where)}편, ‘언제’는 ${law.when ? `${comma(law.when)}편이` : '한 편도'} ${law.when ? '물었어요' : '묻지 않았어요'}</b>`;
/** 택배 쪽이 쓰는 문장. */
const goodsLine = `물건을 추천한 AI 답 ${comma(goods.total)}편 중<br><b>${goods.said ? `반품 기한 7일을 말한 답은 ${comma(goods.said)}편이에요` : '반품 기한 7일을 말한 답은 없어요'}</b>`; const goodsWeeks = `${goodsSpan} 측정`;
/** 첫 쪽의 그림: 첫 화면의 첫 문장과, 일력에 건 그 사진. */
paint('index', `<div style="width:1200px;height:630px;background:#e9b52e;display:grid;grid-template-columns:1fr 410px;gap:52px;padding:64px 72px;align-items:center">
<div><p style="font-size:30px;font-weight:700">마지막 날</p><h1 style="font-size:82px;margin:22px 0 26px">밤 12시에 끝나는<br>법정 기한</h1><div style="font-size:31px;line-height:1.5">사고 난 날 찍은 사진을 누르면<br><b>권리가 끝나는 날까지</b> 일력이 뜯겨요</div><p style="font-size:20px;line-height:1.6;margin-top:26px">변호사를 추천한 AI 답 ${comma(law.total)}편 중<br>어디인지는 ${comma(law.where)}편, 언제인지는 ${law.when ? `${comma(law.when)}편만 물었어요` : '한 편도 묻지 않았어요'}<br>GenRank.com, ${allWeeks}</p></div>
<div><div class="bind"></div><div class="sheet ink" style="padding:22px 22px 20px">${SAMPLES[0].art.replace('viewBox="0 0 100 100"', 'viewBox="0 14 100 80" style="display:block;width:100%"')}<p class="sheet-week" style="font-size:44px;letter-spacing:-.045em;text-indent:0;margin-top:16px">찍은 날부터 3년</p></div><div id="stack" style="height:32px"></div></div></div>`);
for (const c of CASES) {
  const byGoods = Boolean(c.goods); const line = byGoods ? goodsLine : `AI ${c.total}곳에 변호사를 추천받았더니<br><b>기한은 ${said(c)}</b>`; const foot = byGoods ? goodsWeeks : weekLabel;
  const big = periodOf(c);
  paint(c.id, `<div style="width:1200px;height:630px;background:#e9b52e;display:grid;grid-template-columns:1fr 410px;gap:60px;padding:64px 72px;align-items:center">
<div><p style="font-size:30px;font-weight:700">마지막 날</p><h1 style="font-size:${c.name.length > 7 ? 72 : 82}px;margin:22px 0 26px">${c.name}</h1><div class="og6" style="font-size:31px;line-height:1.5">${line}</div>${byGoods ? '' : `<div style="transform:scale(2);transform-origin:left;margin-top:34px">${six(c.said, c.total)}</div>`}<p style="font-size:20px;margin-top:${byGoods ? 22 : 44}px">GenRank.com, ${foot}</p></div>
<div><div class="bind"></div><div class="sheet ${c.days || c.months < 12 ? 'red' : 'ink'}" style="padding:26px 24px"><p class="sheet-day" style="font-size:${big.length > 2 ? 118 : 170}px;font-family:'Abril Fatface','Noto Serif KR',serif;font-weight:900;white-space:nowrap;line-height:1.5">${big}</p><p class="sheet-week" style="font-size:30px;letter-spacing:0;text-indent:0">안에 움직이세요</p></div><div id="stack" style="height:32px"></div></div></div>`);
}
/** 질문, AI, 날짜 쪽의 그림: 왼쪽에 한 문장, 오른쪽에 큰 글자 한 장. */
const card = (file, small, big, line, word, foot, color = 'ink') => {
  paint(file, `<div style="width:1200px;height:630px;background:#e9b52e;display:grid;grid-template-columns:1fr 410px;gap:60px;padding:64px 72px;align-items:center">
<div><p style="font-size:30px;font-weight:700">마지막 날</p><h1 style="font-size:${small.length > 9 ? 62 : 76}px;margin:22px 0 26px">${small}</h1><div style="font-size:31px;line-height:1.5">${line}</div><p style="font-size:20px;margin-top:40px">GenRank.com, ${foot || allWeeks}</p></div>
<div><div class="bind"></div><div class="sheet ${color}" style="padding:26px 24px"><p class="sheet-day" style="font-size:${big.length > 2 ? 118 : 190}px;font-family:'Abril Fatface','Noto Serif KR',serif;font-weight:900;white-space:nowrap;line-height:1.35">${big}</p><p class="sheet-week" style="font-size:30px;letter-spacing:0;text-indent:0">${word}</p></div><div id="stack" style="height:32px"></div></div></div>`);
};
const { ais } = MEASURED;
for (const c of COUNTED) { const { all } = MEASURED.questions[c.slug]; card(`q-${c.slug}`, c.name, c.period, `AI 답 ${all.total}편 중<br><b>기한을 말한 답은 ${all.said}편</b>`, '안에 움직이세요', ''); }
for (const a of AIS) { const x = ais.find((y) => y.model === a.model); if (x) card(`ai-${a.id}`, `${a.model} 답에 기한이 있었을까요?`, String(x.law.said), `변호사를 추천한 답 ${x.law.total}편 중<br><b>2년 이상인 기한을 말한 답은 ${x.law.said}편</b>`, `${x.law.total}편 중`, ''); }
const shortest = (f) => (spread(f.matters).one ? '안에 움직이세요' : '가장 짧은 기한');
for (const f of fieldsOf(COUNTED)) card(`c-${f.id}`, `${f.name}의 마지막 날`, f.matters[0].period, `기한은 ${spread(f.matters).short}<br><b>AI 답 ${f.total}편 중 ${f.said}편이 말했어요</b>`, shortest(f), '');
card('firm', '추천받은 곳에 전화하기 전에', '언제', '이름은 들었어도<br><b>마지막 날은 일마다 달라요</b>', '까지인지 보세요', weekLabel); // 새 주에 처음 나와 아직 그림이 없는 이름
for (const f of firmsOf(COUNTED)) card(ogName(f), `${f.name}에 전화하기 전에`, f.matters[0].period, `질문 ${f.matters.length}개의 답에 나온 이름이에요<br><b>기한은 ${spread(f.matters).short}</b>`, shortest(f), weekLabel);
for (let d = 1; d <= 31; d += 1) card(`day-${d}`, `${d}일 밤 12시에 끝나는 기한`, String(d), askLine, '밤 12시까지', '');
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto('http://localhost:4173/', { waitUntil: 'load' });
  for (let job = jobs.shift(); job; job = jobs.shift()) { await p.evaluate((h) => { document.body.innerHTML = h; }, job.html); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); await p.screenshot({ path: `assets/og/${job.file}.png` }); }
}));
await b.close();
