import { describe, expect, it } from './expect.js';
import { findAskBack } from '../dist/js/ask-back.js'; import { endings } from '../dist/js/view.js'; import { MEASURED } from '../dist/js/measured.js';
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
describe('첫 장의 순서', () => {
  it('AI가 기한을 자주 빠뜨린 일부터 적는다', () => { const rate = endings('2026-12-22').map(({ item }) => { const { all } = MEASURED.questions[item.slug]; return all.said / all.total; }); expect(rate).toEqual([...rate].sort((a, b) => a - b)); expect(rate.length > 3).toBe(true); });
});
