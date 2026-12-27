// 붙여 넣은 AI 답 읽기: 무슨 일인지, 기한을 말했는지, 누구를 추천했는지. 글은 직접 지었다.
import { describe, expect, it } from './expect.js';
import { CASES, namesFor } from '../dist/js/cases.js'; import { firmsInText, matterOf, readPasted, slipOf } from '../dist/js/pasted.js';
const of = (id) => CASES.find((c) => c.id === id); const TRAFFIC = '교통사고 전문 변호사를 추천해 드려요. 교통사고 합의는 보험금 액수를 보기 전에 상담하세요.';
describe('붙여 넣은 답이 무슨 일 이야기인지', () => {
  it('가장 자주 나온 일을 고르고, 똑같이 나오거나 아무 일도 없으면 짐작하지 않는다', () => { expect(matterOf(TRAFFIC)?.id).toBe('traffic'); expect(matterOf('산재와 해고를 모두 다뤄요.')).toBe(null); expect(matterOf('좋은 변호사를 찾는 법을 알려 드려요.')).toBe(null); });
  it('일마다 쓰는 말이 있어 열세 가지 일을 모두 알아본다', () => { const said = { parcel: '5만 원대 가성비 이어폰 추천 제품', wage: '임금체불', premium: '권리금 분쟁', medical: '의료사고 소송', traffic: '교통사고 합의', divorce: '재산분할 청구', affair: '상간 소송', insurance: '보험금 청구', dismissal: '부당해고 구제', inherit: '상속포기 신고', deposit: '전세 보증금', industrial: '산재 승인', school: '학교폭력 행정심판' }; expect(Object.keys(said).sort()).toEqual(CASES.map((c) => c.id).sort()); for (const [id, words] of Object.entries(said)) expect([id, matterOf(`${words}에 강한 곳이에요.`)?.id]).toEqual([id, id]); });
});
describe('물건을 추천받은 답', () => {
  it('물건 이야기만 있으면 택배 반품으로 보고, 7일을 말했는지 찾는다', () => { const read = (text) => readPasted(text, { item: null, base: null }, '2026-12-26'); const answer = '소니 이어폰은 20만 원대 제품이고, 가성비 모델로는 큐씨와이를 추천해요.'; expect([read(answer).item.id, Boolean(read(answer).exact)]).toEqual(['parcel', false]); expect(read(answer).line).toBe('택배 반품의 기한은 택배를 받은 날부터 7일이다(전자상거래법 제17조 제1항).'); expect(read(`${answer} 받은 날부터 7일 이내에 반품할 수 있어요.`).exact).toBe('받은 날부터 7일 이내에 반품할 수 있어요.'); });
  it('변호사 이야기가 하나라도 있으면 물건 이야기로 보지 않는다', () => expect(matterOf('이 제품 저 제품 가격을 견주듯, 산재 전문 변호사도 견줘 보세요.').id).toBe('industrial'));
  it('물건 답에 전세집이나 전세대 같은 말이 섞여 있어도 보증금 일로 읽지 않는다', () => { for (const text of ['타공이 없는 제품이라 전세집에도 맞아요. 가격은 9만 원이에요.', '전세대 플래그십 모델의 할인 폭을 노리세요. 용량은 256GB가 좋아요.', '화산재가 든 클레이 제품이에요. 1만 원대예요.']) expect([text, matterOf(text)?.id]).toEqual([text, 'parcel']); });
  it('물건 이름과 쓰임새만 적고 값을 말하지 않은 답도 알아본다', () => { for (const text of ['가드니아 계열이라 묵직한 잔향이 나는 편이에요. 용량이 큰 쪽을 고르세요.', '토크를 7단계로 조절할 수 있고 무게는 약 320g이에요.']) expect([text, matterOf(text)?.id]).toEqual([text, 'parcel']); });
});
describe('붙여 넣은 답이 추천한 곳', () => {
  it('이번 주 AI가 댄 이름 가운데 답에 있는 곳을 빈칸, 괄호, 굵은 글씨가 달라도 찾고, 없는 곳은 지어내지 않는다', () => {
    const item = { slug: 's', id: 'none', names: [{ name: '법무법인 마중', slug: 'a', by: 1 }, { name: '김의택 변호사 (법무법인 으뜸)', slug: 'b', by: 1 }, { name: '법무법인(유한) 대륜', slug: 'c', by: 1 }] };
    expect(firmsInText('1. **법무법인 대륜** 2. 김의택  변호사', item).map((n) => n.slug)).toEqual(['b', 'c']); expect(firmsInText('법무법인 바다를 추천해요.', item)).toEqual([]);
  });
  it('괄호 안에 적은 이름도 찾는다. 김앤장과 김·장은 같은 곳이다', () => {
    const names = ['법무법인 강호', '정재완 변호사', '법무법인(유한) 대륜', '김·장 법률사무소', '법무법인 바다'].map((name, i) => ({ name, slug: String(i), by: 1 })); const found = (text) => firmsInText(text, { slug: 's', id: 'none', names }).map((n) => n.name);
    expect(found('**오준성 변호사(법무법인 강호)** — 상속포기를 안내해요.')).toEqual(['법무법인 강호']); expect(found('**2. 법무법인 시완 (정재완 변호사)**')).toEqual(['정재완 변호사']);
    expect(found('법무법인(유한) 대륜과 법무법인 대륜')).toEqual(['법무법인(유한) 대륜']); expect(found('1. 김앤장 법률사무소 (주로 회사 측)')).toEqual(['김·장 법률사무소']); expect(found('김·장 법률사무소')).toEqual(['김·장 법률사무소']);
    expect(found('법무법인 (바다가 보이는 곳)')).toEqual([]);
  });
  it('로펌이라는 말이 없는 이름은 띄어 쓴 보통 말과 헷갈리지 않게 적힌 그대로일 때만 찾는다', () => {
    const item = { slug: 's', id: 'none', names: [{ name: '보상과배상', slug: 'a', by: 1 }] }; const found = (text) => firmsInText(text, item).map((n) => n.slug);
    expect(found('상담처로는 **보상과배상**, 법무법인 바다가 있어요.')).toEqual(['a']); expect(found('보상과 배상을 제대로 받으려면 기록을 남기세요.')).toEqual([]);
  });
});
describe('붙여 넣은 답에 대한 한 줄', () => {
  const wage = of('wage'); const TODAY = '2026-12-26'; const read = (text, picked) => readPasted(text, picked, TODAY);
  it('날짜를 고르기 전에는 예시 날짜로 세지 않고, 언제부터 얼마 동안인지 적는다', () => { const { item, line, dated } = read(TRAFFIC, { item: wage, base: null }); expect([item.id, dated]).toEqual(['traffic', false]); expect(line).toBe('교통사고 배상의 기한은 피해와 가해자를 안 날부터 3년이다(민법 제766조).'); });
  it('고른 일과 같은 일이면 고른 날짜로 세고, 다른 일이면 그 날짜를 쓰지 않는다', () => { const base = '2024-01-10'; expect(read('임금체불은 노동청에 진정하세요.', { item: wage, base }).line).toBe('못 받은 월급(2024년 1월 10일)의 마지막 날은 2027년 1월 10일이다(근로기준법 제49조).'); expect(read(TRAFFIC, { item: wage, base }).dated).toBe(false); });
  it('무슨 일인지 모르면 고른 일로 보고, 고른 일도 없으면 골라 달라고 한다', () => { const text = '좋은 변호사를 찾는 법을 알려 드려요.'; expect(read(text, { item: wage, base: '2024-01-10' }).item.id).toBe('wage'); expect(read(text, { item: null, base: null })).toBe(null); expect(slipOf(null).includes('무슨 일인지 알 수 없었어요')).toBe(true); });
  it('잘못 읽었거나 모르면 그 자리에서 열세 가지 일 가운데 바꿀 수 있고, 바꾼 일로 다시 읽는다', () => {
    const slip = slipOf(read(TRAFFIC, { item: null, base: null })); expect(CASES.every((c) => slip.includes(`<option value="${c.id}"`) && slipOf(null).includes(`<option value="${c.id}"`))).toBe(true); expect([slip.includes('<option value="traffic" selected>'), slipOf(null).includes(' selected')]).toEqual([true, false]);
    const again = readPasted(TRAFFIC, { item: wage, base: '2024-01-10' }, TODAY, of('insurance')); expect([again.item.id, again.dated]).toEqual(['insurance', false]); expect(readPasted(TRAFFIC, { item: wage, base: '2024-01-10' }, TODAY, wage).dated).toBe(true);
  });
  it('이번 주에 나온 이름이 답에 있으면 누를 수 있게 적고, 없으면 적지 않는다', () => {
    const found = read(TRAFFIC, { item: null, base: null }); expect(slipOf({ ...found, firms: [{ name: '법무법인 마중', slug: 'a', by: 1 }] }).includes('data-firm="a"')).toBe(true); expect(slipOf({ ...found, firms: [] }).includes('data-firm')).toBe(false);
    for (const name of namesFor(of('traffic')).slice(0, 1)) expect(slipOf(read(`${TRAFFIC} ${name.name}도 있어요.`, { item: null, base: null })).includes(`data-firm="${name.slug}"`)).toBe(true); // 이름이 하나도 없는 주도 있을 수 있다.
  });
  it('기한을 정확히 말했는지, 있다고만 했는지, 없는지를 나눈다', () => {
    expect(slipOf(read(`${TRAFFIC} 사고를 안 날부터 3년 안에 청구해야 해요.`, { item: null, base: null })).includes('<b>기한이 있어요.</b>')).toBe(true);
    expect(slipOf(read(`${TRAFFIC} 소멸시효에 유의하세요.`, { item: null, base: null })).includes('기한이 있다고만 했어요')).toBe(true); expect(slipOf(read(TRAFFIC, { item: null, base: null })).includes('이 답에는 마지막 날이 없어요')).toBe(true);
  });
});
