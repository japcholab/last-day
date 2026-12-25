// 전화할 말: 이름은 GenRank.com이 받은 답에서, 날짜는 이 일력에서 와서 한마디가 된다.
import { describe, expect, it } from './expect.js';
import { countQuestion } from '../scripts/count.mjs';
import { CASES } from '../dist/js/cases.js'; import { solve } from '../dist/js/core.js'; import { callBlock, callLines, callText, missingText } from '../dist/js/view.js';
const wage = CASES.find((c) => c.id === 'wage'); const ENDS_SUNDAY = '2024-01-10'; const TODAY = '2026-12-26'; // 3년 뒤인 2027년 1월 10일은 일요일이다.
const MAJUNG = { name: '법무법인 마중', slug: '법무법인-마중', by: 4 };
const entity = (name, role = 'answer') => ({ id: name, name, slug: name.replaceAll(' ', '-'), role }); const answer = (model_id, ...entities) => ({ model_id, status: 'ok', response_text: '추천합니다.', entities });
const say = (base, today, firm) => callLines(wage, base, solve(wage, base, today), firm);
describe('전화할 말', () => {
  it('답이 추천한 변호사와 로펌만 가나다순으로 모으고, AI 몇 곳이 댔는지 센다', () => {
    const result = { question: { slug: 's', text: '변호사 추천', categories: ['services-legal-labor'] }, models: [{ model_id: 'a', name: 'GPT-6 Luna' }, { model_id: 'b', name: 'Claude Haiku 5.5' }], responses: [answer('a', entity('법무법인 마중'), entity('고용노동부'), entity('법무법인 비교', 'mention')), answer('b', entity('법무법인 마중'), entity('김의택 변호사'))] };
    const { names, firms, category } = countQuestion(result, ['3년']);
    expect(names).toEqual([{ name: '김의택 변호사', slug: '김의택-변호사', by: 1 }, { name: '법무법인 마중', slug: '법무법인-마중', by: 2 }]); expect([firms, category]).toEqual([2, 'services-legal-labor']);
  });
  it('같은 곳이 이름만 달리 적히면 하나로 세고, 답에 더 자주 나온 이름을 쓴다', () => {
    const result = { question: { slug: 's', text: '변호사 추천' }, models: ['a', 'b', 'c'].map((id) => ({ model_id: id, name: id })), responses: [answer('a', entity('법무법인 대륜'), entity('윤앤리 (손해배상 법률사무소)')), answer('b', entity('법무법인(유한) 대륜'), entity('법무법인 윤앤리')), answer('c', entity('법무법인(유한) 대륜'), entity('법무법인 윤앤리'), entity('윤앤리 변호사'))] };
    const { names, firms, answers } = countQuestion(result, ['3년']);
    expect(names.map(({ name, by }) => [name, by])).toEqual([['법무법인 윤앤리', 3], ['법무법인(유한) 대륜', 3], ['윤앤리 변호사', 1]]); expect(firms).toBe(3); expect(answers.map((a) => a.named)).toEqual([2, 2, 3]);
  });
  it('앞이나 뒤에 붙은 전문 분야가 달라도 같은 곳이면 하나로 센다', () => { const result = { question: { slug: 's', text: '로펌 추천' }, models: ['a', 'b'].map((id) => ({ model_id: id, name: id })), responses: [answer('a', entity('보험전문로펌 스카이')), answer('b', entity('스카이 (보험 전문 로펌)'), entity('로펌나무'))] }; expect(countQuestion(result, ['3년']).names.map(({ name, by }) => [name, by])).toEqual([['로펌나무', 1], ['보험전문로펌 스카이', 2]]); });
  it('이름을 고르면 첫 줄에 그 이름을 부르고, GenRank.com의 그 이름 쪽을 연다', () => {
    const r = solve(wage, ENDS_SUNDAY, TODAY); expect(say(ENDS_SUNDAY, TODAY, MAJUNG)[0]).toBe('안녕하세요, 법무법인 마중 맞지요?');
    expect(callText(wage, ENDS_SUNDAY, r, MAJUNG).includes(`href="https://www.genrank.com/ko-kr/e/${encodeURIComponent('법무법인-마중')}"`)).toBe(true); expect(callText(wage, ENDS_SUNDAY, r).includes(`href="https://www.genrank.com/ko-kr/q/${wage.slug}"`)).toBe(true);
    const spoken = (name) => say(ENDS_SUNDAY, TODAY, { ...MAJUNG, name })[0]; expect(spoken('법무법인(유한) 대륜')).toBe('안녕하세요, 법무법인 대륜 맞지요?'); expect(spoken('김의택 변호사 (법무법인 으뜸)')).toBe('안녕하세요, 김의택 변호사님 사무실 맞지요?');
  });
  it('쉬는 날에 끝나면 요일을 말하고, 그 전 평일까지 맡아 달라고 한다', () => expect(say(ENDS_SUNDAY, TODAY)).toEqual(['2024년 1월 10일에 월급을 못 받았어요.', '제가 센 마지막 날은 내년 1월 10일 일요일이에요.', '1월 8일 금요일까지 맡아 주실 수 있을까요?']));
  it('해가 바뀌면 내년이라고 하지 않는다', () => expect(say(ENDS_SUNDAY, '2027-01-04')[1]).toBe('제가 센 마지막 날은 1월 10일 일요일이에요.'));
  it('오늘이 마지막 평일이면 오늘 안에, 지난 뒤에는 날짜가 멈춘 일이 있었는지 묻는다', () => { expect(say(ENDS_SUNDAY, '2027-01-08').at(-1)).toBe('오늘 안에 맡아 주실 수 있을까요?'); expect(say(ENDS_SUNDAY, '2027-01-12').slice(1)).toEqual(['제가 센 마지막 날은 2027년 1월 11일 월요일이라 이미 지났어요.', '그사이 날짜가 멈춘 일이 있었는지 봐 주실 수 있을까요?']); });
  it('시효가 아닌 기한이 지났으면 멈춘 일이 아니라 남은 방법을 묻는다', () => { const fired = CASES.find((c) => c.id === 'dismissal'); expect(callLines(fired, '2026-08-03', solve(fired, '2026-08-03', TODAY)).at(-1)).toBe('다른 방법이 남아 있는지 봐 주실 수 있을까요?'); });
  it('1년 넘게 남은 날은 해까지 말한다', () => expect(say('2025-06-10', TODAY)[1]).toBe('제가 센 마지막 날은 2028년 6월 10일 토요일이에요.'));
  it('날짜나 일을 고르기 전에는 어느 날로 적었는지 먼저 말하고, 무엇을 골라야 하는지 알려 주며, 복사는 고른 뒤에 하게 한다', () => {
    const r = solve(wage, ENDS_SUNDAY, TODAY); const shown = (matter, date) => callText(wage, ENDS_SUNDAY, r, undefined, missingText(matter, date)); const note = (html) => html.slice(0, html.indexOf('<blockquote')).replace(/<[^>]+>/g, '');
    expect([shown(false, false), shown(true, false), shown(false, true), shown(true, true)].map(note)).toEqual(['2024년 1월 10일의 일로 적어 뒀어요. 날짜와 일을 고르면 바뀌어요.', '2024년 1월 10일의 일로 적어 뒀어요. 날짜를 고르면 바뀌어요.', '못 받은 월급으로 적어 뒀어요. 무슨 일인지 고르면 바뀌어요.', '']);
    expect([shown(true, false), shown(true, true)].map((html) => [html.includes('id="copy-call"'), html.includes('id="to-date"')])).toEqual([[false, true], [true, false]]);
  });
  it('이번 주 답에 이름이 하나도 없으면 고르는 칸을 보이지 않는다', () => { const r = solve(wage, ENDS_SUNDAY, TODAY); const block = callBlock({ ...wage, names: [] }, ENDS_SUNDAY, r); expect(block.includes('id="firm"')).toBe(false); expect(block.includes('누구에게 전화하든 이 말부터 하세요.')).toBe(true); });
});
