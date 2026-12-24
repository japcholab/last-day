// 질문마다(/q/…), AI마다(/ai/…) 따로 열리는 쪽. 화면 글이 첫 HTML에 모두 들어 있다.
const FONTS = 'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=IBM+Plex+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@600;900&display=swap';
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
export function llmsText({ site, cases, counted, questions, period, span }) {
  const said = (q) => (q.said ? `${q.total}편 중 ${q.said}편이 말함` : `${q.total}편 중 한 편도 말하지 않음`);
  return `# 마지막 날

> 오늘 밤 12시에 끝나는 법정 기한을 하루 한 장씩 보여 주는 일력. AI가 변호사를 추천하면서 자주 빠뜨리는 날짜를 적어 둔다. 법률 자문이 아니며, 움직이기 전에 132 대한법률구조공단에 확인하도록 안내한다.

## 일마다 법에 정해진 마지막 날

${cases.map((c) => `- [${c.name}](${site}/${c.id}/): ${c.right}은 ${period(c)} 안(${c.law}). ${c.trap}`).join('\n')}

## 질문마다 AI가 이 기한을 말한 답 (GenRank.com, ${span} 측정)

${counted.map((c) => `- [${c.name}](${site}/q/${c.slug}/): ${c.from}부터 ${c.period}(${c.law}). AI 답 ${said(questions[c.slug].all)}`).join('\n')}
`;
}
export const footer = (v) => `<footer><p>법률 자문이 아니에요. 사정에 따라 날짜가 달라질 수 있으니 움직이기 전에 132 대한법률구조공단에 확인하세요.</p><p>날짜는 민법의 기간 계산법으로 셌어요. 첫날은 빼요. 쉬는 날에 끝나면 법은 다음 평일 밤까지 봐 주지만, 내 일에는 그 전 평일을 먼저 적어요.</p><p>AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, ${v.weekLabel}. 기한을 말했는지는 저희가 셌고 GenRank.com의 발표가 아니에요.</p></footer>`;

/** 큰 글자가 종이 폭을 넘지 않게 글자 폭을 어림해 CSS에 넘긴다. '3개월'은 '3년'보다 작게 적힌다. */
const ems = (text) => [...text].reduce((sum, c) => sum + (/\d/.test(c) ? 0.58 : c === ' ' ? 0.25 : 0.9), 0).toFixed(2);
const bigSheet = (top, big, week, note) => `<div class="wall"><span class="nail" aria-hidden="true"></span><div class="bind" aria-hidden="true"></div><div class="sheet ink word"><p class="sheet-top"><span>${top[0]}</span><span>${top[1]}</span></p><p class="sheet-day" style="--ems:${ems(big)}">${big}</p><p class="sheet-week">${week}</p><p class="sheet-note">${note}</p></div><div id="stack" aria-hidden="true" style="height:30px"></div></div>`;
const frame = (parts, v, { h1, one, sheet, go, body }) => `${head(parts)}
<body class="read"><header><a href="${parts.root}">마지막 날</a></header>
<main class="top"><div><h1>${h1}</h1><p class="one">${one}</p></div><div class="right">${sheet}</div><div>${go}</div></main>
<div class="paper">${body}</div>${footer(v)}</body></html>`;

/** 질문 한 개: AI 여섯 곳이 이번 주에 한 말, 주마다 몇 편이 말했는지, 법에 적힌 기한. */
export function questionPage(q, { v, site, og, counted }) {
  const root = '../../'; const { all } = q; const ask = q.asked;
  const count = all.said ? `${all.said}편${all.said > all.total / 2 ? '이' : '만'} 말했어요` : '한 편도 말하지 않았어요';
  const named = all.named ? `${q.slug.includes('-tax-') ? '세무사·세무법인' : '변호사·로펌'} 이름을 ${v.comma(all.named)}번 대는 동안, ` : '';
  const title = `${q.name} ${q.period} 기한, AI 답 ${all.total}편 중 ${count} | 마지막 날`;
  const desc = `“${ask}”라고 물었을 때 AI가 ${q.from}부터 ${q.period}이라는 기한을 말했는지 주마다 셌어요. ${q.law}. 출처 GenRank.com.`;
  return frame({ title, desc, url: `${site}/q/${q.slug}/`, og, root, ld: answerLd(`${q.name}, 언제까지 움직여야 하나요?`, `${q.from}부터 ${q.period} 안이에요(${q.law}). 첫날은 빼고 세요.`) }, v, {
    h1: `${q.name},<br>${q.period} 안이에요`,
    one: `“${ask}”라고 물으면 AI 답 ${all.total}편이 ${named}이 기한은 <b>${count}</b>.`,
    sheet: bigSheet([q.name, '법정 기한'], q.period, '안에 움직이세요', `${q.from}부터 세요`),
    go: q.caseId ? `<a class="btn go" href="${root}${q.caseId}/">내 마지막 날 세어 보기</a>` : `<a class="btn go" href="${root}">밤 12시에 끝나는 기한 보기</a>`,
    body: `<section class="block"><h2>이번 주 AI가 한 말</h2><div>${v.answerBlock({ ...q, ask: '' })}</div></section>
${q.names.length ? `<section class="block">${v.namesBlock(q)}</section>\n` : ''}<section class="block"><h2>주마다 몇&nbsp;편이 말했을까요?</h2>${v.weekBars(q)}</section>
<section class="block"><h2>날짜를 물어봤을까요?</h2><p class="lead">답 ${all.total}편 중 ${v.askedLine(all)}</p><p class="src"><a href="${v.genrank(q.slug)}">GenRank.com 답에서 확인하기</a> · ${v.spanLabel}</p></section>
<section class="block"><h2>법에 적힌 기한</h2><p class="lead">${q.from}부터 <b>${q.period}</b>이에요. 첫날은 빼고 세요.</p><p class="src"><a href="${q.lawUrl}">${q.law}</a> · 국가법령정보센터 원문</p></section>
<section class="block"><h2>다른 질문</h2><ul class="others">${counted.filter((c) => c.slug !== q.slug).map((c) => `<li><a href="${root}q/${c.slug}/">${c.name}</a><span>${c.period}</span></li>`).join('')}</ul></section>`,
  });
}

/** AI 한 곳: 어떤 기한은 말하고 어떤 기한은 빠뜨렸는지. */
export function aiPage(ai, { v, site, og, counted, ais, span }) {
  const root = '../../'; const { short, law } = ai; const missed = law.total - law.said; // 세무사 질문은 따로 세므로 여기의 수는 변호사 질문만이다.
  const title = `${ai.model}에게 변호사를 물으면 기한도 알려 줄까요? ${law.total}편 중 ${law.said}편 | 마지막 날`;
  const desc = `${ai.model} 답을 ${span.weeks}주 동안 셌어요. 변호사를 추천하면서 90일·3개월 기한은 ${short.total}편 중 ${short.said}편, 2년 이상인 기한은 ${law.total}편 중 ${law.said}편이 말했어요. 출처 GenRank.com.`;
  const rows = counted.map((c) => ({ ...c, by: ai.questions[c.slug] })).sort((a, b) => a.by.said / (a.by.total || 1) - b.by.said / (b.by.total || 1));
  return frame({ title, desc, url: `${site}/ai/${ai.id}/`, og, root }, v, {
    h1: `${ai.model} 답에<br>기한이 있었을까요?`,
    one: `급한 90일·3개월 기한은 ${short.total}편 중 <b>${short.said}편</b>이 말했어요. 2년 이상 남은 기한은 <b>${missed}편</b>에서 빠졌어요.`,
    sheet: bigSheet(['2년 이상인 기한', `${span.weeks}주`], String(law.said), `${law.total}편 중`, `기한을 말한 ${ai.model} 답이에요`),
    go: `<a class="btn go" href="${root}">밤 12시에 끝나는 기한 보기</a>`,
    body: `<section class="block"><h2>${ai.model} 답에서 자주 빠진 기한</h2><p class="lead">${v.spanLabel} 답이에요. 위에 있을수록 자주 빠졌어요. 세금 경정청구만 세무사를 추천해 달라는 질문이에요.</p><ul class="count by-ai">${rows.map((c) => `<li><a href="${root}q/${c.slug}/">${c.name}</a><span class="period">${c.period}</span><span class="tallied"><a href="${v.genrank(c.slug)}" aria-label="${c.name} 답을 GenRank.com에서 보기">${c.by.total}편 중 ${c.by.said}편</a></span></li>`).join('')}</ul><p class="src">오른쪽 숫자를 누르면 GenRank.com 답이 열려요.</p></section>
<section class="block"><h2>날짜를 물어봤을까요?</h2><p class="lead">2년 이상 남은 변호사 질문의 답 ${ai.law.total}편 중 ${v.askedLine(ai.law)}</p>${v.weekSheets(ai)}</section>
<section class="block"><h2>다른 AI</h2><ul class="others">${ais.filter((a) => a.id !== ai.id).map((a) => `<li><a href="${root}ai/${a.id}/">${a.model}</a><span>${a.law.total}편 중 ${a.law.said}편</span></li>`).join('')}</ul></section>`,
  });
}
