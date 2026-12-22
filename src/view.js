import { CASES, COUNTED, SHORT_COUNT, WEEK } from './cases.js';
import { MEASURED } from './measured.js';
import { comma, endingOn, longDate, nextWorkingDay, periodName, shortDate, solve, weekdayName } from './core.js';
import { diffDays, parts, weekday } from './dates.js';
import { isOffDay } from './holidays.js';

const q = (slug) => `https://www.genrank.com/ko-kr/q/${slug}`;
const [, WM, WD] = parts(WEEK);
export const weekLabel = `${WM}월 ${WD}일 주 측정`;
const LONG = COUNTED.slice(SHORT_COUNT); const add = (list) => list.reduce((a, c) => ({ said: a.said + c.said, total: a.total + c.total }), { said: 0, total: 0 });
const long = add(LONG);
export const missedLong = { all: long.total, missed: long.total - long.said };
const STALE_DAYS = 13;
/** 새 측정이 들어오지 않으면 숨기지 않고 어느 주 값인지 알린다. */
export const staleText = (today) => (diffDays(WEEK, today) > STALE_DAYS ? `새 주의 답을 아직 못 읽어서 ${WM}월 ${WD}일 주 값을 보여 드려요. 날짜 계산은 오늘 기준이에요.` : '');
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

export function sheet(item, r) {
  const [y, m, d] = parts(r.last);
  return `<div class="sheet ${inkOf(r.last)}" data-key="${r.last}">
  <p class="sheet-top"><span>${y}</span><span>${m}월</span></p>
  <p class="sheet-day" aria-label="${longDate(r.last)}">${d}</p>
  <p class="sheet-week">${weekdayName(r.last)}</p>
  <p class="sheet-note">${item.right}</p>
</div>`;
}
const SHOW = 4;
const spanDates = (b) => (b.length === 1 ? longDate(b[0]) : `${longDate(b[0])}부터 ${b[0].slice(0, 7) === b.at(-1).slice(0, 7) ? `${parts(b.at(-1))[2]}일` : longDate(b.at(-1))}`);
/** 꼭 그만큼 전 같은 날이면 '3년 전 오늘'로, 여러 날이 모였으면 날짜로 적는다. */
const agoText = (item, bases, day, today) => (bases.length === 1 && parts(bases[0])[2] === parts(day)[2] ? `꼭 ${periodName(item.months)} 전 ${day === today ? '오늘' : '이날'}, ${longDate(bases[0])}` : spanDates(bases));
/** 하루 한 장: 그날 밤 끝나는 기한을 적은 장. */
export function daySheet(day, today) {
  const [y, m, d] = parts(day); const list = endingOn(CASES, day);
  const when = day === today ? '오늘' : `${m}월 ${d}일`;
  const row = ({ item, bases }) => `<li><a href="${q(item.slug)}" aria-label="${item.row}, AI 답 ${item.total}편 중 ${item.said}편이 기한을 말함. GenRank.com에서 보기"><span><small>${agoText(item, bases, day, today)}</small>${item.row}</span>${six(item.said, item.total)}</a></li>`;
  const body = list.length
    ? `<p class="tonight"><span>${when} 밤 12시에 끝나요</span><small>기한을 말한 AI</small></p><ul class="ends">${list.slice(0, SHOW).map(row).join('')}</ul>${list.length > SHOW ? `<details><summary>${list.length - SHOW}가지 더 보기</summary><ul class="ends">${list.slice(SHOW).map(row).join('')}</ul></details>` : ''}`
    : `<p class="tonight">쉬는 날이라 끝나는 기한이 없어요</p><p class="rest">${shortDate(nextWorkingDay(day))}로 넘어가 한꺼번에 끝나요.</p>`;
  return `<div class="sheet day ${inkOf(day)}" data-key="day-${day}">
  <div class="day-head"><p class="sheet-day" aria-label="${longDate(day)}">${d}</p><p class="day-side"><span>${y}년</span><span>${m}월</span><b>${weekdayName(day)}</b></p></div>
  ${body}</div>`;
}
const CHECK_FAILED = { RATE_LIMITED: '오늘 읽을 수 있는 횟수를 다 써서 새 답을 못 받았어요.', QUOTA_EXCEEDED: '오늘 읽을 수 있는 횟수를 다 써서 새 답을 못 받았어요.', UNAVAILABLE: 'GenRank.com이 제때 답하지 않아 새 답을 못 받았어요.', INTERNAL_ERROR: 'GenRank.com이 제때 답하지 않아 새 답을 못 받았어요.', NETWORK: 'GenRank.com이 제때 답하지 않아 새 답을 못 받았어요.' };
const keep = `화면의 답은 ${weekLabel} 값이고, 내일 새벽에 다시 확인해요.`;
export const sourceText = { slow: '새 측정이 있는지 확인하고 있어요. 지금 화면은 그대로 쓸 수 있어요.', failed: `새 측정이 있는지 확인하지 못했어요. 화면의 답은 ${weekLabel} 값이에요.`, status: (s) => (s.ok ? '' : `${CHECK_FAILED[s.code] || '새 답을 받는 연결에 문제가 생겼어요.'} ${keep}`) };
export function tornText(item, base, r) {
  const total = r.total; const gone = Math.min(total, total - r.left);
  return r.left < 0 ? `한 장이 하루예요. ${comma(total)}장이 모두 뜯겼어요.` : `한 장이 하루예요. ${comma(total)}장 중 ${comma(gone)}장이 이미 뜯겼어요.`;
}
export function gapLine(item) {
  const who = item.said === 0 ? '<b>한 곳도</b> 언제까지인지 말하지 않았어요.' : item.said === item.total ? `<b>${item.total}곳 모두</b> 언제까지인지 말했어요.` : `<b>${item.said}곳만</b> 언제까지인지 말했어요.`;
  return `${six(item.said, item.total)}<span>AI ${item.total}곳에 변호사를 추천받았더니 ${who} <a href="${q(item.slug)}">GenRank.com 답 보기</a> <small>${weekLabel}</small></span>`;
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
  const line = (a) => (a.status !== 'ok' ? '<span class="none">이번 주 답이 비어 있었어요</span>' : a.said ? `<q>${escapeHtml(a.quote)}</q>` : `<span class="none">${a.vague ? '기한이 있다고만 했어요' : '기한 말이 없어요'}</span>`);
  return `<ul class="who">${item.answers.map((a) => `<li class="${a.said ? 'on' : ''}"><b>${escapeHtml(a.model)}</b>${line(a)}</li>`).join('')}</ul>`;
}
function pastWeeks(item) {
  if (!item.weeks || item.weeks.length < 2) return '';
  const all = add(item.weeks);
  return `<p class="weeks">최근 ${item.weeks.length}주를 합치면 답 ${all.total}편 중 ${all.said}편이 정확한 기한을 말했어요.</p>`;
}
export function answerBlock(item) {
  const said = item.said === 0 ? '한 편도 몇 년, 며칠인지 말하지 않았어요.' : item.said === item.total ? `${item.total}편 모두 정확한 기한을 말했어요.` : `${item.said}편만 정확한 기한을 말했어요.`;
  return `<p class="ask">“${item.ask}”</p>
  <p class="said">${six(item.said, item.total)}<span>AI 답 ${item.total}편 중 ${said}</span></p>
  ${whoSaid(item)}${pastWeeks(item)}
  <p class="src"><a href="${q(item.slug)}">GenRank.com에서 답 전체 읽기</a> · ${weekLabel}</p>`;
}
export function lawBlock(item) {
  return `<blockquote>${item.text}</blockquote><p class="src"><a href="${item.lawUrl}">${item.law}</a> · 국가법령정보센터 원문</p><p class="trap">${item.trap}</p>`;
}
export const stepsBlock = (item, done = []) => item.steps.map((s, i) => `<li><label><input type="checkbox" data-step="${i}"${done.includes(i) ? ' checked' : ''}><span>${s}</span></label></li>`).join('');

export function countedBlock() {
  const row = (c) => `<li><a href="${q(c.slug)}">${c.name}</a><span class="period">${c.period}</span>${six(c.said, c.total)}</li>`;
  const quick = COUNTED.slice(0, SHORT_COUNT); const quickSum = add(quick); const tax = COUNTED.at(-1); const wide = MEASURED.longWeeks;
  const note = tax.said >= tax.total / 2 ? `세금 경정청구는 5년인데도 ${tax.said}편이 말했어요. 길다고 늘 빠지는 건 아니에요. ` : '';
  const law = MEASURED.law; const who = law && law.said ? `변호사 질문만 보면 답 ${comma(law.total)}편 중 ${law.said}편이고, 그중 ${law.top.said}편이 ${law.top.model}의 답이었어요. ` : '';
  const span = wide && wide.weeks > 1 ? `최근 ${wide.weeks}주를 합치면 2년 이상인 기한은 답 ${comma(wide.total)}편 중 ${comma(wide.said)}편이 말했어요. ` : '';
  return `<h2>AI는 급한 날만 말했어요</h2>
<p class="lead">변호사나 세무사를 추천해 달라는 질문 ${COUNTED.length}개의 답 ${quickSum.total + long.total}편을 읽고, 기한이 며칠, 몇 년인지까지 말한 답을 셌어요. 칸 하나가 답 한 편이에요.</p>
<div class="group"><p class="group-head"><span>기한이 90일이나 3개월</span><b>${quickSum.total}편 중 ${quickSum.said}편</b></p><ul class="count">${quick.map(row).join('')}</ul></div>
<div class="group"><p class="group-head"><span>기한이 2년 이상</span><b>${long.total}편 중 ${long.said}편</b></p><ul class="count">${LONG.map(row).join('')}</ul></div>
<p class="foot-note">${note}${span}${who}답에 없었다는 뜻이고, AI가 모른다는 뜻은 아니에요. 정확히 말했는지는 저희가 센 것이고 GenRank.com의 발표가 아니에요. ${weekLabel}${span ? '' : ', 한 주만 본 결과예요'}.</p>`;
}
export const others = (id, root) => CASES.filter((c) => c.id !== id).map((c) => `<li><a href="${root}${c.id}/">${c.name}</a><span>${periodName(c.months)}</span></li>`).join('');
