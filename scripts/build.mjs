import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { DATA, panelOf, savedWeeks, tally } from './count.mjs'; import { KINDS, savedGoods } from './goods.mjs';
import { ACCIDENT_SLUGS, LAWYER_SLUGS, LONG_SLUGS, SHORT_SLUGS, SLUGS } from '../src/questions.js';
import { aiPage, answerLd, appLd, fieldPage, firmPage, head, footer, llmsText, missingPage, pair, questionPage, REVISED, TAGLINE } from './pages.mjs'; import { OWNER } from './notify.mjs'; import { fieldsOf, firmsOf, ogName } from './firms.mjs';
const OUT = resolve(process.env.OUT_DIR || 'dist'); const JS = `${OUT}/js`; const SITE = process.env.SITE_URL || 'http://localhost:4173';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(JS, { recursive: true });
for (const n of ['dates', 'holidays']) writeFileSync(`${JS}/${n}.js`, stripTypeScriptTypes(readFileSync(`src/${n}.ts`, 'utf8')).replace(/from '\.\/dates'/g, "from './dates.js'"));
for (const n of ['ais', 'album', 'app', 'ask-back', 'calendar', 'cases', 'core', 'deadline-talk', 'fit', 'goods', 'links', 'pasted', 'questions', 'photo', 'return-talk', 'source-status', 'states', 'tear', 'view']) cpSync(`src/${n}.js`, `${JS}/${n}.js`);
const WEEKS_SHOWN = 12;
const DAYS_AHEAD = 60; const FIRST_DAY = '2026-12-22'; // 날짜마다 여는 쪽: 처음 공개한 날부터 오늘 뒤 60일까지. 보낸 주소가 나중에도 열리게 지난 날도 남긴다.
/** 화면의 수는 모두 여기에서 만든다: GenRank.com API로 받은 답을 센 data/weeks를 읽어 더한다. */
function measuredData() {
  const weeks = savedWeeks().slice(0, WEEKS_SHOWN);
  if (!weeks.length) throw new Error('data/weeks에 센 답이 없어요. npm run connect로 GenRank.com 답을 먼저 받으세요.');
  const [now] = weeks; const panel = panelOf(now);
  const total = (list) => list.reduce((a, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + t[k]])), { said: 0, total: 0, named: 0, where: 0, when: 0, genrank: 0, here: 0 });
  const sum = (slugs, list = panel, from = weeks) => total(from.flatMap((w) => slugs.map((s) => tally(w.questions[s], list))));
  const byWeek = (list) => [...weeks].reverse().map((w) => { const { where, when, genrank, total: all } = sum(LAWYER_SLUGS, list, [w]); return { week: w.week, where, when, genrank, total: all }; }); // 오래된 주부터
  const readable = (model) => LAWYER_SLUGS.find((s) => now.questions[s].answers.some((a) => a.model === model && a.said)) || LAWYER_SLUGS[0]; // 이 AI가 기한을 말한 답을 읽을 수 있는 질문
  const ais = panel.map((model) => ({ model, readSlug: readable(model), weeks: byWeek([model]), short: sum(SHORT_SLUGS, [model]), long: sum(LONG_SLUGS, [model]), law: sum(LAWYER_SLUGS, [model]), questions: Object.fromEntries(SLUGS.map((s) => [s, sum([s], [model])])) }));
  /** 되물은 말을 그대로 보여 줄 한 문장. 가장 최근 주에서, 짧은 것을 고른다. */
  const example = (key, slugs, fits = () => true) => weeks.flatMap((w) => slugs.flatMap((slug) => w.questions[slug].answers.filter((a) => a[key] && fits(a[key])).map((a) => ({ quote: a[key], model: a.model, slug, week: w.week })))).sort((a, b) => b.week.localeCompare(a.week) || a.quote.length - b.quote.length)[0];
  const heard = { where: example('whereQuote', LAWYER_SLUGS, (q) => q.endsWith('?')), when: example('whenQuote', ACCIDENT_SLUGS) };
  const [top] = [...ais].sort((a, b) => b.law.said - a.law.said);
  const latest = sum(SLUGS, panel, [now]); const here = { count: latest.here, total: latest.total, opened: FIRST_DAY }; // 이번 주 답 가운데 이 일력을 출처로 적은 답
  const asking = LAWYER_SLUGS.flatMap((slug) => now.questions[slug].answers.filter((a) => panel.includes(a.model) && a.when).map((a) => ({ slug, model: a.model }))); // 이번 주에 언제 있었던 일인지 물은 답
  const citedPages = { brand: 0, question: 0, category: 0 }; // 이번 주 변호사 질문의 답이 GenRank.com의 어떤 쪽을 적었는지
  for (const { pages } of LAWYER_SLUGS.flatMap((s) => now.questions[s].answers.filter((a) => panel.includes(a.model) && a.pages))) for (const kind of Object.keys(citedPages)) citedPages[kind] += pages[kind];
  const citedSlug = LAWYER_SLUGS.find((s) => now.questions[s].answers.some((a) => panel.includes(a.model) && a.genrank)) || null; // 출처에 GenRank.com이 있는 답을 읽을 수 있는 질문
  return { week: now.week, span: { from: weeks.at(-1).week, to: now.week, weeks: weeks.length }, law: { ...sum(LAWYER_SLUGS), weeks: byWeek(panel), top: { model: top.model, said: top.law.said } }, accident: sum(ACCIDENT_SLUGS), heard, here, asking, citedSlug, citedPages, shortWeeks: sum(SHORT_SLUGS), longWeeks: { weeks: weeks.length, ...sum(LONG_SLUGS) }, ais,
    questions: Object.fromEntries(SLUGS.map((s) => [s, { ...tally(now.questions[s]), firms: now.questions[s].firms, names: now.questions[s].names || [], category: now.questions[s].category, asked: now.questions[s].text, all: sum([s]), answers: now.questions[s].answers, weeks: weeks.map((w) => ({ week: w.week, ...tally(w.questions[s], panel) })) }])) };
}
/** 물건을 추천한 답: 반품을 꺼낸 답(talk)과 7일을 말한 답(said)을 센 data/goods의 모든 주를 더한다. */
function goodsData() {
  const weeks = savedGoods(); if (!weeks.length) throw new Error('data/goods에 센 답이 없어요. node --env-file-if-exists=.env scripts/fetch-goods.mjs로 GenRank.com 답을 먼저 받으세요.');
  const cells = weeks.flatMap((w) => w.kinds.flatMap((k) => Object.entries(k.answers).map(([model, a]) => ({ key: k.key, model, ...a }))));
  const sum = (list) => list.reduce((all, a) => Object.fromEntries(Object.keys(all).map((k) => [k, all[k] + a[k]])), { total: 0, talk: 0, said: 0, named: 0 });
  const [heard] = weeks.flatMap((w) => w.quotes.map((q) => ({ ...q, week: w.week }))); // 7일을 말한 답 가운데 가장 최근 것
  return { from: weeks.at(-1).week, to: weeks[0].week, weeks: weeks.length, questions: Math.max(...weeks.map((w) => w.kinds.reduce((n, k) => n + k.questions, 0))), ...sum(cells), heard,
    kinds: KINDS.map(({ key, name }) => ({ key, name, ...sum(cells.filter((c) => c.key === key)) })).filter((k) => k.total), ais: [...new Set(cells.map((c) => c.model))].map((model) => ({ model, ...sum(cells.filter((c) => c.model === model)) })) };
}
const measured = { ...measuredData(), goods: goodsData() }; writeFileSync(`${JS}/measured.js`, `export const MEASURED = ${JSON.stringify(measured)};\n`);
if (existsSync(join(DATA, 'status.json'))) { mkdirSync(`${OUT}/data`, { recursive: true }); cpSync(join(DATA, 'status.json'), `${OUT}/data/status.json`); }
cpSync('src/style.css', `${OUT}/style.css`);
try { cpSync('assets/og', `${OUT}/og`, { recursive: true }); } catch { console.warn('공유 그림이 없어요. scripts/og.mjs를 먼저 실행하세요.'); }
const load = (n) => import(pathToFileURL(`${JS}/${n}.js`).href);
const { CASES, COUNTED } = await load('cases'); const { exampleOf, solve, longDate, periodOf, isOffDay } = await load('core'); const { addDays, dayKey, daysInMonth, parts, shiftMonth, todayKey } = await load('dates');
const { AIS } = await load('ais'); const { albumWall, PARCEL_SAMPLES, SAMPLES, sortAlbum, THREE_YEARS } = await load('album'); const { noScript } = await load('states');
const v = await load('view'); const today = todayKey(); const firms = firmsOf(COUNTED); const fields = fieldsOf(COUNTED);
/** 그날 끝나려면 언제 찍은 사진이어야 하는지. */
const takenOn = (last, item) => { if (item.days) return addDays(last, -item.days); const [y, m, d] = parts(last); const t = shiftMonth(y, m, -item.months); return dayKey(t.year, t.month, Math.min(d, daysInMonth(t.year, t.month))); };
/** 사진을 고르기 전의 예시. 첫 화면은 3년으로 센 여섯 장, 일마다 여는 쪽은 그 일의 기한으로 센 세 장(곧 끝나는 두 장과 지난 한 장)이다. */
const sampleWall = (item) => { const shown = item?.goods ? PARCEL_SAMPLES : item ? [...SAMPLES.slice(0, 2), SAMPLES.at(-1)] : SAMPLES; const as = item || THREE_YEARS; return albumWall(sortAlbum(shown.map((s) => ({ ...s, day: takenOn(addDays(today, s.ago), as) })), today, as), as); };
/** 첫 화면: AI가 여러 일에서 댄 로펌 이름. 왼쪽은 이 일력의 쪽, 오른쪽은 GenRank.com의 그 이름 쪽이다. */
const PHOTO_INPUT = '<input type="file" id="photo" accept="image/*" multiple>';
const firmList = () => (firms.length ? `<section class="block no-print" id="firms"><h2>추천받은 이름으로 찾기</h2><p class="lead">이번 주 AI가 질문 둘 이상에 이름을 댄 로펌 <b>${firms.length}곳</b>이에요. 저희가 추천하거나 확인한 곳은 아니에요. 이름을 누르면 일마다 마지막 날과 전화해서 할 말을 볼 수 있어요.</p><details class="more"><summary>이름 ${firms.length}곳 보기</summary><ul class="pairs">${firms.map((f) => pair({ href: `./firm/${f.slug}/`, name: v.escapeHtml(f.name), to: v.brandPage(f.slug), label: `${v.escapeHtml(f.name)}, GenRank.com에서 어떤 곳인지 보기`, value: `질문 ${f.matters.length}개` })).join('')}</ul></details><p class="src">순위가 아니라 가나다순이에요. 오른쪽을 누르면 GenRank.com에서 어떤 곳인지 볼 수 있어요. ${v.weekLabel}</p></section>\n` : '');
/** 일력 쪽. 첫 화면, 날짜마다(/d/2026-12-23/), 일마다(/wage/) 같은 틀을 쓴다. 일을 고르기 전에는 첫 문장처럼 변호사를 추천받은 일(못 받은 월급)로 적어 둔다. */
function page(item, { day = null } = {}) {
  const isHome = !item; const home = isHome && !day; item ??= CASES[0]; const at = day || today;
  const root = home ? './' : day ? '../../' : '../'; const base = exampleOf(item, today); const r = solve(item, base, today); const yearEnd = v.yearEndText(today, isHome ? undefined : item);
  const due = day && v.dueDay(day); // 쉬는 날 쪽은 기한이 넘어간 다음 평일을 제목에 적는다.
  const title = home ? '마지막 날: 밤 12시에 끝나는 법정 기한, 하루 한 장' : day ? (due === day ? `${longDate(day)} 밤 12시에 끝나는 법정 기한 | 마지막 날` : `${longDate(day)}은 쉬는 날, 기한은 ${v.monthDay(due)} 밤 12시에 끝나요 | 마지막 날`) : `${item.name}, 마지막 날은 언제일까요? | 마지막 날`;
  const desc = home ? 'AI가 변호사를 추천하면서 묻지 않은 ‘언제’를 내 사진첩에서 찾아, 못 받은 월급 3년, 전세 보증금 10년처럼 법에 정해진 마지막 날을 하루 한 장씩 보여 드려요.' : day ? v.dayDesc(day) : `${v.periodLine(item)} 날짜를 고르면 며칠 남았는지 보여 드려요. ${v.heardWithSource(item)}`;
  const url = `${SITE}/${home ? '' : day ? `d/${day}/` : `${item.id}/`}`; const og = `${SITE}/og/${home ? 'index' : day ? `day-${Number(due.slice(8))}` : item.id}.png`;
  const h1 = home ? v.homeTitle(today) : day ? `${v.monthDay(due)} 밤<br>12시에 끝나요` : `${item.name},<br>언제까지일까요?`;
  const sections = {
    album: `<section class="block no-print" id="album" data-part="album"><h2>언제였는지 모르면 사진첩이 알아요</h2><p class="lead" id="album-lead">${isHome || !item.goods ? '사고 현장, 급여 명세서, 진단서' : '택배 상자, 풀어 본 물건, 붙어 온 송장'}. 그날 찍은 사진에는 날짜가 남아 있어요. ${isHome ? '못 받은 월급, 교통사고, 보험금처럼 3년인 기한이면 사진마다' : `사진마다 ${item.name} 기한이`} 며칠 남았는지 걸어 드려요.</p><ul class="wall-of" id="album-wall">${sampleWall(isHome ? null : item)}</ul><p class="src" id="album-note">사진을 고르면 이렇게 걸려요. 아래 숫자는 찍은 날부터 ${isHome ? '3년' : periodOf(item)}을 셌을 때 남은 날수와 마지막 날이에요.${isHome ? ` ${v.notUsualText}` : ''}</p><label class="btn photo" for="photo">내 사진 여러 장 고르기</label><p class="start">사진에 적힌 날짜만 읽어요. 사진은 이 기기 밖으로 나가지 않아요.</p></section>`,
    told: `<section class="block" data-part="told">${v.countedBlock(root)}</section>`,
    until: `<section class="block" id="until" data-part="until">${v.untilAsked()}${v.readingBlock({ root })}</section>`,
    answer: `<section class="block" data-part="answer"><h2>AI는 <span data-matter>${item.name}</span>의 기한을 말했을까요?</h2>${isHome ? `<p class="src" id="sample">${v.pickedFirst(item)}</p>` : ''}<div id="answer">${v.answerBlock(item)}</div></section>`,
    call: `<section class="block" data-part="call"><h2 id="call-title">${v.callTitle(item)}</h2><div id="call">${v.callBlock(item, base, r, undefined, v.missingText(!isHome, false))}</div></section>`,
    steps: `<section class="block" data-part="steps"><h2><span data-matter>${item.name}</span>, 마지막 날 전에 할 일</h2><ol class="steps" id="steps">${v.stepsBlock(item)}</ol><a class="tel" id="tel" href="tel:${item.tel[0]}"><b>${item.tel[0]}</b> ${item.tel[1]}에 전화하기</a><button class="line no-print" id="paper" type="button">상담에 가져갈 종이로 인쇄하기</button></section>`,
    law: `<section class="block" data-part="law"><h2>법에는 이렇게 적혀 있어요</h2><div id="law">${v.lawBlock(item)}</div></section>`,
    paste: `<section class="block no-print" id="paste-here" data-part="paste"><h2>AI에게 받은 답을 봐 드려요</h2><p class="lead">변호사나 물건을 추천받은 답을 통째로 붙여 넣으세요. 무슨 일인지, 마지막 날이 빠졌는지, 이어서 무엇을 할지 찾아 드려요. 글은 이 기기 밖으로 나가지 않아요.</p><textarea id="paste" aria-label="AI에게 받은 답" placeholder="AI에게 받은 답 전체"></textarea><button class="btn" id="check" type="button" style="width:100%">마지막 날이 있는지 찾기</button><div id="paste-out" aria-live="polite"><p class="src">답에 기한이 있으면 그 문장을, 없으면 끼워 둘 한 줄을 여기에 적어 드려요.</p></div></section>`,
  };
  const ld = home ? appLd({ url, desc }) : day ? answerLd(`${longDate(day)}에 끝나는 법정 기한은 무엇인가요?`, v.dayLine(day)) : answerLd(`${item.name}, 언제까지 ${item.goods ? '할' : '청구할'} 수 있나요?`, `${v.periodLine(item)} ${item.trap}`);
  return `${head({ title, desc, url, og, root, ld })}
<body data-case="${item.id}" data-mode="${isHome ? 'day' : 'mine'}"${day ? ` data-day="${day}"` : ''}><header><a href="${root}">마지막 날</a>${TAGLINE}<a href="#mine" id="mine-count" hidden>내 일 보기</a></header>
<main class="top"><div><h1>${h1}</h1>
<p class="one">${isHome ? v.claim : item.goods ? 'AI가 추천한 물건을 샀다면 언제까지 돌려보낼 수 있는지도 확인하세요.' : '변호사를 추천받았다면 언제까지인지도 확인하세요.'}</p>
</div>
<div class="right"><div class="wall"><span class="nail" aria-hidden="true"></span><div class="bind" aria-hidden="true"></div><div id="pad" aria-live="polite">${isHome ? v.daySheet(at, today, root) : v.periodSheet(item)}</div><div id="stack" aria-hidden="true" style="height:30px"></div></div>
${isHome ? `<label class="btn photo" id="album-open">${PHOTO_INPUT}내 사진첩에서 끝나는 날 찾기</label>
<div class="flips"><div id="flip"><button type="button" class="line" id="tear">한 장 뜯어 다음 날로</button></div><button type="button" class="line" id="send">이 장 보내기</button><button type="button" class="line" id="to-today" hidden>오늘로 돌아가기</button></div>
<p class="ask-links" id="shortcuts"><a href="#paste-here">AI 답 붙여 넣기</a>${home && firms.length ? '<a href="#firms">추천받은 이름으로 찾기</a>' : ''}</p>
<p class="except" id="except">${v.mayStopText}</p>
<p class="legend" id="legend">AI가 기한을 자주 빠뜨린 일부터 적었어요. 왼쪽을 누르면 내 날짜로 세고, 오른쪽을 누르면 GenRank.com에서 그 답을 읽을 수 있어요. 며칠, 몇 년인지까지 말한 답만 셌어요. ${v.basis} ${v.measuredLine}</p>` : ''}</div>
<div><section class="finder"><h2>내 일은 언제 끝날까요?</h2>${yearEnd && `<p class="start" id="year">${yearEnd}</p>`}<div class="say"><span class="pick"><span id="date-text">${longDate(base)}</span><input type="date" id="date" min="2015-01-01" value="${base}" aria-label="일이 일어난 날"></span>에<br><span class="pick"><span id="case-text">${item.phrase}</span><select id="case" aria-label="무슨 일이 있었나요">${CASES.map((c) => `<option value="${c.id}"${c.id === item.id ? ' selected' : ''}>${c.phrase}</option>`).join('')}</select></span></div>
<p class="start" id="start">${v.startText(item)}</p><button class="btn" id="find" type="button">내 마지막 날로 넘기기</button>
<label class="btn ghost photo" for="photo">${isHome ? '' : PHOTO_INPUT}날짜가 기억나지 않으면 사진으로 찾기</label><p class="start">찾은 날은 달력에 넣거나 내 일로 걸어 둘 수 있어요. 다시 오면 몇 장 줄었는지 보여 드려요.</p>${isHome ? '' : `<a class="line" href="${root}">밤 12시에 끝나는 기한 보기</a>`}</section></div></main>
<div class="paper">
${v.PARTS[isHome ? 'day' : 'mine'].filter((name) => isHome || name !== 'until').map((name) => sections[name]).join('\n')}
${home ? firmList() : ''}<section class="block no-print"><h2>다른 일의 마지막 날</h2><ul class="others">${v.others(item.id, root)}</ul>${fields.length ? `<p class="lead">같은 분야끼리 모아 볼 수도 있어요.</p><p class="ask-links">${fields.map((f) => `<a href="${root}c/${f.id}/">${f.name}</a>`).join('')}</p>` : ''}</section>
<section class="block no-print"><h2>다른 날에 끝나는 기한</h2><ul class="days">${v.nextDays(today, root)}</ul></section>
</div>
${footer(v)}
<noscript><p style="padding:24px">${noScript}</p></noscript>
<script type="module" src="${root}js/app.js"></script></body></html>`;
}
const pages = new Map(); const put = (path, html) => { const dir = join(OUT, path); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'index.html'), html); pages.set(path, html); };
put('', page(null));
for (const c of CASES) put(`${c.id}/`, page(c));
for (const c of COUNTED) put(`q/${c.slug}/`, questionPage({ trap: CASES.find((k) => k.id === c.caseId)?.trap, ...c, ...measured.questions[c.slug] }, { v, site: SITE, og: `${SITE}/og/q-${c.slug}.png`, counted: COUNTED, firms, fields }));
const items = new Map(CASES.map((c) => [c.id, c])); const spoken = (item, firm) => { const base = exampleOf(item, today); return { when: longDate(base), lines: v.callLines(item, base, solve(item, base, today), firm) }; };
const drawn = (name) => `${SITE}/og/${existsSync(`${OUT}/og/${name}.png`) ? name : 'firm'}.png`; // 새 주에 처음 나온 이름은 그림을 아직 그리지 않았다.
for (const f of firms) put(`firm/${f.slug}/`, firmPage(f, { v, site: SITE, og: drawn(ogName(f)), firms, items, spoken }));
for (const f of fields) put(`c/${f.id}/`, fieldPage(f, { v, site: SITE, og: drawn(`c-${f.id}`), firms, fields }));
writeFileSync(`${OUT}/404.html`, missingPage({ v, site: SITE, og: `${SITE}/og/index.png` }));
const ais = AIS.map((a) => ({ ...a, ...measured.ais?.find((x) => x.model === a.model) })).filter((a) => a.long);
for (const a of ais) put(`ai/${a.id}/`, aiPage(a, { v, site: SITE, og: `${SITE}/og/ai-${a.id}.png`, counted: COUNTED, ais, span: measured.span }));
for (let d = FIRST_DAY; d <= addDays(today, DAYS_AHEAD); d = addDays(d, 1)) put(`d/${d}/`, page(null, { day: d }));
// 쉬는 날 쪽은 다음 평일 쪽과 내용이 같아 검색에 올리지 않는다.
const listed = [...pages.keys()].filter((p) => !(p.startsWith('d/') && isOffDay(p.slice(2, 12))));
/** 쪽마다 바뀐 날: 일력과 일마다의 쪽은 매일, AI 쪽은 새 답을 센 날, 질문·이름·분야 쪽은 새 답을 센 날과 글을 고친 날 가운데 늦은 날, 날짜 쪽은 처음 올린 날과 새 답을 센 날 가운데 늦은 날. */
const counted = todayKey(new Date(savedWeeks()[0].countedAt)); const later = (...days) => days.sort().at(-1);
const changed = (p) => (p.startsWith('d/') ? later(FIRST_DAY, addDays(p.slice(2, 12), -DAYS_AHEAD), counted) : p.startsWith('ai/') ? counted : /^(q|firm|c)\//.test(p) ? later(counted, REVISED) : today);
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${listed.map((p) => `<url><loc>${SITE}/${encodeURI(p)}</loc><lastmod>${changed(p)}</lastmod></url>`).join('')}</urlset>`);
writeFileSync(`${OUT}/llms.txt`, llmsText({ site: SITE, cases: CASES, counted: COUNTED, questions: measured.questions, fields, line: v.periodLine, span: v.spanLabel, goods: v.heardWithSource(CASES.find((c) => c.goods)) }));
writeFileSync(`${OUT}/${OWNER}.txt`, OWNER);
writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`쪽 ${pages.size}개(일 ${CASES.length}, 질문 ${COUNTED.length}, 분야 ${fields.length}, 로펌 ${firms.length}, AI ${ais.length}, 날짜 ${[...pages.keys()].filter((p) => p.startsWith('d/')).length}), 답은 API로 받은 ${measured.week} 주`);
