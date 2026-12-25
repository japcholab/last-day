// API 답이 바뀌면 화면이 따라 바뀌는지 본다. 받은 답을 바꿔 넣고 쪽을 다시 만들어 견준다. 코드에 적어 둔 답이나 수가 있으면 여기서 걸린다.
import { execFileSync } from 'node:child_process'; import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import { describe, expect, it } from './expect.js';
import { LAWYER_SLUGS } from '../src/questions.js';
const WAGE = 'legal-labor-best-unpaid-wages'; const WEEKDAY = '2026-12-23'; // 언제 돌려도 같은 장을 견주게 날짜를 정해 둔다.
/** 센 답을 바꿔 임시 폴더에 쪽을 만든다. 저장해 둔 답과 dist는 건드리지 않는다. */
async function buildWith(change, changeGoods = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'last-day-')); const weeks = join(dir, 'data', 'weeks'); cpSync('data/weeks', weeks, { recursive: true }); const goods = join(dir, 'data', 'goods'); cpSync('data/goods', goods, { recursive: true });
  for (const file of readdirSync(weeks)) { const path = join(weeks, file); const week = JSON.parse(readFileSync(path, 'utf8')); change(week.questions); writeFileSync(path, JSON.stringify(week)); }
  for (const file of readdirSync(goods)) { const path = join(goods, file); const week = JSON.parse(readFileSync(path, 'utf8')); changeGoods(week); writeFileSync(path, JSON.stringify(week)); }
  execFileSync(process.execPath, ['scripts/build.mjs'], { env: { ...process.env, DATA_DIR: join(dir, 'data'), OUT_DIR: join(dir, 'dist') }, stdio: 'ignore' });
  const view = await import(pathToFileURL(join(dir, 'dist', 'js', 'view.js')).href); const page = (path) => readFileSync(join(dir, 'dist', path, 'index.html'), 'utf8');
  const built = { sheet: view.daySheet(WEEKDAY, WEEKDAY), home: page(''), wage: page('wage'), question: page(`q/${WAGE}`), parcel: page('parcel') }; rmSync(dir, { recursive: true, force: true });
  return built;
}
const orderOf = (sheet) => [...sheet.matchAll(/genrank\.com\/ko-kr\/q\/([^"]+)"/g)].map(([, slug]) => slug);
const answers = (questions, slugs) => slugs.flatMap((slug) => questions[slug].answers);
describe('화면은 GenRank.com API 답으로 만든다', () => {
  it('월급 질문의 답이 모두 기한을 말했다고 바꾸면, 첫 장에서 맨 뒤로 가고 수와 문장이 바뀐다', async () => {
    const now = await buildWith(() => {}); const told = await buildWith((q) => answers(q, [WAGE]).forEach((a) => Object.assign(a, { status: 'ok', said: true, quote: '바꿔 넣은 답: 3년 안에 청구하세요.' })));
    expect(orderOf(now.sheet).at(-1) === WAGE).toBe(false); expect(orderOf(told.sheet).at(-1)).toBe(WAGE);
    expect(now.wage.includes('바꿔 넣은 답')).toBe(false); expect(told.wage.includes('바꿔 넣은 답: 3년 안에 청구하세요.')).toBe(true); expect(told.question.includes('기한은 <b>한 편도 말하지 않았어요</b>')).toBe(false);
  });
  it('물건 답이 모두 7일을 말했다고 바꾸면, 택배 반품이 첫 줄에서 맨 뒤로 가고 첫 문장과 분야마다의 수가 바뀐다', async () => {
    const first = (sheet) => sheet.match(/<a class="what" href="\.\/([a-z]+)\/"/)[1]; const last = (sheet) => [...sheet.matchAll(/<a class="what" href="\.\/([a-z]+)\/"/g)].at(-1)[1];
    const now = await buildWith(() => {}); const told = await buildWith(() => {}, (w) => { for (const k of w.kinds) for (const a of Object.values(k.answers)) Object.assign(a, { said: a.total, talk: a.total }); w.quotes = [{ slug: 'x', model: 'GPT', quote: '바꿔 넣은 답: 7일 안에 반품하세요.' }]; });
    expect(first(now.sheet)).toBe('parcel'); expect(last(told.sheet)).toBe('parcel'); const one = (home) => home.match(/<p class="one">(.*?)<\/p>/)[1]; expect(one(now.home) === one(told.home)).toBe(false);
    expect(told.parcel.includes('바꿔 넣은 답: 7일 안에 반품하세요.')).toBe(true); expect(now.parcel.includes('바꿔 넣은 답')).toBe(false);
  });
  it('되물은 답과 이름을 바꾸면, 어디와 언제를 센 문장과 전화할 말 앞의 수가 바뀐다', async () => {
    const quiet = await buildWith((q) => { answers(q, LAWYER_SLUGS).forEach((a) => { a.where = false; a.when = a.model === 'GPT'; }); q[WAGE].firms = 77; q[WAGE].names = [{ name: '바꿔 넣은 로펌', slug: '바꿔-넣은-로펌', by: 3 }]; });
    expect(/<b>0편<\/b>이 어느 지역인지 물었고, <b>\d+편<\/b>만 언제 있었던 일인지 물었어요/.test(quiet.home)).toBe(true); expect(quiet.wage.includes('변호사와 로펌 <b>77곳</b>의 이름을 댔어요')).toBe(true);
    expect(quiet.wage.match(/<select id="firm".*?<\/select>/s)[0].match(/<option/g).length).toBe(2); expect(quiet.wage.includes('<option value="바꿔-넣은-로펌">바꿔 넣은 로펌</option>')).toBe(true); expect(quiet.question.includes(`<a href="https://www.genrank.com/ko-kr/e/${encodeURIComponent('바꿔-넣은-로펌')}">바꿔 넣은 로펌</a><span>AI 3곳</span>`)).toBe(true);
  });
});
