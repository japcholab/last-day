import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { DATA, panelOf, savedWeeks, tally } from './count.mjs';
import { HAND, LONG_SLUGS, SLUGS, TAX_SLUG } from '../src/hand-count.js';
const OUT = resolve(process.env.OUT_DIR || 'dist'); const JS = `${OUT}/js`; const SITE = process.env.SITE_URL || 'http://localhost:4173';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(JS, { recursive: true });
for (const n of ['dates', 'holidays']) writeFileSync(`${JS}/${n}.js`, stripTypeScriptTypes(readFileSync(`src/${n}.ts`, 'utf8')).replace(/from '\.\/dates'/g, "from './dates.js'"));
for (const n of ['cases', 'core', 'deadline-talk', 'hand-count', 'view', 'app']) cpSync(`src/${n}.js`, `${JS}/${n}.js`);
const WEEKS_SHOWN = 4;
/** 화면에 쓸 답: 받아 둔 주가 있으면 그 값, 없으면 원문을 읽어 정한 기준값. */
function measuredData() {
  const weeks = savedWeeks().slice(0, WEEKS_SHOWN);
  if (!weeks.length) return { source: 'hand', week: HAND.week, questions: Object.fromEntries(SLUGS.map((s) => [s, { said: HAND.counts[s], total: 6 }])) };
  const [now] = weeks; const panel = panelOf(now); const long = weeks.flatMap((w) => LONG_SLUGS.map((s) => tally(w.questions[s], panel)));
  // 변호사 질문만 모아 어느 AI가 긴 기한을 말했는지 본다.
  const law = weeks.flatMap((w) => LONG_SLUGS.filter((s) => s !== TAX_SLUG).flatMap((s) => w.questions[s].answers)).filter((a) => a.status === 'ok' && panel.includes(a.model));
  const [top] = panel.map((model) => ({ model, said: law.filter((a) => a.said && a.model === model).length })).sort((a, b) => b.said - a.said);
  return { source: 'api', week: now.week, law: { said: law.filter((a) => a.said).length, total: law.length, top }, longWeeks: { weeks: weeks.length, said: long.reduce((a, t) => a + t.said, 0), total: long.reduce((a, t) => a + t.total, 0) },
    questions: Object.fromEntries(SLUGS.map((s) => [s, { ...tally(now.questions[s]), answers: now.questions[s].answers, weeks: weeks.map((w) => ({ week: w.week, ...tally(w.questions[s], panel) })) }])) };
}
const measured = measuredData(); writeFileSync(`${JS}/measured.js`, `export const MEASURED = ${JSON.stringify(measured)};\n`);
if (existsSync(join(DATA, 'status.json'))) { mkdirSync(`${OUT}/data`, { recursive: true }); cpSync(join(DATA, 'status.json'), `${OUT}/data/status.json`); }
cpSync('src/style.css', `${OUT}/style.css`);
try { cpSync('assets/og', `${OUT}/og`, { recursive: true }); } catch { console.warn('공유 그림이 없어요. scripts/og.mjs를 먼저 실행하세요.'); }
const load = (n) => import(pathToFileURL(`${JS}/${n}.js`).href);
const { CASES } = await load('cases'); const { solve, longDate, periodName } = await load('core'); const { todayKey } = await load('dates');
const v = await load('view'); const today = todayKey();
const FONTS = 'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=IBM+Plex+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@600;900&display=swap';
function page(item, isHome) {
  const root = isHome ? './' : '../'; const r = solve(item, item.example, today);
  const title = isHome ? '마지막 날: 오늘 밤 12시에 끝나는 기한' : `${item.name}, 마지막 날은 언제일까요? | 마지막 날`;
  const desc = isHome ? '못 받은 월급, 권리금, 해고, 상속. 법에 정해진 마지막 날을 하루 한 장씩 보여 드려요. AI가 변호사를 추천하면서 빠뜨린 날짜예요.' : `${item.right}은 ${periodName(item.months)} 안이에요(${item.law}). 날짜를 고르면 며칠 남았는지 보여 드려요. AI 답 ${item.total}편 중 기한을 정확히 말한 답은 ${item.said}편이었어요.`;
  const url = `${SITE}/${isHome ? '' : `${item.id}/`}`;
  return `<!doctype html><html lang="ko" data-root="${root}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${url}"><meta name="theme-color" content="#e9b52e">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og/${isHome ? 'index' : item.id}.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="${root}style.css"></head>
<body data-case="${item.id}" data-mode="${isHome ? 'day' : 'mine'}"><header><a href="${root}">마지막 날</a><a href="#mine" id="mine-count"></a></header>
<main class="top"><div><h1>${isHome ? '오늘 밤 12시에<br>끝나는 기한이 있어요' : `${item.name},<br>언제까지일까요?`}</h1>
<p class="one">${isHome ? `AI에게 변호사나 세무사를 물으면 ‘3년 안에’처럼 먼 기한은 자주 빠져요. 답 ${v.missedLong.all}편 중 <b>${v.missedLong.missed}편</b>에 없던 날짜를 하루 한 장씩 알려 드려요.` : '변호사를 추천받았다면 언제까지인지도 확인하세요.'}</p>
<section id="mine" hidden aria-label="내 일"><ul id="mine-list"></ul></section></div>
<div class="right"><div class="wall"><span class="nail"></span><div class="bind"></div><div id="pad" aria-live="polite">${isHome ? v.daySheet(today, today) : v.sheet(item, r)}</div><div id="stack" style="height:${isHome ? 30 : v.thickness(r.left)}px"></div></div>
<p class="except" id="except"${isHome ? '' : ' hidden'}>그사이 소송을 냈거나 상대가 갚겠다고 했다면 더 늦게 끝날 수 있어요.</p>
<div class="flips"><div id="flip"${isHome ? '' : ' hidden'}><button type="button" class="line" id="tear">한 장 뜯어 다음 날 보기</button></div><button type="button" class="line" id="to-today" hidden>오늘로 돌아가기</button></div>
<p class="legend" id="legend"${isHome ? '' : ' hidden'}>${v.six(2)}<span>칸 하나가 AI 답 한 편이에요. 까만 칸은 기한이 며칠, 몇 년인지까지 말한 답이에요. 누르면 GenRank.com에서 답을 읽을 수 있어요. ${v.weekLabel}</span></p><p class="stale" id="stale" hidden></p></div>
<div><section id="result"${isHome ? ' hidden' : ''}><p class="left" id="left">${v.leftText(r)}</p><p class="unit" id="unit">${v.tornText(item, item.example, r)}</p><p class="advice" id="advice">${v.adviceText(r)}</p>
<div class="acts"><button class="btn" id="cal">알림까지 달력에 넣기</button><button class="btn ghost" id="keep">내 일에 걸어 두기</button></div><div id="monthly">${v.monthly(item, item.example, today)}</div><p class="gap" id="gap">${v.gapLine(item)}</p></section>
<section class="finder"><h2>내 일은 언제 끝날까요?</h2><div class="say"><span class="pick"><span id="date-text">${longDate(item.example)}</span><input type="date" id="date" min="2015-01-01" value="${item.example}" aria-label="일이 일어난 날"></span>에<br><span class="pick"><span id="case-text">${item.phrase}</span><select id="case" aria-label="무슨 일이 있었나요">${CASES.map((c) => `<option value="${c.id}"${c.id === item.id ? ' selected' : ''}>${c.phrase}</option>`).join('')}</select></span></div>
<p class="start" id="start">예시 날짜예요. ${item.start}</p><button class="btn" id="find" type="button">내 마지막 날로 넘기기</button></section></div></main>
<div class="paper">
<section class="block"><h2>AI는 언제까지인지 말했을까요?</h2><div id="answer">${v.answerBlock(item)}</div></section>
<section class="block"><h2>법에는 이렇게 적혀 있어요</h2><div id="law">${v.lawBlock(item)}</div></section>
<section class="block"><h2>마지막 날 전에 할 일</h2><ol class="steps" id="steps">${v.stepsBlock(item)}</ol><a class="tel" id="tel" href="tel:${item.tel[0]}"><b>${item.tel[0]}</b> ${item.tel[1]}에 전화하기</a><button class="line no-print" id="paper" type="button">상담에 가져갈 종이로 인쇄하기</button></section>
<section class="block no-print"><h2>AI에게 받은 답을 봐 드려요</h2><p class="lead">답을 붙여 넣으면 마지막 날이 빠졌는지 찾아요. 글은 이 기기 밖으로 나가지 않아요.</p><textarea id="paste" aria-label="AI에게 받은 답" placeholder="AI에게 받은 답 전체"></textarea><button class="btn" id="check" type="button" style="width:100%">마지막 날이 있는지 찾기</button><div id="paste-out" aria-live="polite"></div></section>
<section class="block">${v.countedBlock()}</section>
<section class="block no-print"><h2>다른 일의 마지막 날</h2><ul class="others">${v.others(item.id, root)}</ul></section>
</div>
<footer><p>법률 자문이 아니에요. 사정에 따라 날짜가 달라질 수 있으니 움직이기 전에 132 대한법률구조공단에 확인하세요.</p><p>날짜는 민법의 기간 계산법으로 셌어요. 첫날은 빼고, 쉬는 날에 끝나면 그 전 평일을 알려 드려요.</p><p>AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, ${v.weekLabel}</p></footer>
<div id="toast" role="status"></div><noscript><p style="padding:24px">날짜를 바꾸려면 자바스크립트가 필요해요. 위 날짜는 예시예요.</p></noscript>
<script type="module" src="${root}js/app.js"></script></body></html>`;
}
writeFileSync(`${OUT}/index.html`, page(CASES[0], true));
for (const c of CASES) { mkdirSync(`${OUT}/${c.id}`, { recursive: true }); writeFileSync(`${OUT}/${c.id}/index.html`, page(c, false)); }
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...CASES.map((c) => `${c.id}/`)].map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('')}</urlset>`);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`쪽 ${CASES.length + 1}개, 답은 ${measured.source === 'api' ? 'API로 받은' : '기준값을 쓴'} ${measured.week} 주`);
