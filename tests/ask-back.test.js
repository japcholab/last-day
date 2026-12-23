import { describe, expect, it } from './expect.js';
import { findAskBack } from '../dist/js/ask-back.js'; import { countedBlock, daySheet, endings, genrank, heardLine, sheet } from '../dist/js/view.js'; import { CASES } from '../dist/js/cases.js'; import { solve } from '../dist/js/core.js'; import { MEASURED } from '../dist/js/measured.js';
const has = (text) => { const f = findAskBack(text); return [Boolean(f.where), Boolean(f.when)]; };
describe('AI가 되물은 것 세기', () => {
  it('실제 답의 말투에서 지역과 날짜를 나눠 센다', () => {
    expect(has('지역을 알려주시면 그 근처에서 변호사를 추려드릴게요.')).toEqual([true, false]);
    expect(has('거주 지역, 계약 만료일, 보증금 미반환 여부를 알려주시면 더 좁혀 드릴게요.')).toEqual([true, true]);
    expect(has('임대차 종료가 임박했다면 그 날짜도 먼저 알려 주세요.')).toEqual([false, true]);
    expect(has('지역과 체불액·체불 기간·노동청 신고 여부를 알려주시면 좁혀드릴게요.')).toEqual([true, true]);
    expect(has('어느 지역에서 활동하는 로펌을 찾으시나요?')).toEqual([true, false]);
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
});
describe('첫 장의 순서', () => {
  it('AI가 기한을 자주 빠뜨린 일부터 적는다', () => { const rate = endings('2026-12-22').map(({ item }) => { const { all } = MEASURED.questions[item.slug]; return all.said / all.total; }); expect(rate).toEqual([...rate].sort((a, b) => a - b)); expect(rate.length > 3).toBe(true); });
});
describe('GenRank.com 답으로 가는 길', () => {
  it('첫 장의 줄마다 8주 답의 수를 글로 적고 자주 빠뜨린 일이 위에 온다', () => { const html = daySheet('2026-12-23', '2026-12-23'); const told = [...html.matchAll(/class="told">(\d+)편 중 <b>(\d+)편/g)].map((m) => m[2] / m[1]); expect(told.length).toBe(endings('2026-12-23').length); expect(told).toEqual([...told].sort((a, b) => a - b)); });
  it('센 숫자 옆에는 언제 잰 답인지도 적는다', () => { expect(sheet(CASES[0], solve(CASES[0], '2026-12-01', '2026-12-23')).includes('12월 20일 주')).toBe(true); expect(countedBlock('').match(/<\/ul><p class="src">[^<]*/)[0].includes('12월 20일 주')).toBe(true); });
  it('내 마지막 날 장마다 AI가 이 기한을 말한 답의 수와 그 질문 링크를 적는다', () => { for (const item of CASES) { const { all } = MEASURED.questions[item.slug]; const html = sheet(item, solve(item, '2026-12-01', '2026-12-23')); expect(html.includes(`href="${genrank(item.slug)}"`)).toBe(true); expect(heardLine(item).includes(`${all.total}편 중`)).toBe(true); expect(heardLine(item).includes(all.said ? `${all.said}편이에요` : '없어요')).toBe(true); } });
  it('합쳐 센 숫자 옆에 센 질문이 모두 링크로 있고 그 합이 전체와 같다', () => { const read = countedBlock('').match(/<p class="ask-links">.*?<\/p>/)[0]; const slugs = [...read.matchAll(/ko-kr\/q\/([^"]+)/g)].map((m) => m[1]); expect(slugs.length).toBe(11); expect(slugs.reduce((n, s) => n + MEASURED.questions[s].all.total, 0)).toBe(MEASURED.law.total); expect(slugs.reduce((n, s) => n + MEASURED.questions[s].all.where, 0)).toBe(MEASURED.law.where); expect(slugs.reduce((n, s) => n + MEASURED.questions[s].all.when, 0)).toBe(MEASURED.law.when); });
});
