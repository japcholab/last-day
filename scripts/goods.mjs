// 물건을 추천한 답을 받아, 산 물건을 며칠 안에 돌려보낼 수 있는지 말했는지 센다. 택배로 받아 반품할 수 있는 물건 열 분야다.
// 차, 식품, 건강(약, 안경, 보청기), 책은 택배로 오지 않거나 따로 정한 규칙이 많아 뺀다. 수면용품은 건강 분야에 있지만 베개나 안대처럼 돌려보낼 수 있는 물건이라 넣는다.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path';
import { findReturnTalk } from '../src/return-talk.js';
import { DATA, readJson, surfaceOf, tidyQuote, writeJson } from './count.mjs';

export const KINDS = [
  { key: 'products-electronics', name: '전자기기' }, { key: 'products-home', name: '가구와 살림' }, { key: 'products-fashion', name: '옷과 신발' },
  { key: 'products-beauty', name: '화장품' }, { key: 'products-baby', name: '아기용품' }, { key: 'products-pets', name: '반려동물 용품' },
  { key: 'products-sports', name: '운동과 캠핑' }, { key: 'products-office', name: '문구와 사무용품' }, { key: 'products-music', name: '악기' }, { key: 'products-health-sleep', name: '수면용품' },
];
const PAGE = 200; const CHUNK = 50; // API가 한 번에 주는 가장 큰 수: 질문 목록 200개, 답 질문 50개 치
const SPARE = 20; // 다른 요청에 남겨 두는 횟수
const ENOUGH = 0.9; // 이만큼 받았으면 그 주를 센다. 질문 몇 개는 그 주 답이 없을 수 있다.

/** 처음 센 질문(767개). GenRank.com의 질문이 늘어도 이것만 세야 주마다 견줄 수 있고, 하루 한도 1,000번 안에 다 받는다. */
export const countedGoods = () => readJson(join(DATA, 'goods-questions.json'));
/** 정해 둔 분야의 살아 있는 질문 가운데 처음 센 것. */
export async function listGoods(client, counted = countedGoods()) {
  const known = new Set(counted);
  const list = [];
  for (const { key } of KINDS) for (let offset = 0, total = 1; offset < total; offset += PAGE) {
    const page = await client.get(`/categories/${key}/questions`, { limit: String(PAGE), offset: String(offset) }); total = page.total;
    list.push(...page.questions.filter((q) => q.status === 'active' && known.has(q.slug)).map(({ slug }) => ({ slug, kind: key })));
  }
  return list;
}
/** 답 원문은 m(AI), t(글), e(글에 나온 이름)만 남긴다. 저장소에 올리지 않는 data/raw에만 둔다. */
const slim = ({ models, responses }, kind) => { const nameOf = new Map((models || []).map((m) => [m.model_id, m.name])); return { kind, responses: responses.filter((r) => r.status === 'ok' && r.response_text).map((r) => ({ m: surfaceOf(nameOf.get(r.model_id) || r.model_id), t: r.response_text, e: [...new Set((r.entities || []).map((x) => x.name))] })) }; };
/** 가장 최근 주의 답을 받는다. 횟수는 질문 수만큼 세므로 오늘 다 받을 수 없으면 받지 않고, 아직 다 재지 않은 주면 세지 않는다(null). 절반만 세면 지난주와 견줄 수 없다. */
export async function fetchGoods(client, week, have = {}, save = () => {}, counted = countedGoods()) {
  const list = await listGoods(client, counted); const got = { ...have }; const missing = list.filter(({ slug }) => !got[slug]);
  if (client.left.day !== null && Number(client.left.day) < missing.length + SPARE) return null;
  for (let i = 0; i < missing.length; i += CHUNK) {
    const part = missing.slice(i, i + CHUNK); const { results } = await client.get('/questions/results', { slugs: part.map((q) => q.slug).join(',') });
    for (const r of results) if (r.week_start === week) got[r.question.slug] = slim(r, part.find((q) => q.slug === r.question.slug).kind);
    save(got); // 중간에 끊겨도 받은 만큼은 남는다.
  }
  return list.filter(({ slug }) => got[slug]).length >= counted.length * ENOUGH ? got : null;
}
const GAP_MS = 2100; const FOR_NIGHT = 100; // 1분에 30번을 넘지 않게 쉰다. 매일 밤 작업이 쓸 횟수는 남긴다.
const NOT_MEASURED = ['WEEK_NOT_MEASURED', 'NOT_FOUND']; const rest = (ms) => new Promise((next) => { setTimeout(next, ms); });
/** 지난 주의 답을 받는다. API가 지난 주는 질문 하나씩만 준다. 횟수가 모자라면 멈추고(done: false) 다음에 이어서 받는다. */
export async function fetchPastGoods(client, week, list, { have = {}, skipped = [], save = () => {}, sleep = rest } = {}) {
  const got = { ...have }; const skip = [...skipped]; const state = (done) => ({ got, skipped: skip, done });
  for (const { slug, kind } of list) {
    if (got[slug] || skip.includes(slug)) continue;
    if (client.left.day !== null && Number(client.left.day) <= FOR_NIGHT) return state(false);
    try { got[slug] = slim(await client.get(`/questions/${encodeURIComponent(slug)}/results`, { week }), kind); } catch (e) { if (!NOT_MEASURED.includes(e.code)) throw e; skip.push(slug); }
    save(state(false)); await sleep(GAP_MS);
  }
  return state(true);
}
/** total: 답, talk: 반품을 꺼낸 답, said: 7일 안이라고 말한 답, named: 답에 나온 물건과 브랜드 이름. */
export function countGoods(week, raw) {
  const kinds = KINDS.map(({ key }) => ({ key, questions: 0, answers: {} })); const quotes = [];
  for (const [slug, { kind, responses }] of Object.entries(raw)) {
    const one = kinds.find((k) => k.key === kind); one.questions += 1;
    for (const { m, t, e } of responses) {
      const { talk, said } = findReturnTalk(t); const a = (one.answers[m] ||= { total: 0, talk: 0, said: 0, named: 0 });
      a.total += 1; a.talk += Number(Boolean(talk)); a.said += Number(Boolean(said)); a.named += e.length;
      if (said) quotes.push({ slug, model: m, quote: tidyQuote(said) });
    }
  }
  return { week, kinds: kinds.filter((k) => k.questions), quotes };
}
const DIR = () => join(DATA, 'goods');
export const goodsRaw = (week) => join(DATA, 'raw-goods', `${week}.json`);
/** 답 원문은 한 주에 수 MB라 줄을 나누지 않고 적는다. */
export const keepRaw = (path, value) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, JSON.stringify(value)); };
export const readRaw = (path, empty) => (existsSync(path) ? readJson(path) : empty);
export const saveGoods = (week, raw) => writeJson(join(DIR(), `${week}.json`), { ...countGoods(week, raw), countedAt: new Date().toISOString() });
export const hasGoods = (week) => existsSync(join(DIR(), `${week}.json`));
/** 세어 둔 주. 최근 주부터. */
export const savedGoods = () => (existsSync(DIR()) ? readdirSync(DIR()).filter((f) => f.endsWith('.json')).sort().reverse().map((f) => readJson(join(DIR(), f))) : []);
/** 가장 최근 주의 물건 답을 받아 세고, 어떻게 됐는지 한 줄로 알려 준다. 이미 센 주는 다시 받지 않는다. */
export async function updateGoods(client, week) {
  if (hasGoods(week)) return `${week} 주의 물건 답은 이미 셌어요.`;
  const path = goodsRaw(week); const got = await fetchGoods(client, week, readRaw(path, {}), (now) => keepRaw(path, now));
  if (!got) return `${week} 주의 물건 답은 오늘 다 받을 수 없어요. 다음 날 다시 받아요.`;
  saveGoods(week, got); return `${week} 주: 물건 질문 ${Object.keys(got).length}개를 받아서 셌어요.`;
}
