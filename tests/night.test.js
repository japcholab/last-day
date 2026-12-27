// 매일 밤 새 주의 답을 받는 scripts/fetch-week.mjs를, 이 PC에 띄운 가짜 GenRank.com에 대고 실제로 실행한다.
import { spawn } from 'node:child_process'; import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { describe, expect, it } from './expect.js';
import { KINDS } from '../scripts/goods.mjs'; import { SLUGS } from '../src/questions.js';
const WEEK = '2026-12-27'; const LAST = '2026-12-20'; const PER_KIND = 3;
const slugsOf = (key) => Array.from({ length: PER_KIND }, (_, i) => `${key}-${i}`);
const answer = (slug, week) => ({ week_start: week, question: { slug, text: '추천해 줘', categories: ['services-legal'] }, models: [{ model_id: 'a', name: 'GPT-6 Luna' }], responses: [{ model_id: 'a', status: 'ok', response_text: '반품 조건을 확인하세요.', entities: [], citations: [] }] });
/** left: 오늘 남은 횟수. unread: 아직 재지 않아 지난주 답이 오는 물건 질문의 수. broken: 물건 분야를 물으면 고장 난다. */
async function night({ left = 900, unread = 0, broken = false, args = ['--goods'] } = {}) {
  const asked = []; const late = new Set(KINDS.flatMap(({ key }) => slugsOf(key)).slice(0, unread));
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'); const path = url.pathname; asked.push(path);
    const reply = (body, status = 200) => { res.writeHead(status, { 'content-type': 'application/json', 'x-quota-remaining': String(left) }); res.end(JSON.stringify(body)); };
    if (path === '/runs') return reply({ runs: [{ scope: 'national', status: 'completed', language: 'ko', week_start: WEEK }] });
    if (path.startsWith('/categories/')) return broken ? reply({ code: 'FORBIDDEN' }, 403) : reply({ total: PER_KIND, questions: slugsOf(path.split('/')[2]).map((slug) => ({ slug, status: 'active' })) });
    return reply({ results: url.searchParams.get('slugs').split(',').map((slug) => answer(slug, late.has(slug) ? LAST : WEEK)) });
  });
  await new Promise((ready) => { server.listen(0, '127.0.0.1', ready); }); const dir = mkdtempSync(join(tmpdir(), 'last-day-')); writeFileSync(join(dir, 'goods-questions.json'), JSON.stringify(KINDS.flatMap(({ key }) => slugsOf(key)))); const read = (path) => (existsSync(join(dir, path)) ? JSON.parse(readFileSync(join(dir, path), 'utf8')) : null);
  const run = () => new Promise((done) => { const child = spawn(process.execPath, ['scripts/fetch-week.mjs', ...args], { env: { ...process.env, GENRANK_API_KEY: 'grk_test_not_a_real_key', GENRANK_BASE: `http://127.0.0.1:${server.address().port}`, DATA_DIR: dir } }); child.on('close', done); });
  try { const code = await run(); const first = asked.length; const again = await run(); return { code, again, asked: asked.slice(0, first), askedAgain: asked.slice(first), law: read(`weeks/${WEEK}.json`), goods: read(`goods/${WEEK}.json`), status: read('status.json') }; } finally { server.close(); rmSync(dir, { recursive: true, force: true }); }
}
const forGoods = (asked) => asked.filter((path) => path.startsWith('/categories/')).length;
describe('매일 밤 새 주의 답 받기', () => {
  it('변호사 답과 물건 답을 함께 받아 세고, 이미 센 주는 다시 받지 않는다', async () => { const { code, again, law, goods, askedAgain, status } = await night(); expect([code, again, status.ok]).toEqual([0, 0, true]); expect(Object.keys(law.questions).length).toBe(SLUGS.length); expect(goods.kinds.reduce((n, k) => n + k.questions, 0)).toBe(KINDS.length * PER_KIND); expect(askedAgain).toEqual(['/runs']); });
  it('PC에서 연결만 확인할 때(--goods 없이)는 물건 답에 횟수를 쓰지 않는다', async () => { const { asked, goods, law } = await night({ args: [] }); expect([forGoods(asked), goods, Boolean(law)]).toEqual([0, null, true]); });
  it('오늘 남은 횟수로 물건 답을 다 받을 수 없으면 오류로 적지 않고 다음 날로 미룬다', async () => { const { code, goods, law, status } = await night({ left: 30 }); expect([code, goods, Boolean(law), status.ok]).toEqual([0, null, true, true]); });
  it('아직 다 재지 않은 주면 받은 만큼만 세지 않고 다음 날로 미룬다', async () => { expect((await night({ unread: 6 })).goods).toBe(null); expect(Boolean((await night({ unread: 1 })).goods)).toBe(true); });
  it('물건 답을 받지 못해도 변호사 답은 저장하고, 연결 상태는 변호사 답으로 적는다', async () => { const { code, goods, law, status } = await night({ broken: true }); expect([code, goods, Boolean(law), status.ok]).toEqual([0, null, true, true]); });
});
