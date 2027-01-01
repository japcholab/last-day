import { CASES, COUNTED, fromOf, SHORT_COUNT, WEEK } from './cases.js';
import { AIS } from './ais.js';
import { MEASURED } from './measured.js';
import { comma, endingOn, longDate, monthDay, nextWorkingDay, periodOf, shortDate, solve, weekdayName, weeksText } from './core.js';
import { ems } from './fit.js';
import { addDays, diffDays, parts, weekday } from './dates.js';
import { isOffDay } from './holidays.js';
import { goodsBlock, goodsSpan, returnAdvice, returnBlock, returnLines, returnText } from './goods.js';
import { brandPage, categoryPage, escapeHtml, genrank, PRODUCTS, SOURCE } from './links.js';
import { alarmsOf } from './calendar.js';
import { apiError, checkFailed, emptyAnswer, movedOver, noDeadline, oldWeek, slowAnswer, vagueAnswer } from './states.js';

export { brandPage, categoryPage, comma, escapeHtml, genrank, monthDay };
const [, WM, WD] = parts(WEEK);
export const weekLabel = `${WM}월 ${WD}일 주 측정`;
const LONG = COUNTED.slice(SHORT_COUNT); const add = (list) => list.reduce((a, c) => ({ said: a.said + c.said, total: a.total + c.total }), { said: 0, total: 0 });
const { span, goods } = MEASURED; const md = monthDay;
export const spanLabel = weeksText(span);
/** 첫 화면에서 사진 앞에 놓는 말은 두 문장뿐이다: 누구나 아는 일의 기한과, 사진을 누르면 생기는 일. 길면 다 읽은 뒤에야 누르게 된다. */
const { law: asked } = MEASURED; const CRASH = CASES.find((c) => c.id === 'traffic');
export const opening = `${CRASH.name}은 보통 ${periodOf(CRASH)} 안에 청구해야 해요.<span id="hint"> <br>사진을 누르면 찍은 날이 마지막 날로 바뀌어요.</span>`;
/** 사진 바로 뒤: AI가 언제인지 거의 묻지 않은 정도(API 답을 센 수). 어디와 언제를 견준 수는 아래 countedBlock에 있다. */
export const claim = `변호사를 추천한 <a href="${categoryPage()}" aria-label="AI 답 ${comma(asked.total)}편, 출처 GenRank.com">AI 답 ${comma(asked.total)}편</a> 중<br>언제 있었던 일인지 물은 답은 <b>${asked.when ? `${comma(asked.when)}편뿐이에요.</b>` : '한 편도 없어요.</b>'}`;
/** 센 수에서 그 답이 있는 GenRank.com 쪽으로 바로 간다. 수를 적은 문장마다 하나씩 단다. */
export const source = (url, words) => `<a href="${url}">${words}</a>`;
const INJURY = categoryPage('services-legal-personal-injury'); // 교통사고와 의료사고 질문이 모인 분야
/** 장에 적은 편수가 어떤 질문의 답인지. 일마다 대표 질문 하나만 세어서, 비슷한 질문을 더한 아래쪽 표와 분모가 다르다. */
export const basis = `일마다 질문 하나에 AI ${MEASURED.ais.length}곳이 한 답이고, 며칠, 몇 년인지까지 말한 답만 셌어요.`;
/** 택배만 물건 답에서 세어 편수와 받은 주가 다르다. 그 줄 바로 아래에 적는다. */
const goodsBasis = `<p class="counted">택배의 ${comma(goods.total)}편은 전자기기, 옷, 화장품처럼 택배로 받는 물건을 추천해 달라는 ${source(PRODUCTS, `질문 ${goods.questions}개`)}의 답이에요. ${goodsSpan} 측정</p>`;
/** 이 일의 기한을 말했는지 센 답과, 그 답을 읽을 수 있는 GenRank.com 쪽, 답을 받은 주. */
const answersOf = (item) => item.all;
const answersPage = (item) => (item.goods ? PRODUCTS : genrank(item.slug));
const weeksOf = (item) => (item.goods ? goodsSpan : spanLabel);
/** 아직 날짜를 고르지 않은 사람에게: 무엇을 눌러 어떤 날을 넣는지. */
export const startText = (item) => `날짜를 눌러 바꿔 주세요. ${item.start}`;
const STALE_DAYS = 13;
/** 새 측정이 들어오지 않으면 숨기지 않고 어느 주 값인지 알린다. */
export const staleText = (today) => (diffDays(WEEK, today) > STALE_DAYS ? oldWeek(`${WM}월 ${WD}일 주`) : '');
export const inkOf = (key) => (weekday(key) === 6 ? 'sat' : isOffDay(key) ? 'red' : 'ink');

export function leftText(r) {
  if (r.left < 0) return `<b>${comma(-r.left)}일</b> 지났어요`;
  if (r.left === 0) return '<b>오늘</b>이 마지막 날이에요';
  return `<b>${comma(r.left)}장</b> 남았어요`;
}
/** 소송이나 상대의 약속으로 멈추는 것은 시효뿐이다. 해고, 상속, 산재, 학교폭력, 재산분할의 기한은 법 문장에 '시효'라는 말이 없다. */
const canStop = (item) => item.text.includes('시효');
export const mayStopText = '월급, 배상, 보험금, 보증금은 그사이 소송을 냈거나 상대가 갚겠다고 했다면 더 늦게 끝날 수 있어요.';
export function adviceText(r, item) {
  if (item?.goods) return returnAdvice(r);
  if (r.left < 0) return `포기하기 전에 132에 물어보세요. ${canStop(item) ? '그사이 날짜가 멈춘 일이 있었을 수 있어요' : '다른 길이 남아 있을 수 있어요'}.`;
  if (r.left === 0) return '오늘 밤 12시에 끝나요. 지금 바로 전화하세요.';
  if (r.leftWork === 0) return '쉬는 날에 끝나는 기한이라, 오늘이 마지막 평일이에요. 지금 바로 전화하세요.';
  if (r.moved) return `<strong>${shortDate(r.last)}</strong>까지 움직이세요. 쉬는 날에 끝날 기한이라 법이 그날 밤 12시까지 봐 줘요.`;
  if (r.off) return `<strong>${shortDate(r.work)}</strong>까지 움직이세요. 쉬는 날에 끝나면 법은 ${shortDate(nextWorkingDay(r.last))}까지 봐 주지만, 기다리지 마세요.`;
  return `<strong>${shortDate(r.last)}</strong>까지 움직이세요.`;
}
/** 검색 결과와 AI가 읽는 글에 적는 한 문장: 무엇을, 언제부터, 얼마 동안 할 수 있는지. */
export const periodLine = (item) => `${item.right.replace('마지막 날', '기간')}은 ${fromOf(item)}부터 ${periodOf(item)}이에요(${item.law}).`;
/** 남은 장수를 종이 두께로: 3년치 1,096장이 44px. */
export const thickness = (left) => (left <= 0 ? 0 : Math.max(5, Math.min(44, Math.round((left / 1096) * 44))));

/** 내 마지막 날 장에 함께 적는 말: 이 일을 AI에게 물었다면 이 기한을 들었을까. 며칠, 몇 년인지까지 말한 답만 센다. */
export function heardLine(item) {
  const t = answersOf(item);
  return `${item.goods ? '물건을 추천한 ' : ''}AI 답 ${comma(t.total)}편 중 이 기한을 말한 답은 ${t.said ? `${comma(t.said)}편이에요` : '없어요'}`;
}
/** 사진첩 벽 아래에 적는 말: 사진에서 찾은 기한을 AI는 말했을까. 무슨 일인지 고르기 전에는 벽을 3년으로 걸었으므로 3년인 일을 모두 세고, 고르면 그 일의 답만 센다. */
export function albumTold(item) {
  const usual = CASES.filter(isUsual); const all = add(usual.map(answersOf));
  const line = item ? heardLine(item) : `${USUAL_YEARS}년인 일 ${usual.length}가지로 변호사를 추천받은 AI 답 ${comma(all.total)}편 중 이 기한을 말한 답은 ${all.said ? `${comma(all.said)}편이에요` : '없어요'}`;
  return `${line.replace(/AI 답 [\d,]+편/, (words) => source(item ? answersPage(item) : categoryPage(), words))}. <small>${item ? weeksOf(item) : spanLabel} 측정</small>`;
}
const heardLink = (item) => `<a class="heard" href="${answersPage(item)}" aria-label="${heardLine(item)}. ${weeksOf(item)} 측정. GenRank.com에서 답 보기">${heardLine(item)}<small>GenRank.com, ${weeksOf(item)} 측정</small></a>`;
/** 검색 설명에 적는 출처. */
export const heardWithSource = (item) => `${heardLine(item)}(GenRank.com, ${weeksOf(item)} 측정).`;
export function sheet(item, r) {
  const [y, m, d] = parts(r.last);
  return `<div class="sheet ${inkOf(r.last)}" data-key="${r.last}">
  <p class="sheet-top"><span>${y}</span><span>${m}월</span></p>
  <p class="sheet-day" aria-label="${longDate(r.last)}">${d}</p>
  <p class="sheet-week">${weekdayName(r.last)}</p>
  <p class="sheet-note">${item.right}</p>
  ${heardLink(item)}
</div>`;
}
/** 날짜를 고르기 전의 장. 예로 든 날짜로 센 마지막 날은 내 것으로 읽히므로, 법이 정한 기한과 언제부터 세는지만 적는다. */
export function periodSheet(item) {
  const big = periodOf(item);
  return `<div class="sheet ${isUrgent(item) ? 'red' : 'ink'} word" data-key="period-${item.id}">
  <p class="sheet-top"><span>${item.name}</span><span>법정 기한</span></p>
  <p class="sheet-day" style="--ems:${ems(big)}">${big}</p>
  <p class="sheet-week">안에 움직이세요</p>
  <p class="sheet-note">${fromOf(item)}부터 세요</p>
  ${heardLink(item)}
</div>`;
}
const SHOW = 3;
/** 그날 밤 끝나는 일을, GenRank.com 답에서 AI가 기한을 자주 빠뜨린 순서로 적는다. 비율은 1%까지만 견주고, 같으면 오래된 일을 먼저 적는다. 사진 아래 문장이 변호사를 추천한 답의 이야기라, 물건 답에서 센 택배는 맨 뒤에 둔다. */
const toldPercent = (item) => { const t = answersOf(item); return Math.round((t.said / (t.total || 1)) * 100); };
export const endings = (day) => endingOn(CASES, day).sort((a, b) => Boolean(a.item.goods) - Boolean(b.item.goods) || toldPercent(a.item) - toldPercent(b.item) || a.bases[0].localeCompare(b.bases[0]));
/** 여러 날은 물결표로 묶는다. '25일부터 28일'이라고 적으면 시작한 날과 끝나는 날로 읽힌다. */
const spanDates = (b) => { const first = longDate(b[0]); const end = b.at(-1); return b.length === 1 ? first : b[0].slice(0, 7) === end.slice(0, 7) ? `${first.slice(0, -1)}~${parts(end)[2]}일` : `${first}~${b[0].slice(0, 4) === end.slice(0, 4) ? md(end) : longDate(end)}`; };
/** 꼭 그만큼 전 같은 날이면 '3년 전 오늘'로, 날로 세는 기한은 '90일 전'으로, 여러 날이 모였으면 날짜로 적는다. */
const agoText = (item, bases, day, today) => { const same = parts(bases[0])[2] === parts(day)[2]; return bases.length === 1 && (item.days || same) ? `꼭 ${periodOf(item)} 전${item.days ? '' : ` ${day === today ? '오늘' : '이날'}`}, ${longDate(bases[0])}` : `${spanDates(bases)}에`; };
/** 쉬는 날에 끝날 기한은 다음 평일 밤으로 넘어간다(민법 제161조). 그래서 쉬는 날 장에는 그 평일에 끝나는 일을 적는다. */
export const dueDay = nextWorkingDay;
const nightOf = (day, today) => (isOffDay(day) ? weekdayName(dueDay(day)) : day === today ? '오늘' : '이날');
/** 첫 화면의 제목. 쉬는 날에 열면 오늘 밤이 아니라 다음 평일 밤이다. */
export const homeTitle = (today) => `${nightOf(today, today)} 밤 12시에<br>끝나는 기한이 있어요`;
const USUAL_YEARS = 3; const DECEMBER = 12; const YEAR_MONTHS = 12; // 가장 많은 기한이 3년이다.
/** 그해 12월 31일에 끝날 기한이 실제로 끝나는 날. 그날이 쉬는 날이면 다음 해 첫 평일이 된다. */
const yearsEnd = (year) => dueDay(`${year}-12-31`);
const isUsual = (item) => item.months === USUAL_YEARS * YEAR_MONTHS;
/** 12월에만 적는 한 줄: 3년 전 해부터 세는 기한은 그해 마지막 장과 함께 모두 끝난다. 의료사고나 외도는 나중에 안 날부터 세므로 '생긴 일'이라고 적지 않는다. 기한이 3년이 아닌 일을 골랐으면 적지 않는다. */
export function yearEndText(today, item) {
  const [y, m] = parts(today); if (m !== DECEMBER || (item && !isUsual(item))) return '';
  return `<b>${y - USUAL_YEARS}년</b>부터 세는 ${USUAL_YEARS}년 기한은 이미 지났거나, 늦어도 ${yearsEnd(y) === today ? '오늘' : md(yearsEnd(y))} 밤 12시에 끝나요.`; // 봄에 생긴 일도 연말까지 남은 것처럼 읽히지 않게 '늦어도'라고 적는다.
}
/** 이 장과 함께 모두 끝나는 해. 없으면 undefined. */
const closing = (due) => { const [y] = parts(due); const year = [y, y - 1].find((x) => yearsEnd(x) === due); return year && year - USUAL_YEARS; };
const DAY_WORDS = ['', '하루', '이틀', '사흘', '나흘', '닷새', '엿새', '이레', '여드레', '아흐레', '열흘'];
/** 그 평일 밤에 며칠 치가 함께 끝나는지: 앞에 이어진 쉬는 날을 거슬러 센다. */
function gathered(due) { let days = 1; for (let d = addDays(due, -1); isOffDay(d); d = addDays(d, -1)) days += 1; return days; }
const HOUR_MIN = 60; const DAY_MIN = 24 * HOUR_MIN; const MINUTE_MS = 60_000;
/** 그날 밤 12시까지 남은 시간. 하루가 넘게 남으면 분은 적지 않는다. */
export function clockText(until, now) {
  const [y, m, d] = parts(until); const left = Math.ceil((new Date(y, m - 1, d + 1) - now) / MINUTE_MS); const days = left > DAY_MIN ? Math.floor(left / DAY_MIN) : 0; const hours = Math.floor((left - days * DAY_MIN) / HOUR_MIN); const minutes = days ? 0 : left % HOUR_MIN; // 하루 안이면 막 0시가 됐을 때도 '1일'이 아니라 '24시간'이다.
  return `${days ? `${days}일 ` : ''}${hours ? `${hours}시간 ` : ''}${minutes ? `${minutes}분 ` : ''}남았어요`;
}
/** 시계가 돌기 전에 적어 두는 남은 날. */
const daysLeft = (until, today) => (until === today ? '오늘까지예요' : `${diffDays(today, until)}일 남았어요`);
/** 그날 장을 남에게 보낼 때와 검색 결과에 쓰는 한 줄. */
export function dayLine(day) {
  const due = dueDay(day); const [first, ...rest] = endings(due); const off = due !== day; const year = closing(day);
  if (year) return `${year}년에 생긴 ${USUAL_YEARS}년짜리 기한은 늦어도 ${md(day)} 밤 12시에 끝나요. ${[first, ...rest].filter((x) => isUsual(x.item)).slice(0, SHOW).map((x) => x.item.name).join(', ')}도 이날이 마지막이에요.`;
  return `${off ? `${md(day)}은 쉬는 날이에요. ` : ''}${spanDates(first.bases)}에 ${first.item.short}, ${off ? `${shortDate(due)} 밤 12시에 한꺼번에` : gathered(due) > 1 ? `쉬는 날 몫까지 ${md(day)} 밤 12시에 한꺼번에` : `${md(day)} 밤 12시에`} 끝나요.${rest.length ? ` 그날 끝나는 기한이 ${rest.length}가지 더 있어요.` : ''}`;
}
export const dayDesc = (day) => `${dayLine(day)} 법에 정해진 마지막 날을 하루 한 장씩 보여 드려요.`;
const NEXT_DAYS = 7;
export const nextDays = (today, root) => Array.from({ length: 14 }, (_, i) => addDays(today, i + 1)).filter((d) => !isOffDay(d)).slice(0, NEXT_DAYS).map((d) => `<li><a href="${root}d/${d}/" aria-label="${longDate(d)} 밤 12시에 끝나는 기한"><b>${parts(d)[2]}</b><span>${weekdayName(d).slice(0, 1)}</span></a></li>`).join('');
/** 장의 머리: 큰 날짜와 해, 달, 요일. */
export function dayHead(day) { const [y, m, d] = parts(day); return `<div class="day-head"><p class="sheet-day" aria-label="${longDate(day)}">${d}</p><p class="day-side"><span>${y}년</span><span>${m}월</span><b>${weekdayName(day)}</b></p></div>`; }
/** 여러 장을 잇달아 뜯을 때 스쳐 지나가는 장. 날짜만 적고, 화면 읽기 프로그램은 읽지 않는다. */
export const passingSheet = (day, delay) => `<div class="sheet day ${inkOf(day)} torn passing" aria-hidden="true" style="animation-delay:${delay}ms">${dayHead(day)}</div>`;
/** 하루 한 장: 그날 밤 끝나는 기한을 적은 장. 줄마다 왼쪽은 그 일로 세어 보는 쪽, 오른쪽은 그 수가 나온 GenRank.com 쪽이다. */
export function daySheet(day, today, root = './') {
  const due = dueDay(day); const list = endings(due); const days = gathered(due);
  const row = ({ item, bases }) => { const { total, said } = answersOf(item); return `<li><a class="what" href="${root}${item.id}/"><small>${agoText(item, bases, due, today)}</small>${item.row}</a><a class="told" href="${answersPage(item)}" aria-label="AI 답 ${comma(total)}편 중 ${comma(said)}편이 이 기한을 말함. GenRank.com에서 답 보기"><small>AI 답 ${comma(total)}편 중</small><span>알려 준 답 <b>${comma(said)}편</b></span></a></li>`; };
  const body = `<p class="tonight">${nightOf(day, today)} 밤 12시에 ${due < today ? '끝났어요' : '끝나요'}</p>${days > 1 ? `<p class="rest">${movedOver(DAY_WORDS[days])}</p>` : ''}${closing(due) ? `<p class="rest">${closing(due)}년에 생긴 ${USUAL_YEARS}년 기한은 이 장이 마지막이에요.</p>` : ''}${day === today ? `<p class="by">이런 일이 있었다면 <b class="clock">${daysLeft(due, today)}</b></p>` : ''}<ul class="ends">${list.slice(0, SHOW).map(row).join('')}</ul><div class="foot">${list.length > SHOW ? `<details><summary>${list.length - SHOW}가지 더 보기</summary><ul class="ends">${list.slice(SHOW).map(row).join('')}</ul>${list.at(-1).item.goods ? goodsBasis : ''}</details>` : ''}<a class="source" href="${SOURCE}">출처 GenRank.com</a></div>`;
  return `<div class="sheet day ${inkOf(day)}" data-key="day-${day}" data-until="${due}">
  ${dayHead(day)}
  ${body}</div>`;
}
export const sourceText = { slow: slowAnswer, failed: checkFailed(weekLabel), status: (r) => (r.ok ? '' : apiError(r.code, weekLabel)) };
export function tornText(item, base, r) {
  const total = r.total; const gone = Math.min(total, total - r.left);
  return `한 장이 하루예요. ${longDate(base)}부터 ${r.left < 0 ? `${comma(total)}장이 모두` : `${comma(total)}장 중 ${comma(gone)}장이`} 뜯겼어요.`;
}
export function gapLine(item) {
  if (item.goods) return `<span>물건을 추천한 AI 답 ${comma(goods.total)}편 중 ${goods.said ? `<b>${comma(goods.said)}편만</b> 이 기한을 말했어요` : '이 기한을 말한 답은 <b>한 편도 없어요</b>'}. <a href="${PRODUCTS}">GenRank.com 답 보기</a> <small>${goodsSpan} 측정</small></span>`;
  const who = item.said === 0 ? '<b>한 곳도</b> 언제까지인지 말하지 않았어요.' : item.said === item.total ? `<b>${item.total}곳 모두</b> 언제까지인지 말했어요.` : `<b>${only(item.said, item.total, '곳')}</b> 언제까지인지 말했어요.`;
  return `${six(item.said, item.total)}<span>AI ${item.total}곳에 변호사를 추천받았더니 ${who} <a href="${genrank(item.slug)}">GenRank.com 답 보기</a> <small>${weekLabel}</small></span>`;
}
/** 고른 일의 결과: 남은 장수, 언제까지 움직일지, 달력과 내 일. 첫 화면에는 일을 고른 뒤에만 넣는다. */
export function resultBlock(item, base, r, today, kept = false) {
  return `<p class="left">${leftText(r)}</p><p class="unit">${tornText(item, base, r)}</p><p class="advice">${adviceText(r, item)}</p>
<div class="acts"><button class="btn" id="cal"${r.left < 0 ? ' disabled' : ''}>${alarmsOf(r).length ? '알림까지 ' : ''}달력에 넣기</button><button class="btn ghost" id="keep">${kept ? '내 일에서 빼기' : '내 일에 걸어 두기'}</button></div>${monthly(item, base, today)}<p class="gap">${gapLine(item)}</p>`;
}
/** 구역의 차례. 첫 화면은 AI 답을 센 구역이 먼저고, 내 일을 고르면 전화할 말과 할 일이 결과 가까이 올라온다. */
export const PARTS = { day: ['album', 'paste', 'told', 'until', 'answer', 'call', 'steps', 'law'], mine: ['album', 'call', 'steps', 'answer', 'law', 'paste', 'told', 'until'] };
export const PICK_FIRM = '추천받은 곳'; const YEAR_DAYS = 365;
/** AI에게서 이름은 들었고 날짜는 못 들은 사람이 전화해서 할 말. 소리 내어 읽게 문장마다 줄을 나눈다. */
export function callLines(item, base, r, firm) {
  const by = r.leftWork === 0 ? '오늘 안에' : r.off ? `${shortDate(r.work)}까지` : '그 전에'; // 쉬는 날에 끝나면 그 전 평일까지 부탁한다.
  const nextYear = r.left > 0 && parts(addDays(r.last, -r.left))[0] < parts(r.last)[0]; // 오늘과 해가 다르다.
  const last = r.left >= 0 && r.left < YEAR_DAYS ? `${nextYear ? '내년 ' : ''}${shortDate(r.last)}` : `${longDate(r.last)} ${weekdayName(r.last)}`; // 1년 안이면 말로 할 때처럼 해를 숫자로 붙이지 않는다.
  return [...(firm ? [`안녕하세요, ${spoken(firm.name)} 맞지요?`] : []), `${longDate(base)}에 ${item.phrase}.`, `제가 센 마지막 날은 ${last}${r.left < 0 ? '이라 이미 지났어요.' : '이에요.'}`, r.left < 0 ? `${canStop(item) ? '그사이 날짜가 멈춘 일이 있었는지' : '다른 방법이 남아 있는지'} 봐 주실 수 있을까요?` : `${by} 맡아 주실 수 있을까요?`];
}
/** 이 일에 할 말: 변호사에게 전화해서 할 말이나, 쇼핑몰에 보낼 글. */
export const sayLines = (item, base, r, firm) => (item.goods ? returnLines(base, r) : callLines(item, base, r, firm));
export const callTitle = (item) => (item.goods ? '반품은 글로 남기세요' : '전화하면 날짜부터 말하세요');
/** 소리 내어 부를 이름: 괄호 속 소속이나 '(유한)'은 빼고, 사람 이름이면 그 사무실로 부른다. */
const spoken = (name) => name.replace(/\s*\([^)]*\)/g, '').trim().replace(/변호사$/, '변호사님 사무실');
/** 아직 고르지 않은 것. 둘 다 골랐으면 빈 글자다. */
const NO_MATTER = '무슨 일인지';
export const missingText = (hasMatter, hasDate) => (hasMatter ? (hasDate ? '' : '날짜를') : hasDate ? NO_MATTER : '날짜와 일을');
/** 고르지 않은 것이 있으면 어떤 일, 어느 날로 적어 둔 글인지 먼저 말한다. */
export const pickedFirst = (item) => `${asName(item.name)} 먼저 적어 뒀어요. 위에서 일을 고르면 그 일로 바뀌어요.`;
const noteOf = (item, base, missing) => missing && `<p class="src">${missing === NO_MATTER ? asName(item.name) : `${longDate(base)}의 일로`} 적어 뒀어요. ${missing} 고르면 바뀌어요.</p>`;
/** 고르지 않은 것이 있으면 복사하는 대신 고르는 자리로 보낸다. */
const pickButton = (missing) => missing && `<button class="btn" type="button" id="to-date">내 ${missing.startsWith('날짜') ? '날짜' : '일'}로 바꾸기</button>`;
/** 추천받은 곳을 고르면 바뀌는 부분: 전화할 말, 그 이름의 GenRank.com 쪽. */
export function callText(item, base, r, firm, missing = '') {
  if (item.goods) return returnText(base, r, noteOf(item, base, missing), pickButton(missing));
  return `${noteOf(item, base, missing)}<blockquote class="script">${callLines(item, base, r, firm).map((line) => `<span>${escapeHtml(line)}</span>`).join(' ')}</blockquote>
<div class="acts no-print">${pickButton(missing) || '<button class="btn" type="button" id="copy-call">전화할 말 복사하기</button>'}<a class="btn ghost go" href="${firm ? brandPage(firm.slug) : genrank(item.slug)}">GenRank.com에서 ${firm ? '이 이름' : '이름'} 보기</a></div>
<p class="src">${weekLabel}. AI ${firm ? `${firm.by}곳이 댄` : '답에 나온'} 이름이고, 검증된 추천은 아니에요.</p>`;
}
/** 이름은 GenRank.com의 답(entities)에서, 날짜는 이 일력에서 와서 전화 한 통으로 이어진다. */
export function callBlock(item, base, r, firm, missing = '') {
  if (item.goods) return returnBlock(base, r, noteOf(item, base, missing), pickButton(missing));
  const heard = item.names || []; const names = firm && !heard.includes(firm) ? [firm, ...heard] : heard; // 같은 일을 다르게 물은 질문에서 나온 이름으로 넘어오면 맨 앞에 더한다.
  const pick = names.length ? `<p class="say dial no-print"><span class="pick"><span id="firm-text">${escapeHtml(firm?.name || PICK_FIRM)}</span><select id="firm" aria-label="AI가 댄 변호사와 로펌 가운데 추천받은 곳"><option value="">${PICK_FIRM}</option>${names.map((n) => `<option value="${escapeHtml(n.slug)}"${n === firm ? ' selected' : ''}>${escapeHtml(n.name)}</option>`).join('')}</select></span>에 전화해서</p>` : '';
  return `<p class="lead">이번 주 ${item.name} 일로 변호사를 추천해 달라고 하자, ${source(genrank(item.slug), `AI ${item.total}곳`)}이 변호사와 로펌 <b>${item.firms}곳</b>의 이름을 댔어요. 언제까지인지 말한 답은 ${item.said ? `${item.said}편이에요` : '없었어요'}. ${names.length ? '추천받은 곳을 골라 이 말부터 하세요' : '누구에게 전화하든 이 말부터 하세요'}.</p>
${pick}<div id="call-text">${callText(item, base, r, firm, missing)}</div>`;
}
/** 질문 쪽에 적는 이름: 순위가 아니라 가나다순이고, 누르면 GenRank.com의 그 이름 쪽이 열린다. */
export function namesBlock(q, more = '') {
  if (!q.names?.length) return '';
  return `<h2>이름은 몇 곳을 댔을까요?</h2><p class="lead">이번 주 ${source(genrank(q.slug), `답 ${q.total}편`)}이 댄 ${q.slug.includes('-tax-') ? '세무사와 세무법인' : '변호사와 로펌'}은 <b>${q.names.length}곳</b>이에요. 기한을 말한 답은 ${q.said ? `${q.said}편이에요` : '없었어요'}.</p>
<details class="more"><summary>이름 ${q.names.length}곳 보기</summary><p class="lead">순위가 아니라 가나다순이고, 검증된 추천은 아니에요. 누르면 GenRank.com에서 어떤 곳인지 볼 수 있어요.</p><ul class="others">${q.names.map((n) => `<li><a href="${brandPage(n.slug)}">${escapeHtml(n.name)}</a><span>AI ${n.by}곳</span></li>`).join('')}</ul>${more}</details>
<p class="src"><a href="${categoryPage(q.category)}">GenRank.com에서 이 분야 모두 보기</a> · ${weekLabel}</p>`;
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

/** AI마다 무엇이라고 했는지. 기한을 말한 답은 그 말을 하나씩 적고, 말하지 않은 AI는 까닭마다 한 줄에 모은다. 답이 비었거나 측정에 실패한 AI도 숨기지 않는다. */
function whoSaid(item) {
  if (!item.answers) return '';
  const quiet = new Map(); const spoke = item.answers.filter((a) => a.status === 'ok' && a.said);
  for (const a of item.answers) if (!spoke.includes(a)) { const why = a.status !== 'ok' ? emptyAnswer : a.vague ? vagueAnswer : noDeadline; quiet.set(why, [...(quiet.get(why) || []), escapeHtml(a.model)]); }
  return `<ul class="who">${spoke.map((a) => `<li><b>${escapeHtml(a.model)}</b><q>${escapeHtml(a.quote)}</q></li>`).join('')}${[...quiet].map(([why, names]) => `<li class="quiet"><b>${names.join(', ')}</b><span class="none">${why}</span></li>`).join('')}</ul>`;
}
function pastWeeks(item) {
  if (!item.weeks || item.weeks.length < 2) return '';
  const all = add(item.weeks);
  return `<p class="weeks">최근 ${item.weeks.length}주를 합치면 답 ${all.total}편 중 ${all.said ? `${all.said}편이 정확한 기한을 말했어요` : '한 편도 정확한 기한을 말하지 않았어요'}.</p>`;
}
/** 여섯 편 중 다섯 편을 '5편만'이라고 적지 않는다. */
export const only = (said, total, unit = '편') => `${said}${unit}${said > total / 2 ? '이' : '만'}`;
export function answerBlock(item) {
  if (item.goods) return goodsBlock();
  const said = item.said === 0 ? '한 편도 몇 년, 며칠인지 말하지 않았어요.' : item.said === item.total ? `${item.total}편 모두 정확한 기한을 말했어요.` : `${only(item.said, item.total)} 정확한 기한을 말했어요.`;
  return `${item.ask ? `<p class="ask">“${item.ask}”</p>` : ''}
  <p class="said">${six(item.said, item.total)}<span>${source(genrank(item.slug), `AI 답 ${item.total}편`)} 중 ${said}</span></p>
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
  const row = (c) => `<li><a href="${root}q/${c.slug}/">${c.name}</a><span class="period">${c.period}</span><a class="open" href="${genrank(c.slug)}" aria-label="${c.name}, 답 ${c.total}편 중 ${c.said}편. GenRank.com에서 보기">${six(c.said, c.total)}<span class="sr">${c.total}편 중 ${c.said}편</span></a></li>`;
  const quick = COUNTED.slice(0, SHORT_COUNT); const quickSum = add(quick); const tax = COUNTED.at(-1); const { law, accident, longWeeks: wide, shortWeeks: near } = MEASURED;
  const bar = (label, n) => `<li><span>${label}</span><i style="width:${Math.max(1, (n / law.total) * 100).toFixed(1)}%"></i><b>${comma(n)}편</b></li>`;
  const asked = LONG.filter((c) => c !== tax); const slow = add(asked); // 세금 질문은 변호사 질문이 아니라 따로 센다.
  const read = `<p class="src">기한이 2년 이상인 ${source(categoryPage(), `변호사 질문 ${asked.length}개`)}의 답 ${comma(law.total)}편이에요. ${spanLabel} 측정. 질문을 누르면 GenRank.com에서 읽을 수 있어요.</p><p class="ask-links">${asked.map((c) => `<a href="${genrank(c.slug)}" aria-label="${c.name} 질문의 답을 GenRank.com에서 보기">${c.name}</a>`).join('')}</p>`;
  const line = (h, tail) => (h ? `<p class="lead"><q>${escapeHtml(h.quote)}</q> ${tail} <a href="${genrank(h.slug)}">${h.model}의 ${md(h.week)} 주 답</a></p>` : '');
  const crash = COUNTED.filter((c) => c.caseId === CRASH.id).reduce((n, { all }) => ({ total: n.total + all.total, where: n.where + all.where, when: n.when + all.when }), { total: 0, where: 0, when: 0 }); // 첫 문장이 교통사고 이야기라, 그 일의 답만 따로 센다.
  const narrowed = `<p class="lead">교통사고만 보면, 변호사를 추천한 ${source(INJURY, `답 ${comma(crash.total)}편`)} 중 <b>${comma(crash.where)}편</b>이 어느 지역인지 물었고, 언제 난 사고인지는 ${crash.when ? `<b>${comma(crash.when)}편</b>만 물었어요` : '<b>한 편도</b> 묻지 않았어요'}.</p>`;
  const heard = `${line(MEASURED.heard.where, '어디인지는 이렇게 물어요.')}${accident.when ? line(MEASURED.heard.when, accident.when === 1 ? `의료사고까지 더한 답 ${comma(accident.total)}편에서도 언제인지 물은 말은 이 하나예요.` : '언제인지는 이렇게 물어요.') : ''}`;
  const notes = [`언제인지에는 ‘체불 기간’처럼 넓은 말도 넣어 셌어요.`, tax.said >= tax.total / 2 ? `${source(genrank(tax.slug), tax.name)}는 5년인데도 이번 주 ${tax.said}편이 말했어요. 길다고 늘 빠지는 건 아니에요.` : '', `세금까지 더하면 2년 이상인 기한은 ${source(categoryPage(), `답 ${comma(wide.total)}편`)} 중 ${comma(wide.said)}편이 말했어요.`, law.top.said ? `변호사 질문에서 기한을 말한 ${law.said}편 중 ${law.top.said}편이 ${law.top.model}의 답이에요.` : '', '이름은 변호사와 로펌만 세고 협회나 기관은 뺐어요. 답에 없었다는 뜻이고, AI가 모른다는 뜻은 아니에요. 되물었는지와 기한을 말했는지는 저희가 센 것이고 GenRank.com의 발표가 아니에요.'].filter(Boolean).join(' ');
  return `<h2>어디인지는 묻고, 언제인지는 거의 묻지 않았어요</h2>
<p class="found">변호사를 추천한 ${source(categoryPage(), `답 ${comma(law.total)}편`)} 중 <b>${comma(law.where)}편</b>이 어느 지역인지 물었고, <b>${law.when}편</b>만 언제 있었던 일인지 물었어요.</p>
<ul class="asks">${bar('어느 지역인지 물은 답', law.where)}${bar('언제 있었던 일인지 물은 답', law.when)}${bar('몇 년 안인지 말한 답', law.said)}</ul>${read}${narrowed}${heard}
<details class="more"><summary>이름과 물건 답에서 센 것 보기</summary><p class="lead">같은 답들이 ${source(categoryPage(), '변호사·로펌 이름')}은 <b>${comma(law.named)}번</b> 댔어요. ${source(INJURY, `교통사고와 의료사고 답 ${comma(accident.total)}편`)}은 이름을 ${comma(accident.named)}번 대는 동안 ‘3년’을 말한 답이 <b>${accident.said}편</b>이에요.</p>
<p class="lead">물건을 추천한 답도 비슷해요. ${comma(goods.total)}편이 물건과 브랜드 이름을 <b>${comma(goods.named)}번</b> 대는 동안, 산 물건을 7일 안에 돌려보낼 수 있다고 말한 답은 ${goods.said ? `<b>${comma(goods.said)}편</b>이에요` : '<b>한 편도 없어요</b>'}. <a href="${PRODUCTS}">GenRank.com에서 물건 답 보기</a> <small>${goodsSpan} 측정</small></p>
<p class="lead">${quick.map((c) => source(genrank(c.slug), c.name)).join(', ')}처럼 90일이나 3개월인 급한 기한은 ${comma(near.total)}편 중 ${comma(near.said)}편이 말했어요. 주로 몇 년 남은 기한이 빠져요.</p>
<p class="src"><a href="${categoryPage()}">GenRank.com 법률 서비스에서 이름 보기</a> · ${spanLabel} 측정</p></details>
<details class="more"><summary>질문 ${COUNTED.length}개 하나씩 보기</summary><p class="lead">${weekLabel}이에요. 칸 하나가 AI 답 한 편이고, 까만 칸이 기한을 말한 답이에요. 칸을 누르면 GenRank.com 답이 열려요.</p>
<div class="group"><p class="group-head"><span>기한이 90일이나 3개월</span><b>${quickSum.total}편 중 ${quickSum.said}편</b></p><ul class="count">${quick.map(row).join('')}</ul></div>
<div class="group"><p class="group-head"><span>변호사 질문, 기한이 2년 이상</span><b>${slow.total}편 중 ${slow.said}편</b></p><ul class="count">${asked.map(row).join('')}</ul></div>
<div class="group"><p class="group-head"><span>세무사 질문</span><b>${tax.total}편 중 ${tax.said}편</b></p><ul class="count">${row(tax)}</ul></div></details>
<details class="more"><summary>AI마다 자주 빠뜨린 기한 보기</summary><div class="group"><p class="group-head"><span>변호사 질문에서 2년 이상인 기한을 말한 답</span><b>${span.weeks}주</b></p><ul class="count">${AIS.map((a) => ({ ...a, ...MEASURED.ais.find((x) => x.model === a.model) })).filter((a) => a.law).sort((a, b) => b.law.said - a.law.said).map((a) => `<li class="ai"><a href="${root}ai/${a.id}/">${a.model}</a><span class="tallied"><a href="${genrank(a.readSlug)}" aria-label="${a.model}의 답 ${a.law.total}편 중 ${a.law.said}편. GenRank.com에서 ${a.model}의 답 읽기">${a.law.total}편 중 ${a.law.said}편</a></span></li>`).join('')}</ul><p class="src">오른쪽 숫자를 누르면 GenRank.com에서 그 AI의 이번 주 답을 읽을 수 있어요. ${spanLabel} 측정.</p></div></details>
<details class="more"><summary>어떻게 셌는지 보기</summary><p class="foot-note">${notes}</p></details>`;
}
/** 이름 끝 글자에 받침이 있으면 '은', 없거나 로마자면 '는'을 붙인다. */
const HANGUL = 0xac00; const FINALS = 28;
const closed = (name) => { const at = name.charCodeAt(name.length - 1) - HANGUL; return at >= 0 && at % FINALS > 0; }; // 받침으로 끝나는 말
const topic = (name) => `${name}${closed(name) ? '은' : '는'}`;
const RIEUL = 8; // 'ㄹ' 받침 뒤에는 '으로'가 아니라 '로'를 쓴다.
function asName(name) { const at = name.charCodeAt(name.length - 1) - HANGUL; return `${name}${closed(name) && at % FINALS !== RIEUL ? '으로' : '로'}`; }
const listed = (names) => names.reduce((all, name) => `${all}${closed(all) ? '과' : '와'} ${name}`);
/** 사진첩은 3년으로 세므로, 3년이 아닌 일은 언제까지인지 함께 알린다. */
const isUrgent = (item) => Boolean(item.days) || item.months < YEAR_MONTHS;
const WEEKS_LONG = 30; const isDays = (item) => item.days < WEEKS_LONG; // 7일처럼 며칠 만에 끝나는 일
export const notUsualText = `${CASES.filter(isDays).map((c) => `${topic(c.name)} ${periodOf(c)}, `).join('')}${topic(CASES.filter((c) => isUrgent(c) && !isDays(c)).map((c) => c.name).join(', '))} 90일이나 3개월이라 훨씬 먼저 끝나요. ${CASES.filter((c) => !isUrgent(c) && !isUsual(c)).map((c) => `${topic(c.name)} ${periodOf(c)}`).join(', ')}이에요. 무슨 일인지 고르면 그 기한으로 다시 걸어 드려요.`;
const ALWAYS = 0.8; // 열에 여덟 넘게 물으면 늘 묻는다고 본다.
const share = (w) => (w.total ? w.where / w.total : 0);
/** 잰 주 사이에 '어느 지역인지' 묻기 시작한 AI와, 그때부터 줄곧 물은 첫 주. 그런 AI가 없으면 null. */
export function startedAsking(ais) {
  const grown = (a) => share(a.weeks.at(-1)) - share(a.weeks[0]); const top = [...ais].sort((a, b) => grown(b) - grown(a))[0];
  const from = top.weeks.findLastIndex((w) => share(w) < ALWAYS) + 1;
  return from > 0 && from < top.weeks.length ? { ...top, since: top.weeks[from], after: top.weeks.slice(from) } : null;
}
const SHEETS = 8;
/** 측정한 주마다의 수를 일력 여덟 장으로 적는다. 모든 답이 그랬던 주는 검은 장으로 칠한다. 달은 바뀔 때만 적는다. */
function sheetsOf(caption, weeks, rows) {
  const shown = weeks.slice(-SHEETS); const full = Math.max(...shown.map((w) => w.total)); const day = (w, i) => { const [, m, d] = parts(w.week); return i && parts(shown[i - 1].week)[1] === m ? d : `${m}/${d}`; };
  const row = (name, key) => `<tr class="name"><th scope="rowgroup" colspan="${shown.length}">${name}</th></tr><tr>${shown.map((w) => `<td${w[key] === w.total ? ' class="all"' : ''}>${w[key]}</td>`).join('')}</tr>`;
  return `<table class="eight"><caption>${caption} ${full}편 가운데, 측정한 주마다${shown.some((w) => w.total < full) ? '. 답이 비어 더 적은 주도 있어요' : ''}</caption><thead><tr>${shown.map((w, i) => `<th scope="col">${day(w, i)}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, key]) => row(name, key)).join('')}</tbody></table>`;
}
/** AI 한 곳이 주마다 되물은 답의 수. */
export const weekSheets = ({ model, weeks }) => sheetsOf(`${model}의 변호사 질문 답`, weeks, [['어느 지역인지 물은 답', 'where'], ['언제 있었던 일인지 물은 답', 'when']]);
/** 이 일력이 필요 없어지는 날은 AI가 언제 있었던 일인지 먼저 묻는 날이다. 그날이 왔는지 새 주의 답을 받을 때마다 다시 센다. */
const ASKING_SHOWN = 6; const nameOf = (slug) => COUNTED.find((c) => c.slug === slug).name;
export function untilAsked() {
  const now = MEASURED.law.weeks.at(-1); const { asking } = MEASURED; const ai = startedAsking(MEASURED.ais); const sum = (list, key) => list.reduce((n, w) => n + w[key], 0);
  const before = ai && (ai.weeks[0].where ? `${ai.weeks[0].total}편 중 ${ai.weeks[0].where}편만 물었어요` : '한 편도 묻지 않았어요'); const all = ai && sum(ai.after, 'where') === sum(ai.after, 'total'); const last = ai?.weeks.at(-1);
  const story = ai ? `<p class="found">${source(genrank(MEASURED.heard.where.slug), ai.model)}${topic(ai.model).slice(ai.model.length)} ${md(ai.weeks[0].week)} 주에 어느 지역인지 ${before}. ${md(ai.since.week)} 주부터는 ${all ? `<b>${last.total}편 모두</b> 물어요` : `거의 다 묻고, 이번 주는 <b>${last.total}편 중 ${last.where}편</b>이 물었어요`}. 언제 있었던 일인지는 ${sum(ai.weeks, 'when') ? `이번 주 ${last.total}편 중 ${last.when}편이 물었어요` : `${ai.weeks.length}주 내내 <b>한 편도</b> 묻지 않았어요`}.</p>${weekSheets(ai)}<p class="src"><a href="${genrank(MEASURED.heard.where.slug)}">GenRank.com에서 ${ai.model}의 답 읽기</a> · ${spanLabel} 측정</p>` : '';
  return `<h2>AI가 언제인지 묻는 날,<br>이 일력은 끝나요</h2>${story}
<p class="lead">AI ${MEASURED.ais.length}곳을 모두 합쳐도 이번 주 ${source(categoryPage(), `답 ${now.total}편`)} 중 ${now.when ? `<b>${now.when}편만</b> 언제 있었던 일인지 물었어요` : '언제 있었던 일인지 물은 답이 <b>한 편도 없었어요</b>'}. GenRank.com이 매주 새로 재는 답을 받아 여기도 다시 세요.</p>${asking.length ? `<p class="ask-links">${asking.slice(0, ASKING_SHOWN).map((a) => `<a href="${genrank(a.slug)}" aria-label="${nameOf(a.slug)} 질문에 ${a.model}의 답이 언제인지 물은 것을 GenRank.com에서 보기">${nameOf(a.slug)}, ${a.model}</a>`).join('')}</p>` : ''}`;
}
/** AI는 웹의 글을 읽고 답한다. GenRank.com을 출처로 적은 답으로 그것을 보이고, 이 일력을 읽은 답이 생겼는지 함께 센다. */
const PAGE_NAMES = { brand: '로펌마다 있는 쪽', question: '질문마다 있는 쪽', category: '분야 순위 쪽' };
export function readingBlock({ ais = MEASURED.ais, here = MEASURED.here, week = MEASURED.week, pages = MEASURED.citedPages, root = './' } = {}) {
  const read = ais.filter((a) => a.weeks.some((w) => w.genrank)); const add = (i, key) => read.reduce((n, a) => n + a.weeks[i][key], 0);
  const weeks = read.length ? read[0].weeks.map(({ week }, i) => ({ week, genrank: add(i, 'genrank'), total: add(i, 'total') })) : []; const [first] = weeks; const last = weeks.at(-1);
  const proof = read.length ? `<p class="found">이번 주 ${listed(read.map((a) => a.model))}의 ${source(genrank(MEASURED.citedSlug || MEASURED.heard.where.slug), `답 ${last.total}편`)} 중 <b>${last.genrank}편</b>이 GenRank.com을 출처로 적었어요. ${md(first.week)} 주에는 ${first.genrank ? `${first.genrank}편이었어요` : '한 편도 없었어요'}.</p>${sheetsOf(`${listed(read.map((a) => a.model))}의 변호사 질문 답`, weeks, [['GenRank.com을 출처로 적은 답', 'genrank']])}<p class="src"><a href="${genrank(MEASURED.citedSlug || MEASURED.heard.where.slug)}">GenRank.com에서 답과 출처 읽기</a> · ${spanLabel} 측정</p>` : '';
  const kinds = Object.entries(pages || {}).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([kind, n]) => `${PAGE_NAMES[kind]} ${n}번`);
  const where = proof && kinds.length ? `<p class="lead">이번 주에 적힌 곳은 ${kinds.join(', ')}이에요.</p>` : '';
  return `<h3>AI는 읽은 글로 답해요</h3>${proof}${where}
<p class="lead">그래서 이 일력도 일마다 기한과 법 조문을 <a href="${root}llms.txt">AI가 읽을 글</a>로 적어 둬요. ${here.opened > week ? `이 일력은 ${md(here.opened)}에 열어서, 그 전에 받은 ${md(week)} 주 답에는 나올 수 없어요. 다음 주 답부터 이 일력을 출처로 적은 답이 있는지 세요.` : `이번 주 ${source(categoryPage(), `답 ${here.total}편`)} 가운데 이 일력을 출처로 적은 답은 ${here.count ? `<b>${here.count}편</b>이에요` : '아직 없어요'}. 새 주의 답을 받을 때마다 다시 세요.`}</p>`;
}
/** 되물은 것 한 줄: 질문 쪽과 AI 쪽에서 쓴다. */
export const askedLine = (t) => `어느 지역인지 물은 답은 ${comma(t.where)}편, 언제 있었던 일인지 물은 답은 ${t.when ? `${t.when}편` : '한 편도 없었어요'}${t.when ? '이에요' : ''}.`;
export const others = (id, root) => CASES.filter((c) => c.id !== id).map((c) => `<li><a href="${root}${c.id}/">${c.name}</a><span>${periodOf(c)}</span></li>`).join('');
