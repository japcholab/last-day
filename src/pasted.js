// 붙여 넣은 AI 답을 읽는다: 무슨 일인지, 기한을 말했는지, 누구를 추천했는지. 글은 기기 밖으로 나가지 않는다.
import { CASES, fromOf, namesFor } from './cases.js';
import { findDeadlineTalk, findExactDeadline, longDate, periodOf, solve } from './core.js';
import { escapeHtml } from './links.js';
import { LENGTHS } from './questions.js';
import { findReturnTalk } from './return-talk.js';
import { unknownPaste } from './states.js';

/** 일마다 AI 답에 나오는 말. 받아 둔 답으로 잰 값은 docs/pasted.md에 있다. */
const WORDS = {
  parcel: /제품|모델|브랜드|가격|가성비|\d\s?(만\s?)?원|구매|반품|교환|배송|시리즈|라인업|디자인|사이즈|용량|무게|소재|착용|판매|선물/g,
  wage: /임금\s?체불|체불|통상\s?임금|밀린\s?(월급|임금)|퇴직금/g, premium: /권리금/g, medical: /의료\s?(사고|과실|분쟁|소송|전문)/g, traffic: /교통\s?사고/g,
  divorce: /재산\s?분할|이혼/g, affair: /상간|외도|불륜|부정\s?행위/g, insurance: /보험금|보험\s?(분쟁|소송)/g, dismissal: /해고/g,
  inherit: /상속\s?(포기|채무|재산|인|개시)|한정\s?승인/g, deposit: /전세|보증금/g, industrial: /산재|산업\s?재해/g, school: /학교\s?폭력|학폭/g,
};
const LAWYER = /변호사|법무법인|법률사무소|로펌|소송/; // 변호사를 추천한 답에도 가격이나 구매 같은 말은 나온다. 이 말이 있으면 물건 답이 아니다.
const timesOf = (item, text) => (item.goods && LAWYER.test(text) ? 0 : (text.match(WORDS[item.id]) || []).length);
/** 답에 가장 자주 나온 일. 하나도 없거나 두 일이 똑같이 나오면 짐작하지 않는다. */
export function matterOf(text) {
  const [first, second] = CASES.map((item) => ({ item, times: timesOf(item, text) })).sort((a, b) => b.times - a.times);
  return first.times > second.times ? first.item : null;
}
const packed = (text) => text.replace(/김앤장/g, '김장').replace(/[\s·*]+/g, ''); const bare = (text) => packed(text.replace(/\([^)]*\)/g, '')); const SHORTEST = 4; // 세 글자 이하인 이름은 다른 낱말 속에서도 나온다.
const OFFICE = /법무법인|법률사무소|로펌|변호사/; // 이 말이 없는 이름('보상과배상')은 '보상과 배상' 같은 보통 말과 헷갈리지 않게 적힌 그대로만 찾는다.
/** 이번 주 이 일에 AI가 댄 이름(GenRank.com 답의 entities) 가운데 붙여 넣은 답에도 적힌 곳. */
export function firmsInText(text, item) {
  const body = `${bare(text)}|${packed(text.replace(/[()]/g, '|'))}`; // '법무법인(유한) 대륜'은 괄호를 빼고, '정재완 변호사(법무법인 강호)'의 로펌은 괄호 안에서 찾는다.
  const found = namesFor(item).filter((n) => bare(n.name).length >= SHORTEST && (OFFICE.test(n.name) ? body.includes(bare(n.name)) : text.includes(n.name)));
  return [...new Map(found.map((n) => [bare(n.name), n])).values()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
}
/** exact: 기한을 말한 문장. vague: 기한이나 반품 이야기는 있지만 며칠, 몇 년인지는 없다. */
const deadlineIn = (text, lengths) => { const [exact] = findExactDeadline(text, lengths); return { exact, vague: !exact && findDeadlineTalk(text).length > 0 }; };
const returnIn = (text) => { const { talk, said } = findReturnTalk(text); return { exact: said, vague: !said && Boolean(talk) }; };
/** picked: 화면에서 고른 일과 날짜. 답의 일이 고른 일과 다르면 고른 날짜는 쓰지 않는다. item: 잘못 읽었을 때 직접 바꾼 일. */
export function readPasted(text, picked, today, item = matterOf(text) || picked.item) {
  if (!item) return null;
  const dated = Boolean(picked.base) && item === picked.item; const last = dated && longDate(solve(item, picked.base, today).last); const { exact, vague } = item.goods ? returnIn(text) : deadlineIn(text, LENGTHS[item.slug]);
  const line = dated ? `${item.name}(${longDate(picked.base)})의 마지막 날은 ${last}이다(${item.law}).` : `${item.name}의 기한은 ${fromOf(item)}부터 ${periodOf(item)}이다(${item.law}).`;
  return { item, dated, last, exact, vague, line, firms: firmsInText(text, item) };
}
/** 무슨 일로 읽었는지 적은 말을 누르면 다른 일로 바꿀 수 있다. */
const matterPick = (item) => `<span class="pick"><span>${item ? item.name : '무슨 일이었나요?'}</span><select id="slip-case" aria-label="이 답이 다룬 일">${item ? '' : '<option value="">무슨 일이었나요?</option>'}${CASES.map((c) => `<option value="${c.id}"${c === item ? ' selected' : ''}>${c.name}</option>`).join('')}</select></span>`;
/** 읽은 결과를 적은 쪽지: 무슨 일인지, 기한이 있는지, 끼워 둘 한 줄, 전화할 곳. */
export function slipOf(found) {
  if (!found) return `<p>${unknownPaste}</p><p class="say dial">${matterPick(null)}</p>`;
  const { item, dated, last, exact, vague, line, firms } = found;
  const verdict = exact ? `<b>기한이 있어요.</b>${dated ? ` 내 날짜로 세면 ${last}이에요.` : ''}` : `<b>${!vague ? '이 답에는 마지막 날이 없어요.' : item.goods ? '반품 이야기는 있지만 며칠 안인지는 없어요.' : '기한이 있다고만 했어요.'}</b> 이 한 줄을 끼워 두세요.`;
  const calls = firms.length ? `<p class="lead">이 답이 추천한 곳을 누르면 전화할 말이 나와요.</p><div class="flips">${firms.map((n) => `<button type="button" class="line" data-firm="${escapeHtml(n.slug)}">${escapeHtml(n.name)}</button>`).join('')}</div>` : '';
  return `<p class="say dial">${matterPick(item)} 이야기네요</p><p class="lead">${verdict}</p><blockquote>${escapeHtml(exact || line)}</blockquote>${exact ? '' : '<button type="button" class="line" id="copy">이 한 줄 복사하기</button>'}${calls}${dated ? '' : '<button type="button" class="btn" id="count-mine">내 마지막 날 세기</button>'}`;
}
