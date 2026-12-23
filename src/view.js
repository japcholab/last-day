import { CASES, COUNTED, SHORT_COUNT, WEEK } from './cases.js';
import { AIS } from './ais.js';
import { MEASURED } from './measured.js';
import { comma, endingOn, longDate, nextWorkingDay, periodName, shortDate, solve, weekdayName } from './core.js';
import { addDays, diffDays, parts, weekday } from './dates.js';
import { isOffDay } from './holidays.js';
import { apiError, checkFailed, emptyAnswer, noDeadline, nothingEnds, oldWeek, slowAnswer, vagueAnswer } from './states.js';

export { comma };
export const genrank = (slug) => `https://www.genrank.com/ko-kr/q/${slug}`;
const [, WM, WD] = parts(WEEK);
export const weekLabel = `${WM}월 ${WD}일 주 측정`;
const LONG = COUNTED.slice(SHORT_COUNT); const add = (list) => list.reduce((a, c) => ({ said: a.said + c.said, total: a.total + c.total }), { said: 0, total: 0 });
const long = add(LONG);
export const missedLong = { all: long.total, missed: long.total - long.said };
const span = MEASURED.span; const md = (key) => `${parts(key)[1]}월 ${parts(key)[2]}일`; export const monthDay = md;
export const spanLabel = span ? `${md(span.from)}~${md(span.to)} 주, ${span.weeks}주` : weekLabel;
/** 첫 화면에서 가장 먼저 읽는 말: AI가 어디인지는 묻고 언제인지는 묻지 않은 정도. */
export const claim = MEASURED.law
  ? `변호사를 추천한 <a href="https://www.genrank.com/ko-kr" aria-label="AI 답 ${comma(MEASURED.law.total)}편, 출처 GenRank.com">AI 답 ${comma(MEASURED.law.total)}편</a> 중 어느 지역인지는 ${comma(MEASURED.law.where)}편이 물었지만, <b>언제 있었던 일인지는 ${MEASURED.law.when}편</b>만 물었어요. 그 날짜를 하루 한 장씩 알려 드려요.`
  : `AI에게 변호사나 세무사를 물으면 ‘3년 안에’처럼 먼 기한은 자주 빠져요. 답 ${missedLong.all}편 중 <b>${missedLong.missed}편</b>에 없던 날짜를 하루 한 장씩 알려 드려요.`;
const STALE_DAYS = 13;
/** 새 측정이 들어오지 않으면 숨기지 않고 어느 주 값인지 알린다. */
export const staleText = (today) => (diffDays(WEEK, today) > STALE_DAYS ? oldWeek(`${WM}월 ${WD}일 주`) : '');
const inkOf = (key) => (weekday(key) === 6 ? 'sat' : isOffDay(key) ? 'red' : 'ink');

export function leftText(r) {
  if (r.left < 0) return `<b>${comma(-r.left)}일</b> 지났어요`;
  if (r.left === 0) return '<b>오늘</b>이 마지막 날이에요';
  return `<b>${comma(r.left)}장</b> 남았어요`;
}
export function adviceText(r) {
  if (r.left < 0) return '포기하기 전에 132에 물어보세요. 그사이 날짜가 멈춘 일이 있었을 수 있어요.';
  if (r.leftWork <= 0) return '남은 평일이 없어요. 지금 바로 전화하세요.';
  if (r.off) return `<strong>${shortDate(r.work)}</strong>까지 움직이세요. 쉬는 날에 끝나면 법은 ${shortDate(nextWorkingDay(r.last))}까지 봐 주지만, 기다리지 마세요.`;
  return `<strong>${shortDate(r.last)}</strong>까지 움직이세요.`;
}
/** 남은 장수를 종이 두께로: 3년치 1,096장이 44px. */
export const thickness = (left) => (left <= 0 ? 0 : Math.max(5, Math.min(44, Math.round((left / 1096) * 44))));

/** 내 마지막 날 장에 함께 적는 말: 이 일을 AI에게 물었다면 이 기한을 들었을까. 며칠, 몇 년인지까지 말한 답만 센다. */
export function heardLine(item) {
  const t = answersOf(item);
  return `AI 답 ${t.total}편 중 이 기한을 말한 답은 ${t.said ? `${t.said}편이에요` : '없어요'}`;
}
export function sheet(item, r) {
  const [y, m, d] = parts(r.last);
  return `<div class="sheet ${inkOf(r.last)}" data-key="${r.last}">
  <p class="sheet-top"><span>${y}</span><span>${m}월</span></p>
  <p class="sheet-day" aria-label="${longDate(r.last)}">${d}</p>
  <p class="sheet-week">${weekdayName(r.last)}</p>
  <p class="sheet-note">${item.right}</p>
  <a class="heard" href="${genrank(item.slug)}" aria-label="${heardLine(item)}. ${spanLabel} 측정. GenRank.com에서 답 보기">${heardLine(item)}<small>GenRank.com, ${spanLabel} 측정</small></a>
</div>`;
}
const SHOW = 3;
/** 그날 밤 끝나는 일을, GenRank.com 답에서 AI가 기한을 자주 빠뜨린 순서로 적는다. */
const answersOf = (item) => { const { all, said, total } = MEASURED.questions[item.slug]; return all || { said, total }; };
const toldRate = (item) => { const t = answersOf(item); return t.said / (t.total || 1); };
export const endings = (day) => endingOn(CASES, day).sort((a, b) => toldRate(a.item) - toldRate(b.item));
const spanDates = (b) => (b.length === 1 ? longDate(b[0]) : `${longDate(b[0])}부터 ${b[0].slice(0, 7) === b.at(-1).slice(0, 7) ? `${parts(b.at(-1))[2]}일` : longDate(b.at(-1))}`);
/** 꼭 그만큼 전 같은 날이면 '3년 전 오늘'로, 여러 날이 모였으면 날짜로 적는다. */
const agoText = (item, bases, day, today) => (bases.length === 1 && parts(bases[0])[2] === parts(day)[2] ? `꼭 ${periodName(item.months)} 전 ${day === today ? '오늘' : '이날'}, ${longDate(bases[0])}` : spanDates(bases));
/** 그날 장을 남에게 보낼 때와 검색 결과에 쓰는 한 줄. */
export function dayLine(day) {
  const list = endings(day); if (!list.length) return `${longDate(day)}은 쉬는 날이라 끝나는 기한이 없어요.`;
  const [first, ...rest] = list; return `${spanDates(first.bases)}에 ${first.item.short}, ${md(day)} 밤 12시에 끝나요.${rest.length ? ` 그날 끝나는 기한이 ${rest.length}가지 더 있어요.` : ''}`;
}
export const dayDesc = (day) => `${dayLine(day)} 법에 정해진 마지막 날을 하루 한 장씩 보여 드려요.`;
const NEXT_DAYS = 7;
export const nextDays = (today, root) => Array.from({ length: 14 }, (_, i) => addDays(today, i + 1)).filter((d) => !isOffDay(d)).slice(0, NEXT_DAYS).map((d) => `<li><a href="${root}d/${d}/" aria-label="${longDate(d)} 밤 12시에 끝나는 기한"><b>${parts(d)[2]}</b><span>${weekdayName(d).slice(0, 1)}</span></a></li>`).join('');
/** 하루 한 장: 그날 밤 끝나는 기한을 적은 장. */
export function daySheet(day, today) {
  const [y, m, d] = parts(day); const list = endings(day);
  const when = day === today ? '오늘' : '이날';
  const row = ({ item, bases }) => `<li><a href="${genrank(item.slug)}" aria-label="${item.row}, AI 답 ${answersOf(item).total}편 중 ${answersOf(item).said}편이 기한을 말함. GenRank.com에서 보기"><span><small>${agoText(item, bases, day, today)}</small>${item.row}</span><span class="told">${answersOf(item).total}편 중 <b>${answersOf(item).said}편</b></span></a></li>`;
  const body = list.length
    ? `<p class="tonight"><span>${when} 밤 12시에 ${day < today ? '끝났어요' : '끝나요'}</span><small>기한을 말한 AI 답</small></p>${day === today ? '<p class="clock" id="clock" hidden></p>' : ''}<ul class="ends">${list.slice(0, SHOW).map(row).join('')}</ul>${list.length > SHOW ? `<details><summary>${list.length - SHOW}가지 더 보기</summary><ul class="ends">${list.slice(SHOW).map(row).join('')}</ul></details>` : ''}`
    : `<p class="tonight">${nothingEnds}</p><p class="rest">${shortDate(nextWorkingDay(day))}로 넘어가 한꺼번에 끝나요.</p>`;
  return `<div class="sheet day ${inkOf(day)}" data-key="day-${day}">
  <div class="day-head"><p class="sheet-day" aria-label="${longDate(day)}">${d}</p><p class="day-side"><span>${y}년</span><span>${m}월</span><b>${weekdayName(day)}</b></p></div>
  ${body}</div>`;
}
export const sourceText = { slow: slowAnswer, failed: checkFailed(weekLabel), status: (r) => (r.ok ? '' : apiError(r.code, weekLabel)) };
export function tornText(item, base, r) {
  const total = r.total; const gone = Math.min(total, total - r.left);
  return r.left < 0 ? `한 장이 하루예요. ${comma(total)}장이 모두 뜯겼어요.` : `한 장이 하루예요. ${comma(total)}장 중 ${comma(gone)}장이 이미 뜯겼어요.`;
}
export function gapLine(item) {
  const who = item.said === 0 ? '<b>한 곳도</b> 언제까지인지 말하지 않았어요.' : item.said === item.total ? `<b>${item.total}곳 모두</b> 언제까지인지 말했어요.` : `<b>${item.said}곳만</b> 언제까지인지 말했어요.`;
  return `${six(item.said, item.total)}<span>AI ${item.total}곳에 변호사를 추천받았더니 ${who} <a href="${genrank(item.slug)}">GenRank.com 답 보기</a> <small>${weekLabel}</small></span>`;
}
export const six = (n, total = 6) => `<span class="six" role="img" aria-label="답 ${total}편 중 ${n}편">${Array.from({ length: total }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;

export function monthly(item, base, today) {
  if (!item.every) return '';
  const [y, m, d] = parts(base);
  const rows = [1, 2, 3].map((k) => {
    const t = new Date(Date.UTC(y, m - 1 + k, 1)); const max = new Date(Date.UTC(y, m + k, 0)).getUTCDate();
    const b = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(d, max)).padStart(2, '0')}`;
    if (b > today) return '';
    return `<li><span>${longDate(b)} 월급</span><span>${longDate(solve(item, b, today).last)}</span></li>`;
  }).join('');
  return rows && `<div class="monthly"><p>월급마다 마지막 날이 달라요. 오래된 월급부터 한 달씩 사라져요.</p><ul>${rows}</ul></div>`;
}

const escapeHtml = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** AI마다 무엇이라고 했는지. 답이 비었거나 측정에 실패한 AI도 숨기지 않는다. */
function whoSaid(item) {
  if (!item.answers) return '';
  const line = (a) => (a.status !== 'ok' ? `<span class="none">${emptyAnswer}</span>` : a.said ? `<q>${escapeHtml(a.quote)}</q>` : `<span class="none">${a.vague ? vagueAnswer : noDeadline}</span>`);
  return `<ul class="who">${item.answers.map((a) => `<li class="${a.said ? 'on' : ''}"><b>${escapeHtml(a.model)}</b>${line(a)}</li>`).join('')}</ul>`;
}
function pastWeeks(item) {
  if (!item.weeks || item.weeks.length < 2) return '';
  const all = add(item.weeks);
  return `<p class="weeks">최근 ${item.weeks.length}주를 합치면 답 ${all.total}편 중 ${all.said ? `${all.said}편이 정확한 기한을 말했어요` : '한 편도 정확한 기한을 말하지 않았어요'}.</p>`;
}
export function answerBlock(item) {
  const said = item.said === 0 ? '한 편도 몇 년, 며칠인지 말하지 않았어요.' : item.said === item.total ? `${item.total}편 모두 정확한 기한을 말했어요.` : `${item.said}편만 정확한 기한을 말했어요.`;
  return `${item.ask ? `<p class="ask">“${item.ask}”</p>` : ''}
  <p class="said">${six(item.said, item.total)}<span>AI 답 ${item.total}편 중 ${said}</span></p>
  ${whoSaid(item)}${pastWeeks(item)}
  <p class="src"><a href="${genrank(item.slug)}">GenRank.com에서 답 전체 읽기</a> · ${weekLabel}</p>`;
}
export function lawBlock(item) {
  return `<blockquote>${item.text}</blockquote><p class="src"><a href="${item.lawUrl}">${item.law}</a> · 국가법령정보센터 원문</p><p class="trap">${item.trap}</p>`;
}
/** 주마다 여섯 칸: 오래된 주부터 이번 주까지. */
export function weekBars(q) {
  if (!q.weeks) return `<p class="lead">아직 한 주만 셌어요.</p>`;
  return `<ul class="weekly">${[...q.weeks].reverse().map((w) => `<li><span>${md(w.week)}</span>${six(w.said, w.total)}<span class="tallied">${w.total}편 중 ${w.said}편</span></li>`).join('')}</ul><p class="src">날짜는 측정한 주의 일요일이에요. <a href="${genrank(q.slug)}">GenRank.com에서 이 질문 보기</a></p>`;
}
export const stepsBlock = (item, done = []) => item.steps.map((s, i) => `<li><label><input type="checkbox" data-step="${i}"${done.includes(i) ? ' checked' : ''}><span>${s}</span></label></li>`).join('');

export function countedBlock(root) {
  const row = (c) => `<li><a href="${root}q/${c.slug}/">${c.name}</a><span class="period">${c.period}</span><a class="open" href="${genrank(c.slug)}" aria-label="${c.name}, 답 ${c.total}편 중 ${c.said}편. GenRank.com에서 보기">${six(c.said, c.total)}</a></li>`;
  const quick = COUNTED.slice(0, SHORT_COUNT); const quickSum = add(quick); const tax = COUNTED.at(-1); const { law, accident, longWeeks: wide, shortWeeks: near } = MEASURED;
  const bar = (label, n) => `<li><span>${label}</span><i style="width:${Math.max(1, (n / law.total) * 100).toFixed(1)}%"></i><b>${comma(n)}편</b></li>`;
  const asked = LONG.filter((c) => c.slug.startsWith('legal-') || c.slug.startsWith('law')); // 세금 질문은 변호사 질문이 아니라 뺀다.
  const read = `<p class="src">${spanLabel} 측정한 답이에요. 질문마다 GenRank.com에서 읽을 수 있어요.</p><p class="ask-links">${asked.map((c) => `<a href="${genrank(c.slug)}" aria-label="${c.name} 질문의 답을 GenRank.com에서 보기">${c.name}</a>`).join('')}</p>`;
  const line = (h, tail) => (h ? `<p class="lead"><q>${escapeHtml(h.quote)}</q> ${tail} <a href="${genrank(h.slug)}">${h.model}의 ${md(h.week)} 주 답</a></p>` : '');
  const heard = MEASURED.heard ? `${line(MEASURED.heard.where, '어디인지는 이렇게 물어요.')}${accident.when ? line(MEASURED.heard.when, accident.when === 1 ? `교통사고와 의료사고 답 ${comma(accident.total)}편 가운데 언제인지 물은 말은 이 하나예요.` : '언제인지는 이렇게 물어요.') : ''}` : '';
  const found = law ? `<p class="found">AI는 변호사를 추천하면서 어느 지역인지는 <b>${comma(law.where)}번</b>, 언제 있었던 일인지는 <b>${law.when}번</b> 물었어요.</p>
<ul class="asks">${bar('어느 지역인지 물은 답', law.where)}${bar('언제 있었던 일인지 물은 답', law.when)}${bar('몇 년 안인지 말한 답', law.said)}</ul>${read}${heard}
<p class="lead">기한이 2년 이상인 변호사 질문 11개의 답 ${comma(law.total)}편을 셌어요. 언제인지에는 ‘체불 기간’처럼 넓은 말도 넣었어요.</p>
<p class="lead">같은 답들이 변호사·로펌 이름은 <b>${comma(law.named)}번</b> 댔어요. 몇 년 안에 움직여야 하는지 말한 답은 <b>${law.said}편</b>이에요.</p>
<p class="lead">교통사고와 의료사고 답 ${comma(accident.total)}편은 이름을 ${comma(accident.named)}번 대는 동안 ‘3년’을 말한 답은 ${accident.said}편이에요. 90일이나 3개월처럼 급한 기한은 ${comma(near.total)}편 중 ${comma(near.said)}편이 말했어요.</p>` : `<p class="lead">변호사나 세무사를 추천해 달라는 질문 ${COUNTED.length}개의 답 ${quickSum.total + long.total}편을 읽고, 기한이 며칠, 몇 년인지까지 말한 답을 셌어요.</p>`;
  const notes = [tax.said >= tax.total / 2 ? `세금 경정청구는 5년인데도 이번 주 ${tax.said}편이 말했어요. 길다고 늘 빠지는 건 아니에요.` : '', wide ? `세금까지 더하면 2년 이상인 기한은 ${comma(wide.total)}편 중 ${comma(wide.said)}편이 말했어요.` : '', law?.top?.said ? `변호사 질문에서 기한을 말한 ${law.said}편 중 ${law.top.said}편이 ${law.top.model}의 답이에요.` : '', '이름은 변호사와 로펌만 세고 협회나 기관은 뺐어요. 답에 없었다는 뜻이고, AI가 모른다는 뜻은 아니에요. 기한을 말했는지는 저희가 센 것이고 GenRank.com의 발표가 아니에요.'].filter(Boolean).join(' ');
  return `<h2>어디인지는 묻고, 언제인지는 거의 묻지 않았어요</h2>${found}
<p class="src">AI 답: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, ${spanLabel}</p>
<details class="more"><summary>질문 ${COUNTED.length}개 하나씩 보기</summary><p class="lead">${weekLabel}이에요. 칸 하나가 AI 답 한 편이고, 까만 칸이 기한을 말한 답이에요. 칸을 누르면 GenRank.com 답이 열려요.</p>
<div class="group"><p class="group-head"><span>기한이 90일이나 3개월</span><b>${quickSum.total}편 중 ${quickSum.said}편</b></p><ul class="count">${quick.map(row).join('')}</ul></div>
<div class="group"><p class="group-head"><span>기한이 2년 이상</span><b>${long.total}편 중 ${long.said}편</b></p><ul class="count">${LONG.map(row).join('')}</ul></div></details>
${MEASURED.ais ? `<details class="more"><summary>AI 여섯 곳 견주어 보기</summary><div class="group"><p class="group-head"><span>2년 이상인 기한을 말한 답</span><b>${span.weeks}주</b></p><ul class="count">${AIS.map((a) => ({ ...a, ...MEASURED.ais.find((x) => x.model === a.model) })).filter((a) => a.long).sort((a, b) => b.long.said - a.long.said).map((a) => `<li class="ai"><a href="${root}ai/${a.id}/">${a.model}</a><span class="tallied">${a.long.total}편 중 ${a.long.said}편</span></li>`).join('')}</ul></div></details>` : ''}
<p class="foot-note">${notes}</p>`;
}
/** 되물은 것 한 줄: 질문 쪽과 AI 쪽에서 쓴다. */
export const askedLine = (t) => `어느 지역인지 물은 답은 ${comma(t.where)}편, 언제 있었던 일인지 물은 답은 ${t.when ? `${t.when}편` : '한 편도 없었어요'}${t.when ? '이에요' : ''}.`;
export const others = (id, root) => CASES.filter((c) => c.id !== id).map((c) => `<li><a href="${root}${c.id}/">${c.name}</a><span>${periodName(c.months)}</span></li>`).join('');
