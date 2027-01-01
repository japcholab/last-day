// 첫 화면의 사진 석 장과, 사진이 가리키는 장. 사진을 누르면 일력이 그 권리가 끝나는 날까지 뜯겨 나가고, 그 장에 AI마다 이 기한을 말했는지가 적힌다.
// 날짜는 법으로 세고, 말했는지는 GenRank.com API 답에서 센다.
import { AIS } from './ais.js';
import { PARCEL_SAMPLES, SAMPLES, takenOn, THREE_YEARS } from './album.js';
import { CASES } from './cases.js';
import { comma, isOffDay, longDate, nextWorkingDay, periodOf, shortDate, solve } from './core.js';
import { addDays } from './dates.js';
import { goodsSpan } from './goods.js';
import { categoryPage, escapeHtml, genrank, PRODUCTS } from './links.js';
import { MEASURED } from './measured.js';
import { stampSvg } from './stamp.js';
import { albumTold, dayHead, heardLine, inkOf, source, spanLabel, weekLabel } from './view.js';

const [CRASH, PAYSLIP] = SAMPLES; const [PARCEL] = PARCEL_SAMPLES;
/** ahead: 며칠 뒤에 끝나는 사진인지. 변호사를 찾는 일을 앞에 두고, 물건은 맨 뒤에 둔다. */
const SHOTS = [{ id: 'traffic', ahead: 26, ...CRASH }, { id: 'wage', ahead: 9, ...PAYSLIP }, { id: 'parcel', ahead: 2, ...PARCEL }];
const LATER = 14; const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** 석 장이 언제 찍은 사진인지. 쉬는 날에 끝나면 기한이 다음 평일로 넘어가 설명이 길어지므로, 평일에 끝나는 날로 맞춘다. */
export const stripPhotos = (today) => SHOTS.map(({ id, ahead, label, art }) => {
  const item = CASES.find((c) => c.id === id); const tries = [...range(ahead, item.days || ahead + LATER), ...range(1, ahead - 1)].map((n) => takenOn(addDays(today, n), item));
  const fits = (day) => { const { last, left } = solve(item, day, today); return left > 0 && !isOffDay(last); };
  return { item, label, art, day: tries.find(fits) ?? tries[0] };
});
export const stripButtons = (today) => stripPhotos(today).map(({ item, label, art, day }) => { const r = solve(item, day, today); return `<li><button type="button" data-shot="${item.id}" aria-pressed="false" aria-label="${longDate(day)}에 찍은 사진, ${label}. 누르면 일력 ${comma(r.left)}장이 뜯겨 ${longDate(r.last)}에 멈춰요">${art}${stampSvg(day, 'taken')}${stampSvg(r.last, 'last')}<b>${label}</b></button></li>`; }).join('');

const night = (r) => (r.left < 0 ? '이미 끝났어요' : r.left ? '이날 밤 12시에 끝나요' : '오늘 밤 12시에 끝나요');
const torn = (r) => (r.left > 0 ? `<p class="rest">오늘부터 <b>${comma(r.left)}장</b>을 뜯었어요.${r.off && isOffDay(r.last) ? ` 쉬는 날이라 법은 ${shortDate(nextWorkingDay(r.last))}까지 봐 줘요.` : ''}</p>` : '');
/** 답이 있는 GenRank.com 쪽과 그 답을 언제 쟀는지. 달과 날은 줄이 갈리지 않게 붙인다. */
const foot = (url, when) => `<a class="source" href="${url}">출처 GenRank.com, ${when.replace(/월 (?=\d)/g, '월\u00a0')}</a>`;
const page = (key, r, body) => `<div class="sheet day ${inkOf(r.last)}" data-key="photo-${key}">
  ${dayHead(r.last)}
  <p class="tonight">${night(r)}</p>${torn(r)}${body}</div>`;
const NO_ANSWER = '빈 답'; // 답이 비었던 것은 기한을 빠뜨린 것이 아니라서 빨갛게 적지 않는다.
/** AI마다 이 기한을 말했는지. 누르면 GenRank.com에서 그 답이 열린다. */
const marks = (list, url) => `<ul class="marks">${list.map(([model, said, mark]) => `<li><a href="${url}" aria-label="${escapeHtml(model)}, 이 기한 ${mark}. GenRank.com에서 답 보기"><small>${escapeHtml(model)}</small><b${said ? ' class="told-it"' : mark === NO_ANSWER ? ' class="no-answer"' : ''}>${mark}</b></a></li>`).join('')}</ul>`;
/** 이름은 몇 곳을 댔고, 기한은 몇 곳이 말했는지. */
function namedButSaid({ slug, firms, said, total }) {
  if (!total) return `이 일로 변호사를 추천해 달라고 물은 이번 주 ${source(genrank(slug), 'AI 답')}이 모두 비어 있었어요.`;
  const ais = source(genrank(slug), `AI ${total}곳`); if (!firms) return `이 일로 변호사를 추천해 달라고 한 ${ais} 중 이 기한을 말한 곳은 ${said ? `<b>${said}곳</b>이에요` : '<b>없어요</b>'}.`;
  const named = `이 일로 ${ais}이 변호사와 로펌 <b>${firms}곳</b>을 추천했`;
  if (!said) return `${named}지만, 이 기한은 <b>한 곳도</b> 말하지 않았어요.`;
  if (said === total) return `${named}고, 이 기한도 모두 말했어요.`;
  return said > total / 2 ? `${named}고, 이 기한은 <b>${said}곳</b>이 말했어요.` : `${named}지만, 이 기한을 말한 곳은 <b>${said}곳</b>뿐이에요.`;
}
/** 걸어 둔 사진을 눌렀을 때의 장. */
export function photoSheet({ item, day }, today) {
  const r = solve(item, day, today); const why = `<p class="why"><b>${longDate(day)}</b>에 찍은 사진이라면, ${periodOf(item)}째인 이날이 ${item.right}이에요.</p>`;
  const told = item.goods ? `<p class="told-by">${heardLine(item).replace(/AI 답 [\d,]+편/, (words) => source(PRODUCTS, words))}.</p>${marks(AIS.flatMap(({ model }) => MEASURED.goods.ais.filter((a) => a.model === model)).map((a) => [a.model, a.said, a.said ? `${comma(a.said)}편` : '없음']), PRODUCTS)}${foot(PRODUCTS, `${goodsSpan} 측정`)}`
    : `<p class="told-by">${namedButSaid(item)}</p>${marks(item.answers.map((a) => [a.model, a.said, a.status !== 'ok' ? NO_ANSWER : a.said ? '말함' : '없음']), genrank(item.slug))}${foot(genrank(item.slug), weekLabel)}`;
  return page(`${item.id}-${day}`, r, why + told);
}
/** 내 사진 한 장을 골랐을 때의 장. 사진만으로는 무슨 일인지 모르므로 3년으로 세고, 여기에서 바로 고르게 한다. */
export function ownSheet(day, today) {
  const r = solve(THREE_YEARS, day, today); const since = r.left < 0 ? `3년 기한이면 ${comma(-r.left)}일 전에 끝났어요.` : '3년째예요.';
  return page(`own-${day}`, r, `<p class="why">사진을 찍은 <b>${longDate(day)}</b>부터 ${since}</p>
  <p class="say dial"><span class="pick"><span>무슨 일이었나요?</span><select id="photo-case" aria-label="사진을 찍은 날 무슨 일이 있었나요"><option value="">무슨 일이었나요?</option>${CASES.map((c) => `<option value="${c.id}">${c.phrase} (${periodOf(c)})</option>`).join('')}</select></span></p>
  <p class="told-by">${albumTold().replace(/ <small>.*<\/small>/, '')}</p>${foot(categoryPage(), `${spanLabel} 측정`)}`);
}
