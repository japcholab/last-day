import { describe, expect, it } from './expect.js';
import { completedWeeks, createClient } from '../scripts/genrank.mjs';
import { countQuestion, tidyQuote, isFirm } from '../scripts/count.mjs';
const KEY = 'grk_test_not_a_real_key';
const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });
/** 정해 둔 응답을 차례로 주는 가짜 GenRank.com. */
function fake(replies) { const calls = []; const waits = []; return { calls, waits, client: createClient({ key: KEY, fetch: async (url, init) => { calls.push({ url, init }); const r = replies.shift(); if (r instanceof Error) throw r; return r; }, sleep: async (s) => { waits.push(s); } }) }; }
const failure = async (work) => { try { await work(); } catch (e) { return e; } throw new Error('실패해야 하는데 성공했다'); };
describe('GenRank.com 연결', () => {
  it('키는 헤더로만 보내고 주소에는 넣지 않는다', async () => { const f = fake([reply(200, { runs: [] })]); await f.client.get('/runs'); expect(f.calls[0].init.headers.Authorization).toBe(`Bearer ${KEY}`); expect(f.calls[0].url.includes('grk_')).toBe(false); expect(f.calls[0].url.includes('language=ko')).toBe(true); });
  it('키가 없으면 넣는 방법을 알려 준다', () => { try { createClient({ key: '' }); throw new Error('x'); } catch (e) { expect(e.code).toBe('NO_KEY'); } });
  it('공식 주소와 이 PC가 아니면 키를 보내지 않는다', () => { try { createClient({ key: KEY, base: 'https://example.com/api' }); throw new Error('x'); } catch (e) { expect(e.code).toBe('BAD_BASE'); } });
  it('1분 한도에 걸리면 알려 준 만큼 기다렸다가 다시 읽는다', async () => { const f = fake([reply(429, { code: 'RATE_LIMITED' }, { 'retry-after': '23' }), reply(200, { done: 1 })]); expect(await f.client.get('/runs')).toEqual({ done: 1 }); expect(f.waits).toEqual([24]); });
  it('하루 한도에 걸리면 기다리지 않고 멈춘다', async () => { const f = fake([reply(429, { code: 'QUOTA_EXCEEDED' }, { 'retry-after': '30000' })]); expect((await failure(() => f.client.get('/runs'))).code).toBe('QUOTA_EXCEEDED'); expect(f.calls.length).toBe(1); });
  it('서버가 늦으면 네 번까지만 해 본다', async () => { const f = fake(Array.from({ length: 6 }, () => reply(503, { code: 'UNAVAILABLE' }))); expect((await failure(() => f.client.get('/runs'))).code).toBe('UNAVAILABLE'); expect(f.calls.length).toBe(4); });
  it('오류 문구에 키가 들어가지 않는다', async () => { for (const r of [reply(401, { code: 'UNAUTHORIZED', error: `bad ${KEY}` }), reply(400, { code: 'VALIDATION_ERROR', error: KEY })]) { const e = await failure(() => fake([r]).client.get('/runs')); expect(`${e.message}${e.stack}`.includes(KEY)).toBe(false); } });
  it('끝난 전국 측정 주만 최근 순서로 고른다', async () => { const run = (week_start, status, scope = 'national', language = 'ko') => ({ week_start, status, scope, language }); const f = fake([reply(200, { runs: [run('2026-12-27', 'running'), run('2026-12-13', 'completed'), run('2026-12-20', 'completed'), run('2026-12-06', 'completed', 'regional'), run('2026-11-29', 'completed', 'national', 'en')] })]); expect(await completedWeeks(f.client, 4)).toEqual(['2026-12-20', '2026-12-13']); });
});
describe('답 세기', () => {
  const result = { question: { slug: 's', text: '변호사 추천' }, models: [{ model_id: 'a', name: 'GPT-6 Luna' }], responses: [{ model_id: 'a', status: 'ok', response_text: '기한이 중요합니다. **소멸시효는 3년**입니다.[1] 서두르세요.' }, { model_id: 'b', status: 'ok', response_text: '김 변호사를 추천합니다. 소멸시효도 확인하세요.' }, { model_id: 'c', status: 'empty', response_text: '' }] };
  it('말한 답, 말하지 않은 답, 빈 답을 나누고 숫자가 있는 문장을 인용한다', () => expect(countQuestion(result, ['3년']).answers).toEqual([{ model: 'GPT', status: 'ok', named: 0, said: true, quote: '소멸시효는 3년입니다' }, { model: 'b', status: 'ok', named: 0, said: false, vague: true }, { model: 'c', status: 'empty' }]));
  it('변호사와 로펌 이름만 세고 협회, 공단, 찾기 서비스는 뺀다', () => { ['법무법인 마중', '김의택 변호사 (법무법인 으뜸)', '김·장 법률사무소', '상가변호사닷컴', '법무법인 세지원', '법무법인 에스엘 보상연구센터'].forEach((n) => expect(isFirm(n, 'legal')).toBe(true)); ['대한변호사협회', '대한변협 나의 변호사', '서울지방변호사회', '대한법률구조공단', '고용노동부', '로톡', '변호사닷컴'].forEach((n) => expect(isFirm(n, 'legal')).toBe(false)); expect(isFirm('세무법인 영진', 'professional-accounting-best-tax-refund-2')).toBe(true); });
  it('이름표에 로펌이라는 말이 없어도 답에 로펌으로 적힌 것을 확인한 곳은 센다', () => { expect(['법무법인 하나(의료센터)', '로톡 (변호사 찾기)'].map((n) => isFirm(n, 'legal'))).toEqual([true, false]); ['보상과배상', '씨앤파트너스', '대륜'].forEach((n) => expect([n, isFirm(n, 'legal'), isFirm(n, 'professional-accounting-best-tax-refund-2')]).toEqual([n, true, false])); ['노무SOS', '홈택스', '의료분쟁조정중재원', '김승유'].forEach((n) => expect([n, isFirm(n, 'legal')]).toEqual([n, false])); });
  it('인용은 꾸밈 기호를 빼고 짧게 자른다', () => { expect(tidyQuote('- **3개월 이내**에 [신청](https://x.kr)하세요[2]')).toBe('3개월 이내에 신청하세요'); expect(tidyQuote('가'.repeat(300)).length).toBe(111); });
});
