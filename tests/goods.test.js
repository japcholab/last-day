// 물건을 추천한 답에서 반품 기한(받은 날부터 7일)을 말했는지 센다. 문장은 GenRank.com으로 받은 실제 답의 말투다.
import { describe, expect, it } from './expect.js';
import { findReturnTalk } from '../src/return-talk.js';
import { countedGoods, countGoods, fetchGoods, fetchPastGoods, KINDS, savedGoods } from '../scripts/goods.mjs';

const read = (text) => { const { talk, said } = findReturnTalk(text); return [Boolean(talk), Boolean(said)]; };
describe('물건을 추천한 답에서 반품 이야기 찾기', () => {
  it('7일 안에 반품할 수 있다고 말한 답을 찾고 그 문장을 남긴다', () => {
    const line = '높이를 조절할 수 있고, 판매 페이지에는 7일 이내 반품 안내가 있어요(단순 변심 반품 배송비 별도).';
    expect(findReturnTalk(`베개를 추천합니다.\n${line} 처음엔 충전재를 조금씩 조절해 보세요.`).said).toBe(line);
    expect(read('받은 날부터 일주일 안에 청약철회를 할 수 있습니다.')).toEqual([true, true]);
  });
  it('반품을 꺼냈어도 며칠인지 말하지 않았으면 기한을 말한 답으로 세지 않는다', () => {
    expect(read('- 반품·교환 조건과 배송 방식을 미리 확인하세요.')).toEqual([true, false]);
    expect(read('미사용 클럽 30일 반품과 2년 보증이 제공됩니다.')).toEqual([true, false]);
    expect(read('배터리는 약 10~14일이라고 안내하지만, 해외 배송·반품 조건을 확인하세요.')).toEqual([true, false]);
    expect(read('배터리는 7일 갑니다.\n반품 조건을 확인하세요.')).toEqual([true, false]);
  });
  it('상품 이름에 붙은 환불보장, 부품 교환, 교환 주기는 반품 이야기가 아니다', () => {
    expect(read('- [[100% 환불보장] 디클펫 자동급식기 AT-210](https://example.com/7일반품)')).toEqual([false, false]);
    expect(read('[캠프라인 경등산화 산티아고2 26년 신형 무료교환반품](https://example.com)')).toEqual([false, false]);
    expect(read('필터 교환 주기가 6개월로 안내돼 있어요.')).toEqual([false, false]);
  });
});

const MODEL = 'GPT'; const NAVER = '네이버 AI탭';
const raw = { 'health-sleep-best-pillow': { kind: 'products-home', responses: [{ m: MODEL, t: '7일 이내 반품 안내가 있어요.', e: ['가', '나'] }, { m: NAVER, t: '반품 조건을 확인하세요.', e: ['가'] }] }, 'home-rugs': { kind: 'products-home', responses: [{ m: MODEL, t: '러그를 추천합니다.', e: [] }] }, 'fashion-best': { kind: 'products-fashion', responses: [{ m: NAVER, t: '니트를 추천합니다.', e: ['다'] }] } };
describe('물건 답 세기', () => {
  it('분야마다 AI마다 답, 반품을 꺼낸 답, 7일을 말한 답, 이름을 센다', () => {
    const { week, kinds } = countGoods('2026-12-20', raw); const [home, fashion] = ['products-home', 'products-fashion'].map((key) => kinds.find((k) => k.key === key));
    expect(week).toBe('2026-12-20'); expect(home.questions).toBe(2);
    expect(home.answers).toEqual({ GPT: { total: 2, talk: 1, said: 1, named: 2 }, '네이버 AI탭': { total: 1, talk: 1, said: 0, named: 1 } });
    expect(fashion.answers).toEqual({ '네이버 AI탭': { total: 1, talk: 0, said: 0, named: 1 } });
  });
  it('7일을 말한 답은 어느 질문에 어느 AI가 한 말인지 함께 남긴다', () => expect(countGoods('2026-12-20', raw).quotes).toEqual([{ slug: 'health-sleep-best-pillow', model: 'GPT', quote: '7일 이내 반품 안내가 있어요.' }]));
  it('답 원문은 남기지 않는다', () => expect(JSON.stringify(countGoods('2026-12-20', raw)).includes('러그를 추천합니다')).toBe(false));
});

const ALL = KINDS.map(({ key }) => `${key}-best`); const NONE = [{}, () => {}]; // 처음 센 질문, 받아 둔 것 없이 시작할 때
/** 정해 둔 질문을 주는 가짜 GenRank.com. 질문은 분야마다 하나씩 있다. */
function fake(left) {
  const calls = []; const slugOf = (key) => `${key}-best`;
  const get = async (path, params = {}) => {
    calls.push({ path, params });
    if (path.startsWith('/categories/')) { const key = path.split('/')[2]; return { total: 2, questions: [{ slug: slugOf(key), text: '추천해 줘', status: 'active' }, { slug: `${key}-old`, text: '예전 질문', status: 'retired' }] }; }
    return { results: params.slugs.split(',').map((slug) => ({ week_start: '2026-12-27', question: { slug, text: '추천해 줘' }, models: [{ model_id: 'a', name: 'GPT-6 Luna' }], responses: [{ model_id: 'a', status: 'ok', response_text: '이 물건을 추천합니다.', entities: [{ name: '가' }, { name: '가' }] }, { model_id: 'b', status: 'empty', response_text: '' }] })) };
  };
  return { calls, client: { get, left: { day: left } } };
}
describe('새 주의 물건 답 받기', () => {
  it('반품 이야기를 한 답이 있던 수면용품까지, 정해 둔 분야마다 살아 있는 질문만 빈 답을 빼고 받는다', async () => {
    const { calls, client } = fake('900'); const got = await fetchGoods(client, '2026-12-27', ...NONE, ALL);
    expect(KINDS.some((k) => k.key === 'products-health-sleep')).toBe(true); expect(Object.keys(got).length).toBe(KINDS.length); expect(calls.filter((c) => c.path === '/questions/results').length).toBe(1);
    expect(got[`${KINDS[0].key}-best`]).toEqual({ kind: KINDS[0].key, responses: [{ m: 'GPT', t: '이 물건을 추천합니다.', e: ['가'] }] });
  });
  it('이미 받아 둔 질문은 다시 받지 않는다', async () => {
    const first = `${KINDS[0].key}-best`; const { calls, client } = fake('900'); await fetchGoods(client, '2026-12-27', { [first]: { kind: KINDS[0].key, responses: [] } }, () => {}, ALL);
    expect(calls.find((c) => c.path === '/questions/results').params.slugs.split(',').includes(first)).toBe(false);
  });
  it('오늘 남은 횟수로 다 받을 수 없으면 하나도 받지 않고 다음 날로 미룬다', async () => { const { calls, client } = fake('5'); expect(await fetchGoods(client, '2026-12-27', ...NONE, ALL)).toBe(null); expect(calls.some((c) => c.path === '/questions/results')).toBe(false); });
  it('GenRank.com에 질문이 늘어도 처음 센 질문만 받는다: 주마다 같은 질문을 견주고, 하루 횟수를 넘지 않는다', async () => {
    const first = ALL.slice(0, 2); const { calls, client } = fake('25'); const got = await fetchGoods(client, '2026-12-27', ...NONE, first);
    expect(Object.keys(got)).toEqual(first); expect(calls.filter((c) => c.path === '/questions/results').flatMap((c) => c.params.slugs.split(','))).toEqual(first);
  });
  it('처음 센 질문이 많이 사라졌으면 남은 것만으로 세지 않는다', async () => { const { client } = fake('900'); expect(await fetchGoods(client, '2026-12-27', ...NONE, [...ALL, ...ALL.map((slug) => `${slug}-gone`)])).toBe(null); });
  it('처음 센 질문의 목록은 이미 센 주의 질문 수와 같고, 하루 한도 1,000번 안에 들어온다', () => { const counted = countedGoods(); expect(new Set(counted).size).toBe(counted.length); expect(Math.max(...savedGoods().map((w) => w.kinds.reduce((n, k) => n + k.questions, 0)))).toBe(counted.length); expect(counted.length < 900).toBe(true); });
});
describe('지난 주의 물건 답 받기', () => {
  const list = [{ slug: '가', kind: KINDS[0].key }, { slug: '나', kind: KINDS[1].key }, { slug: '다', kind: KINDS[1].key }];
  const answer = (slug) => ({ week_start: '2026-12-13', question: { slug }, models: [{ model_id: 'a', name: 'GPT-6 Luna' }], responses: [{ model_id: 'a', status: 'ok', response_text: '추천합니다.', entities: [] }] });
  const past = (left, unmeasured = []) => { const asked = []; const day = { day: String(left) }; return { asked, client: { left: day, get: async (path, { week }) => { const slug = decodeURIComponent(path.split('/')[2]); asked.push([slug, week]); day.day = String(Number(day.day) - 1); if (unmeasured.includes(slug)) throw Object.assign(new Error('x'), { code: 'WEEK_NOT_MEASURED' }); return answer(slug); } } }; };
  it('질문 하나씩 받고, 그 주에 재지 않은 질문은 건너뛰어 적어 둔다', async () => {
    const { asked, client } = past(900, ['나']); const { got, skipped, done } = await fetchPastGoods(client, '2026-12-13', list, { sleep: async () => {} });
    expect(asked).toEqual([['가', '2026-12-13'], ['나', '2026-12-13'], ['다', '2026-12-13']]); expect(Object.keys(got)).toEqual(['가', '다']); expect(skipped).toEqual(['나']); expect(done).toBe(true);
  });
  it('밤 작업의 몫만 남으면 멈추고, 다음에는 받지 않은 질문부터 잇는다', async () => {
    const first = past(101); const half = await fetchPastGoods(first.client, '2026-12-13', list, { sleep: async () => {} }); expect(half.done).toBe(false); expect(first.asked.length).toBe(1);
    const next = past(900); const rest = await fetchPastGoods(next.client, '2026-12-13', list, { have: half.got, skipped: half.skipped, sleep: async () => {} }); expect(next.asked.map(([slug]) => slug)).toEqual(['나', '다']); expect(rest.done).toBe(true);
  });
});
