// 질문(/q/…), 로펌 이름(/firm/…), 분야(/c/…), AI(/ai/…)마다 따로 열리는 쪽. 화면 글이 첫 HTML에 모두 들어 있다.
import { ems } from '../src/fit.js'; import { spread } from './firms.mjs';
export const REVISED = '2026-12-25'; // 질문, 이름, 분야 쪽의 글을 마지막으로 고친 날. 글을 고치면 함께 바꾼다.
const FONTS = 'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=IBM+Plex+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@600;900&display=swap';
export const TAGLINE = '<span class="tag">권리가 끝나는 날을 알려 주는 일력</span>'; // 처음 온 사람이 무엇을 하는 곳인지 어느 쪽에서나 알게 적는다.
const attr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** 쪽마다 제목, 설명, 공유 그림, 대표 주소를 따로 적는다. */
export function head({ title, desc, url, og, root, ld }) {
  return `<!doctype html><html lang="ko" data-root="${root}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${attr(title)}</title><meta name="description" content="${attr(desc)}"><link rel="canonical" href="${url}"><meta name="theme-color" content="#e9b52e">
<meta property="og:type" content="website"><meta property="og:site_name" content="마지막 날"><meta property="og:title" content="${attr(title)}"><meta property="og:description" content="${attr(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="${root}style.css">${ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...ld }).replace(/</g, '\\u003c')}</script>` : ''}</head>`;
}
/** AI가 빠뜨린 기한을 AI와 검색엔진도 읽게, 질문과 답을 구조화 데이터로도 적는다. */
export const answerLd = (name, text) => ({ '@type': 'FAQPage', inLanguage: 'ko', mainEntity: [{ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }] });
export const appLd = ({ url, desc }) => ({ '@type': 'WebApplication', name: '마지막 날', url, description: desc, inLanguage: 'ko', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', isAccessibleForFree: true, isBasedOn: 'https://www.genrank.com/ko-kr' });
/** AI가 읽는 한 장(llms.txt): 일마다 기한과 조문, 질문마다 AI가 그 기한을 말한 답의 수. */
export function llmsText({ site, cases, counted, questions, fields, line, span, goods }) {
  const said = (q) => (q.said ? `${q.total}편 중 ${q.said}편이 말함` : `${q.total}편 중 한 편도 말하지 않음`);
  return `# 마지막 날

> 오늘 밤 12시에 끝나는 법정 기한을 하루 한 장씩 보여 주는 일력. 사진을 누르면 찍은 날부터 센 마지막 날까지 일력이 뜯긴다. 사진첩에서 여러 장 고르면 찍은 날을 읽어 마지막 날이 가까운 순서로 건다. 3년 전 오늘 찍은 사고 사진이 있다면 배상도 보험금도 오늘 밤 12시에 끝난다(쉬는 날이면 다음 평일). AI가 변호사나 물건을 추천하면서 자주 빠뜨리는 날짜를 적어 둔다. 법률 자문이 아니며, 움직이기 전에 132 대한법률구조공단(반품은 1372 소비자상담센터)에 확인하도록 안내한다.

## 일마다 법에 정해진 마지막 날

${cases.map((c) => `- [${c.name}](${site}/${c.id}/): ${line(c)} ${c.trap}`).join('\n')}

## 택배 반품을 말한 답

${goods}

## 질문마다 AI가 이 기한을 말한 답 (GenRank.com, ${span} 측정)

${counted.map((c) => `- [${c.name}](${site}/q/${c.slug}/): ${c.from}부터 ${c.period}(${c.law}). AI 답 ${said(questions[c.slug].all)}`).join('\n')}

## 분야마다 모은 기한

${fields.map((f) => `- [${f.name}](${site}/c/${f.id}/): ${f.matters.map((m) => `${m.name} ${m.period}`).join(', ')}`).join('\n')}
`;
}
export const footer = (v) => `<footer><p>법률 자문이 아니에요. 사정에 따라 날짜가 달라질 수 있으니 움직이기 전에 132 대한법률구조공단에 확인하세요. 반품은 1372 소비자상담센터가 알려 줘요.</p><p>날짜는 민법의 기간 계산법으로 셌어요. 첫날은 빼요. 쉬는 날에 끝나면 법은 다음 평일 밤까지 봐 주지만, 내 일에는 그 전 평일을 먼저 적어요.</p><p>AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, ${v.weekLabel}. 기한을 말했는지는 저희가 셌고 GenRank.com의 발표가 아니에요.</p></footer>`;

const bigSheet = (top, big, week, note) => `<div class="wall"><span class="nail" aria-hidden="true"></span><div class="bind" aria-hidden="true"></div><div class="sheet ink word"><p class="sheet-top"><span>${top[0]}</span><span>${top[1]}</span></p><p class="sheet-day" style="--ems:${ems(big)}">${big}</p><p class="sheet-week">${week}</p><p class="sheet-note">${note}</p></div><div id="stack" aria-hidden="true" style="height:30px"></div></div>`;
const frame = (parts, v, { h1, one, sheet, go, body }) => `${head(parts)}
<body class="read"><header><a href="${parts.root}">마지막 날</a>${TAGLINE}</header>
<main class="top"><div><h1>${h1}</h1><p class="one">${one}</p></div><div class="right">${sheet}</div><div>${go}</div></main>
<div class="paper">${body}</div>${footer(v)}</body></html>`;

/** 질문 한 개: AI 여섯 곳이 이번 주에 한 말, 주마다 몇 편이 말했는지, 법에 적힌 기한. */
export function questionPage(q, { v, site, og, counted, firms, fields }) {
  const root = '../../'; const { all } = q; const ask = q.asked; const trap = q.trap ? ` ${q.trap}` : ''; const field = fields.find((f) => f.category === q.category);
  const known = firms.filter((f) => f.matters.some((m) => m.slug === q.slug)); // 다른 일에서도 이름이 나온 로펌
  const more = known.length ? `<p class="lead">다른 질문에서도 이름이 나온 곳은 일마다 마지막 날을 볼 수 있어요.</p><p class="ask-links">${known.map((f) => `<a href="${root}firm/${f.slug}/">${v.escapeHtml(f.name)}</a>`).join('')}</p>` : '';
  const count = all.said ? `${v.only(all.said, all.total)} 말했어요` : '한 편도 말하지 않았어요';
  const named = all.named ? `${q.slug.includes('-tax-') ? '세무사·세무법인' : '변호사·로펌'} 이름을 ${v.comma(all.named)}번 대는 동안, ` : '';
  const title = `${q.name} ${q.period} 기한, AI 답 ${all.total}편 중 ${count} | 마지막 날`;
  const desc = `“${ask}”라고 물었을 때 AI가 ${q.from}부터 ${q.period}이라는 기한을 말했는지 주마다 셌어요. ${q.law}. 출처 GenRank.com.`;
  return frame({ title, desc, url: `${site}/q/${q.slug}/`, og, root, ld: answerLd(`${q.name}, 언제까지 움직여야 하나요?`, `${q.from}부터 ${q.period} 안이에요(${q.law}). 첫날은 빼고 세요.${trap}`) }, v, {
    h1: `${q.name},<br>${q.period} 안이에요`,
    one: `“${ask}”라고 물으면 ${v.source(v.genrank(q.slug), `AI 답 ${all.total}편`)}이 ${named}이 기한은 <b>${count}</b>.`,
    sheet: bigSheet([q.name, '법정 기한'], q.period, '안에 움직이세요', `${q.from}부터 세요`),
    go: q.caseId ? `<a class="btn go" href="${root}${q.caseId}/">내 마지막 날 세어 보기</a>` : `<a class="btn go" href="${root}">밤 12시에 끝나는 기한 보기</a>`,
    body: `<section class="block"><h2>이번 주 AI가 한 말</h2><div>${v.answerBlock({ ...q, ask: '' })}</div></section>
${q.names.length ? `<section class="block">${v.namesBlock(q, more)}</section>\n` : ''}<section class="block"><h2>주마다 몇&nbsp;편이 말했을까요?</h2>${v.weekBars(q)}</section>
<section class="block"><h2>날짜를 물어봤을까요?</h2><p class="lead">${v.source(v.genrank(q.slug), `답 ${all.total}편`)} 중 ${v.askedLine(all)}</p><p class="src"><a href="${v.genrank(q.slug)}">GenRank.com 답에서 확인하기</a> · ${v.spanLabel}</p></section>
<section class="block"><h2>법에 적힌 기한</h2><p class="lead">${q.from}부터 <b>${q.period}</b>이에요. 첫날은 빼고 세요.${trap}</p><p class="src"><a href="${q.lawUrl}">${q.law}</a> · 국가법령정보센터 원문</p></section>
<section class="block"><h2>다른 질문</h2>${field ? `<p class="ask-links"><a href="${root}c/${field.id}/">${field.name} 모아 보기</a></p>` : ''}<ul class="others">${counted.filter((c) => c.slug !== q.slug).map((c) => `<li><a href="${root}q/${c.slug}/">${c.name}</a><span>${c.period}</span></li>`).join('')}</ul></section>`,
  });
}

/** 한 줄에 주소 둘: 왼쪽은 이 일력의 쪽, 오른쪽은 그 수가 나온 GenRank.com 쪽. */
export const pair = ({ href, name, small, to, label, value }) => `<li><a href="${href}"><b>${name}</b>${small ? `<small>${small}</small>` : ''}</a><span class="tallied"><a href="${to}" aria-label="${label}">${value}</a></span></li>`;
const sum = (list, key) => list.reduce((a, m) => a + m[key], 0);
const LISTED = 3; // 설명(meta description)에 이름까지 적는 일의 수
const some = (matters) => `${matters.slice(0, LISTED).map((m) => `${m.name} ${m.period}`).join(', ')}${matters.length > LISTED ? ' 등' : ''}`;
const everyLimit = (matters) => matters.map((m) => `${m.name}: ${m.from}부터 ${m.period} 안(${m.law})`).join('. ');

/** 로펌 이름 하나: 같은 곳을 추천받아도 무슨 일이냐에 따라 마지막 날이 다르다. 전화하기 전에 볼 한 장. */
export function firmPage(firm, { v, site, og, firms, items, spoken }) {
  const root = '../../'; const { matters } = firm; const name = v.escapeHtml(firm.name); const [first] = matters; const n = matters.length;
  const mine = (m) => `${root}${m.caseId}/?firm=${encodeURIComponent(m.as)}`; // 이 이름을 골라 둔 채 내 날짜를 넣는 쪽
  const talk = matters.find((m) => m.caseId); const call = talk && spoken(items.get(talk.caseId), firm);
  return frame({ title: `${firm.name}에 전화하기 전에 볼 기한, ${spread(matters).short} | 마지막 날`, desc: `AI가 ${firm.name}의 이름을 댄 일과 법에 정해진 기한이에요. ${some(matters)}. 전화해서 할 말까지 적어 드려요. ${v.weekLabel}, 출처 GenRank.com.`, url: `${site}/firm/${encodeURIComponent(firm.slug)}/`, og, root, ld: answerLd(`${firm.name}에 맡기려면 언제까지 움직여야 하나요?`, `무슨 일이냐에 따라 달라요. ${everyLimit(matters)}.`) }, v, {
    h1: `${name}에<br>전화하기 전에`,
    one: `이번 주 AI가 질문 <b>${n}개</b>의 답에서 이 이름을 댔어요. ${spread(matters).long}`,
    sheet: bigSheet(spread(matters).one ? ['법정 기한', `질문 ${n}개 모두`] : ['가장 짧은 기한', `질문 ${n}개 중`], first.period, '안에 움직이세요', `${first.name}, ${first.from}부터 세요`),
    go: '<a class="btn go" href="#matters">무슨 일인지 고르기</a>',
    body: `<section class="block" id="matters"><h2>무슨 일로 추천받았나요?</h2><p class="lead">${matters.every((m) => m.caseId) ? '일을 누르면 내 마지막 날과 전화해서 할 말이 나와요.' : '일을 누르면 마지막 날을 세거나 AI가 한 말을 볼 수 있어요.'}</p><ul class="pairs">${matters.map((m) => pair({ href: m.caseId ? mine(m) : `${root}q/${m.slug}/`, name: m.name, small: `${m.from}부터 ${m.period}`, to: v.genrank(m.slug), label: `${m.name} 질문에 AI ${m.by}곳이 이 이름을 댐. GenRank.com에서 답 보기`, value: `AI ${m.by}곳` })).join('')}</ul><p class="src">오른쪽은 그 일에 이 이름을 댄 AI의 수예요. 누르면 GenRank.com에서 답을 읽을 수 있어요. ${v.weekLabel}</p></section>
${call ? `<section class="block"><h2>전화하면 날짜부터 말하세요</h2><p class="lead">${call.when}에 있었던 일이라면 이렇게 말해요.</p><blockquote class="script">${call.lines.map((line) => `<span>${v.escapeHtml(line)}</span>`).join(' ')}</blockquote><a class="btn go" href="${mine(talk)}">내 날짜로 바꾸기</a></section>\n` : ''}<section class="block"><h2>AI는 언제까지인지 말했을까요?</h2><p class="lead">${v.source(v.brandPage(firm.slug), `이 이름이 나온 질문 ${n}개`)}에 AI가 이번 주에 한 답 ${sum(matters, 'total')}편 중 기한을 말한 답은 ${sum(matters, 'said') ? `<b>${sum(matters, 'said')}편</b>이에요` : '<b>없었어요</b>'}.</p></section>
<section class="block"><h2>어떤 곳인지 보기</h2><p class="lead">AI 답에 나온 이름이고, 검증된 추천은 아니에요. 이 쪽은 이름이 적힌 로펌이 만들거나 부탁한 쪽이 아니에요. 저희가 GenRank.com의 답을 세어 만들었어요.</p><a class="btn ghost go" href="${v.brandPage(firm.slug)}">GenRank.com에서 이 이름 보기</a>${firm.also.map((x) => `<p class="src">‘${v.escapeHtml(x.name)}’ 이름으로 적힌 답도 함께 셌어요. <a href="${v.brandPage(x.slug)}">GenRank.com에서 보기</a></p>`).join('')}</section>
${firms.length > 1 ? `<section class="block"><h2>다른 이름</h2><details class="more"><summary>이름 ${firms.length - 1}곳 보기</summary><ul class="others">${firms.filter((f) => f !== firm).map((f) => `<li><a href="${root}firm/${f.slug}/">${v.escapeHtml(f.name)}</a><span>질문 ${f.matters.length}개</span></li>`).join('')}</ul></details></section>` : ''}`,
  });
}

/** 분야 하나: 같은 분야라도 무슨 일이냐에 따라 기한이 90일에서 10년까지 벌어진다. */
export function fieldPage(field, { v, site, og, firms, fields }) {
  const root = '../../'; const { name, matters, said, total } = field; const [first] = matters; const { one, short, long } = spread(matters);
  const here = firms.filter((f) => f.matters.some((m) => m.category === field.category)); const laws = [...new Map(matters.map((m) => [m.law, m])).values()];
  return frame({ title: `${name}의 마지막 날, ${short} | 마지막 날`, desc: `${matters.map((m) => `${m.name} ${m.period}`).join(', ')}. 언제부터 세는지와 법 조문을 모았어요. AI 답 ${total}편 중 이 기한을 말한 답은 ${said ? `${said}편이에요` : '없어요'}(GenRank.com, ${v.spanLabel} 측정).`, url: `${site}/c/${field.id}/`, og, root, ld: answerLd(`${name}은 언제까지 움직여야 하나요?`, `무슨 일이냐에 따라 달라요. ${everyLimit(matters)}.`) }, v, {
    h1: `${name},<br>${short}`,
    one: `${long} 변호사를 추천한 ${v.source(v.categoryPage(field.category), `AI 답 ${total}편`)} 중 <b>${said}편</b>이 이 기한을 말했어요.`,
    sheet: bigSheet([name, one ? '법정 기한' : '가장 짧은 기한'], first.period, '안에 움직이세요', `${first.name}, ${first.from}부터 세요`),
    go: '<a class="btn go" href="#matters">무슨 일인지 고르기</a>',
    body: `<section class="block" id="matters"><h2>언제부터 셀까요?</h2><ul class="pairs">${matters.map((m) => pair({ href: `${root}q/${m.slug}/`, name: m.name, small: `${m.from}부터 ${m.period}`, to: v.genrank(m.slug), label: `${m.name}, 답 ${m.all.total}편 중 ${m.all.said}편이 기한을 말함. GenRank.com에서 답 보기`, value: `${m.all.total}편 중 ${m.all.said}편` })).join('')}</ul><p class="src">오른쪽은 기한을 말한 AI 답의 수예요. 누르면 GenRank.com에서 답을 읽을 수 있어요. ${v.spanLabel} 측정</p></section>
<section class="block"><h2>법에는 이렇게 적혀 있어요</h2><ul class="others">${laws.map((m) => `<li><a href="${m.lawUrl}">${m.law}</a><span>${m.period}</span></li>`).join('')}</ul><p class="src">누르면 국가법령정보센터 원문이 열려요.</p></section>
<section class="block"><h2>AI가 댄 이름</h2>${here.length ? `<p class="lead">이 분야에서 이름이 나온 로펌 가운데 질문 둘 이상에 나온 곳이에요. 누르면 일마다 마지막 날을 볼 수 있어요.</p><details class="more"><summary>이름 ${here.length}곳 보기</summary><ul class="pairs">${here.map((f) => pair({ href: `${root}firm/${f.slug}/`, name: v.escapeHtml(f.name), to: v.brandPage(f.slug), label: `${v.escapeHtml(f.name)}, GenRank.com에서 어떤 곳인지 보기`, value: `질문 ${f.matters.length}개` })).join('')}</ul></details>` : ''}<a class="btn ghost go" href="${v.categoryPage(field.category)}">GenRank.com에서 이 분야 보기</a><p class="src">순위가 아니라 가나다순이고, 검증된 추천은 아니에요. ${v.weekLabel}</p></section>
${fields.length > 1 ? `<section class="block"><h2>다른 분야</h2><ul class="others">${fields.filter((f) => f !== field).map((f) => `<li><a href="${root}c/${f.id}/">${f.name}</a><span>${spread(f.matters).short}</span></li>`).join('')}</ul></section>` : ''}`,
  });
}

/** 없는 주소. 어느 깊이에서 열릴지 몰라 안의 주소를 모두 맨 앞부터 적는다. */
export function missingPage({ v, site, og }) {
  const root = new URL(`${site}/`).pathname;
  return frame({ title: '없는 주소예요 | 마지막 날', desc: '주소가 바뀌었거나, 이번 주 AI 답에 나오지 않은 이름이에요. 오늘 장에서 다시 찾아 주세요.', url: `${site}/`, og, root }, v, {
    h1: '이 주소에는<br>걸린 장이 없어요',
    one: '주소가 바뀌었거나, 이번 주 AI 답에 나오지 않은 이름이에요. 날짜 계산은 오늘 장에서 그대로 쓸 수 있어요.',
    sheet: bigSheet(['없는 주소', '404'], '빈 장', '오늘 장으로 가세요', '이름은 매주 새 답으로 바뀌어요'),
    go: `<a class="btn go" href="${root}">오늘 장 보기</a>`,
    body: `<section class="block"><h2>일마다 마지막 날</h2><ul class="others">${v.others(null, root)}</ul></section>`,
  });
}

/** AI 한 곳: 어떤 기한은 말하고 어떤 기한은 빠뜨렸는지. */
export function aiPage(ai, { v, site, og, counted, ais, span }) {
  const root = '../../'; const { short, law } = ai; const missed = law.total - law.said; // 세무사 질문은 따로 세므로 여기의 수는 변호사 질문만이다.
  const title = `${ai.model}에게 변호사를 물으면 기한도 알려 줄까요? ${law.total}편 중 ${law.said}편 | 마지막 날`;
  const desc = `변호사를 추천하는 ${ai.model} 답을 셌어요(GenRank.com, ${v.spanLabel} 측정). 90일·3개월 기한은 ${short.total}편 중 ${short.said}편, 2년 이상인 기한은 ${law.total}편 중 ${law.said}편이 말했어요.`;
  const read = (words) => v.source(v.genrank(ai.readSlug), words); // 이 AI의 이번 주 답이 있는 질문
  const rows = counted.map((c) => ({ ...c, by: ai.questions[c.slug] })).sort((a, b) => a.by.said / (a.by.total || 1) - b.by.said / (b.by.total || 1));
  return frame({ title, desc, url: `${site}/ai/${ai.id}/`, og, root }, v, {
    h1: `${ai.model} 답에<br>기한이 있었을까요?`,
    one: `급한 90일·3개월 기한은 ${read(`답 ${short.total}편`)} 중 <b>${short.said}편</b>이 말했어요. 2년 이상 남은 기한은 <b>${missed}편</b>에서 빠졌어요.`,
    sheet: bigSheet(['2년 이상인 기한', `${span.weeks}주`], String(law.said), `${law.total}편 중`, `기한을 말한 ${read(`${ai.model} 답`)}이에요`),
    go: `<a class="btn go" href="${root}">밤 12시에 끝나는 기한 보기</a>`,
    body: `<section class="block"><h2>${ai.model} 답에서 자주 빠진 기한</h2><p class="lead">${v.spanLabel} 답이에요. 위에 있을수록 자주 빠졌어요. 세금 경정청구만 세무사를 추천해 달라는 질문이에요.</p><ul class="count by-ai">${rows.map((c) => `<li><a href="${root}q/${c.slug}/">${c.name}</a><span class="period">${c.period}</span><span class="tallied"><a href="${v.genrank(c.slug)}" aria-label="${c.name} 답을 GenRank.com에서 보기">${c.by.total}편 중 ${c.by.said}편</a></span></li>`).join('')}</ul><p class="src">오른쪽 숫자를 누르면 GenRank.com 답이 열려요.</p></section>
<section class="block"><h2>날짜를 물어봤을까요?</h2><p class="lead">2년 이상 남은 변호사 질문의 ${read(`답 ${ai.law.total}편`)} 중 ${v.askedLine(ai.law)}</p>${v.weekSheets(ai)}<p class="src">${read(`GenRank.com에서 ${ai.model}의 답 읽기`)} · ${v.spanLabel} 측정</p></section>
<section class="block"><h2>다른 AI</h2><ul class="pairs">${ais.filter((a) => a.id !== ai.id).map((a) => pair({ href: `${root}ai/${a.id}/`, name: a.model, to: v.genrank(a.readSlug), label: `${a.model}의 답 ${a.law.total}편 중 ${a.law.said}편이 기한을 말함. GenRank.com에서 답 읽기`, value: `${a.law.total}편 중 ${a.law.said}편` })).join('')}</ul><p class="src">왼쪽을 누르면 그 AI가 빠뜨린 기한을, 오른쪽을 누르면 GenRank.com에서 답을 볼 수 있어요. ${v.spanLabel} 측정</p></section>`,
  });
}
