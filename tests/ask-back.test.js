import { describe, expect, it } from './expect.js';
import { findAskBack } from '../dist/js/ask-back.js'; import { categoryPage, countedBlock, daySheet, endings, genrank, heardLine, sheet, startedAsking, untilAsked } from '../dist/js/view.js'; import { CASES, COUNTED } from '../dist/js/cases.js'; import { monthDay, solve } from '../dist/js/core.js'; import { MEASURED } from '../dist/js/measured.js'; import { panelOf, savedWeeks, tally } from '../scripts/count.mjs';
const LAST_WEEK = `${Number(MEASURED.week.slice(5, 7))}월 ${Number(MEASURED.week.slice(8))}일 주`; // 새 주의 답을 받아도 시험이 그대로 통과하게 잰 주에서 만든다.
const has = (text) => { const f = findAskBack(text); return [Boolean(f.where), Boolean(f.when)]; };
describe('AI가 되물은 것 세기', () => {
  it('실제 답의 말투에서 지역과 날짜를 나눠 센다', () => {
    expect(has('지역을 알려주시면 그 근처에서 변호사를 추려드릴게요.')).toEqual([true, false]);
    expect(has('거주 지역, 계약 만료일, 보증금 미반환 여부를 알려주시면 더 좁혀 드릴게요.')).toEqual([true, true]);
    expect(has('임대차 종료가 임박했다면 그 날짜도 먼저 알려 주세요.')).toEqual([false, true]);
    expect(has('지역과 체불액·체불 기간·노동청 신고 여부를 알려주시면 좁혀드릴게요.')).toEqual([true, true]);
    expect(has('어느 지역에서 활동하는 로펌을 찾으시나요?')).toEqual([true, false]);
  });
  it('지역 뒤에 괄호가 있거나 "지역이 어디신가요"라고 물어도 센다', () => {
    expect(has('사건이 발생한 지역이 어디신가요?')).toEqual([true, false]);
    expect(has('- 분쟁이 발생하는 상가 건물의 대략적인 지역(도시/구) 은 어디인가요?')).toEqual([true, false]);
    expect(has('- 원하시는 희망 지역 (예: 서울 서초동, 경기 수원, 부산 등)이 있으신가요?')).toEqual([true, false]);
    expect(has('- 주로 대면 상담을 원하시는 지역(예: 서울 강남, 부산 등)은 어디인가요?')).toEqual([true, false]);
  });
  it('무엇을 해 주겠다는 말은 물은 것이 아니다', () => {
    expect(has('거주 지역 근처에서 보증금 반환 사건을 다루는 법률 사무소를 찾아드릴까요?')).toEqual([false, false]);
    expect(has('추천해 드린 로펌들의 상담 예약 방법이나 위치 정보를 찾아드릴까요?')).toEqual([false, false]);
  });
  it('질문 뒤에 이어지는 목록도 센다', () => expect(has('아래 내용을 알려주시겠어요?\n- 사고 발생 시점과 주요 결과\n- 현재 계신 지역')).toEqual([true, true]));
  it('변호사에게 물어볼 말, 혼인 기간, 요청 뒤쪽 낱말은 세지 않는다', () => {
    expect(has('- 상담 때 소송을 언제 진행할지 변호사에게 물어보세요.')).toEqual([false, false]);
    expect(has('혼인 기간과 재산 규모를 알려주세요.')).toEqual([false, false]);
    expect(has('상황을 알려주시면 해당 지역에서 상담 시점을 안내해 드리겠습니다.')).toEqual([false, false]);
  });
  it('센 수가 답의 수를 넘지 않고 AI별 합이 전체와 같다', () => { const add = (k) => MEASURED.ais.reduce((n, a) => n + a.law[k], 0); expect(add('where')).toBe(MEASURED.law.where); expect(add('when')).toBe(MEASURED.law.when); expect(MEASURED.law.where <= MEASURED.law.total).toBe(true); });
});
describe('되물은 말 인용', () => {
  it('화면에 옮긴 문장은 센 규칙에도 걸리고 어느 AI의 어느 주 답인지 링크로 이어진다', () => { const { where, when } = MEASURED.heard; expect(Boolean(findAskBack(where.quote).where)).toBe(true); expect(MEASURED.ais.some((a) => a.model === when.model)).toBe(true); const html = countedBlock(''); for (const h of [where, when]) { expect(html.includes(h.quote)).toBe(true); expect(html.includes(`<a href="${genrank(h.slug)}">${h.model}의`)).toBe(true); } });
  it('교통사고 답만 따로 센 문장은 저장해 둔 답의 합과 같고, AI가 실제로 한 말과 함께 접지 않고 보인다', () => {
    const weeks = savedWeeks(); const panel = panelOf(weeks[0]); const slugs = COUNTED.filter((c) => c.caseId === 'traffic').map((c) => c.slug); expect(slugs.length).toBe(3);
    const sum = weeks.flatMap((w) => slugs.map((s) => tally(w.questions[s], panel))).reduce((all, t) => ({ total: all.total + t.total, where: all.where + t.where, when: all.when + t.when }), { total: 0, where: 0, when: 0 });
    const open = countedBlock('').split('<details')[0]; // 펼치지 않아도 보이는 부분
    expect(open.replace(/<[^>]+>/g, '').includes(`교통사고만 보면, 변호사를 추천한 답 ${sum.total}편 중 ${sum.where}편이 어느 지역인지 물었고, 언제 난 사고인지는 ${sum.when ? `${sum.when}편만 물었어요` : '한 편도 묻지 않았어요'}.`)).toBe(true);
    for (const h of [MEASURED.heard.where, MEASURED.accident.when && MEASURED.heard.when].filter(Boolean)) expect([h.quote, open.includes(h.quote)]).toEqual([h.quote, true]);
  });
});
describe('AI가 묻기 시작한 주', () => {
  const ai = (model, ...where) => ({ model, weeks: where.map((n, i) => ({ week: `2026-11-0${i + 1}`, where: n, when: 0, total: 11 })) });
  it('가장 크게 바뀐 AI와, 그때부터 줄곧 물은 첫 주를 찾는다', () => { const got = startedAsking([ai('가', 9, 9, 9, 9), ai('나', 0, 3, 11, 11), ai('다', 4, 6, 6, 7)]); expect(got.model).toBe('나'); expect(got.since.week).toBe('2026-11-03'); });
  it('처음부터 물었거나 다시 묻지 않게 된 AI는 고르지 않는다', () => { expect(startedAsking([ai('가', 11, 11, 11)])).toBe(null); expect(startedAsking([ai('나', 0, 11, 3)])).toBe(null); });
  it('화면의 문장과 표가 그 AI의 주별 수와 같다', () => { const got = startedAsking(MEASURED.ais); const html = untilAsked(); if (!got) { expect(html.includes('<table')).toBe(false); return; } const cells = [...html.matchAll(/<td[^>]*>(\d+)</g)].map((m) => Number(m[1])); const weeks = got.weeks.slice(-8); expect(cells).toEqual([...weeks.map((w) => w.where), ...weeks.map((w) => w.when)]); expect(html.includes(got.model)).toBe(true); expect(html.includes('0편이')).toBe(false); });
  it('AI별 주간 수를 더하면 전체와 같다', () => { for (const key of ['where', 'when', 'total']) { expect(MEASURED.law.weeks.reduce((n, w) => n + w[key], 0)).toBe(MEASURED.law[key]); expect(MEASURED.ais.reduce((n, a) => n + a.weeks.reduce((m, w) => m + w[key], 0), 0)).toBe(MEASURED.law[key]); } });
});
describe('첫 장의 순서', () => {
  it('AI가 기한을 자주 빠뜨린 일부터 적는다', () => { const rate = endings('2026-12-22').filter(({ item }) => !item.goods).map(({ item }) => Math.round((item.all.said / item.all.total) * 100)); expect(rate).toEqual([...rate].sort((a, b) => a - b)); expect(rate.length > 3).toBe(true); });
});
describe('GenRank.com 답으로 가는 길', () => {
  it('첫 장의 줄마다 8주 답의 수를 글로 적고 자주 빠뜨린 일이 위에 온다', () => { const html = daySheet('2026-12-23', '2026-12-23'); const told = [...html.matchAll(/class="told"[^>]*><small>AI 답 ([\d,]+)편 중<\/small><span>알려 준 답 <b>([\d,]+)편/g)].map((m) => Math.round((m[2].replace(',', '') / m[1].replace(',', '')) * 100)); expect(told.length).toBe(endings('2026-12-23').length); const law = told.slice(0, -1); expect(law).toEqual([...law].sort((a, b) => a - b)); }); // 맨 뒤는 물건 답에서 센 택배다.
  it('수가 무엇을 센 것인지 줄마다 적고, 따로 머리글을 두지 않는다. 오늘이 아닌 장에는 남은 시간 자리도 없다', () => { expect(daySheet('2026-12-23', '2026-12-23').includes('기한을 말한 AI 답')).toBe(false); expect(daySheet('2026-12-24', '2026-12-23').includes('class="by"')).toBe(false); });
  it('센 숫자 옆에는 언제 잰 답인지도 적는다', () => { for (const item of CASES) expect([item.id, sheet(item, solve(item, '2026-12-01', '2026-12-23')).includes(item.goods ? `${monthDay(MEASURED.goods.to)} 주` : LAST_WEEK)]).toEqual([item.id, true]); expect(countedBlock('').match(/<\/ul><p class="src">.*?<\/p>/)[0].includes(LAST_WEEK)).toBe(true); });
  it('내 마지막 날 장마다 AI가 이 기한을 말한 답의 수와 그 질문 링크를 적는다', () => { for (const item of CASES) { const { all } = item; const html = sheet(item, solve(item, '2026-12-01', '2026-12-23')); expect(html.includes(`href="${item.goods ? categoryPage('products') : genrank(item.slug)}"`)).toBe(true); expect(heardLine(item).includes(`${all.total.toLocaleString('ko-KR')}편 중`)).toBe(true); expect(heardLine(item).includes(all.said ? `${all.said.toLocaleString('ko-KR')}편이에요` : '없어요')).toBe(true); } });
  it('합쳐 센 숫자 옆에 센 질문이 모두 링크로 있고 그 합이 전체와 같다', () => { const read = countedBlock('').match(/<p class="ask-links">.*?<\/p>/)[0]; const slugs = [...read.matchAll(/ko-kr\/q\/([^"]+)/g)].map((m) => m[1]); expect(slugs.length).toBe(11); expect(slugs.reduce((n, s) => n + MEASURED.questions[s].all.total, 0)).toBe(MEASURED.law.total); expect(slugs.reduce((n, s) => n + MEASURED.questions[s].all.where, 0)).toBe(MEASURED.law.where); expect(slugs.reduce((n, s) => n + MEASURED.questions[s].all.when, 0)).toBe(MEASURED.law.when); });
});
