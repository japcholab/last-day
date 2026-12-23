import { describe, expect, it } from './expect.js';
import { watchSource } from '../dist/js/source-status.js'; import { sourceText } from '../dist/js/view.js';
const run = async (read, stale = '') => { const shown = []; await watchSource({ read, show: (t) => shown.push(t), text: sourceText, stale, slowMs: 5 }); return shown; };
const reply = (body, status = 200) => ({ status, ok: status < 400, json: async () => body }); const wait = (ms) => new Promise((d) => setTimeout(d, ms));
describe('느린 응답, 오류, 한도 초과 안내', () => {
  it('늦으면 확인하고 있다고 알리고, 오면 지운다', async () => expect(await run(async () => { await wait(30); return reply({ ok: true }); })).toEqual(['', sourceText.slow, '']));
  it('서버 오류, 끊김, 망가진 응답은 실패라고 알린다', async () => { for (const read of [async () => reply({}, 503), async () => { throw new Error('끊김'); }, async () => ({ ...reply(), json: async () => { throw new Error('망가짐'); } })]) expect((await run(read)).at(-1)).toBe(sourceText.failed); });
  it('API 한도를 다 쓰면 그 이유를 알린다', async () => expect((await run(async () => reply({ ok: false, code: 'QUOTA_EXCEEDED' }))).at(-1)).toBe(sourceText.status({ ok: false, code: 'QUOTA_EXCEEDED' })));
  it('확인한 적이 없으면 실패라고 하지 않고, 답이 오래됐을 때만 알린다', async () => { expect((await run(async () => reply({}, 404))).at(-1)).toBe(''); expect((await run(async () => reply({}, 404), '오래된 답')).at(-1)).toBe('오래된 답'); });
});
