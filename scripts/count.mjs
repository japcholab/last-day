// 답 원문에서 기한을 말했는지 센다. 원문은 data/raw(저장소에 올리지 않음)에, 센 결과와 짧은 인용만 data/weeks에 둔다.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findAskBack } from '../src/ask-back.js';
import { citedPages, findCited } from '../src/cited.js';
import { findDeadlineTalk, findExactDeadline } from '../src/deadline-talk.js';
import { LENGTHS, TAX_SLUG } from '../src/questions.js';
import { SHORT_FIRMS } from './firm-names.js';
export const DATA = process.env.DATA_DIR || 'data';
const QUOTE_MAX = 110;
// 화면에 쓰는 이름과 순서. 판이 바뀌어도(예: Claude Haiku 5.5) 같은 AI로 센다.
const SURFACES = [[/^gpt/i, 'GPT'], [/^claude/i, 'Claude'], [/^gemini/i, 'Gemini'], [/google ai overview/i, '구글 AI 개요'], [/naver ai briefing/i, '네이버 AI 브리핑'], [/naver ai tab/i, '네이버 AI탭']];
export const surfaceOf = (name) => SURFACES.find(([re]) => re.test(name))?.[1] || name;
const orderOf = (name) => { const i = SURFACES.findIndex(([, label]) => label === name); return i < 0 ? SURFACES.length : i; };
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
/** 답 한 편, 이름 하나를 한 줄로 적어 저장한 파일을 사람이 읽을 수 있게 한다. */
const LINE_MAX = 400; const oneLine = (json) => json.replace(/\{\n\s+([^{}[\]]+?)\n\s+\}/g, (all, body) => { const line = `{ ${body.replace(/\n\s+/g, ' ')} }`; return line.length > LINE_MAX ? all : line; });
export function writeJson(path, value) { mkdirSync(join(path, '..'), { recursive: true }); writeFileSync(path, `${oneLine(JSON.stringify(value, null, 1))}\n`); }

/** 표시용 인용: 꾸밈 기호와 각주 번호를 빼고 짧게 자른다. */
export function tidyQuote(sentence, keep) {
  const plain = sentence.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[\d+\]/g, '').replace(/[*_#`>|]/g, '').replace(/<[^>]*>/g, '').replace(/^\s*(?:[-•·]\s*|\d+[.)]\s+)+/, '').replace(/\s+/g, ' ').trim();
  if (plain.length <= QUOTE_MAX) return plain;
  const at = keep ? plain.search(keep) : 0; const from = at + 20 > QUOTE_MAX ? plain.lastIndexOf(' ', at - 60) + 1 : 0;
  return `${from ? '…' : ''}${plain.slice(from, from + QUOTE_MAX).trimEnd()}…`;
}
/** 표의 한 줄처럼 긴 문장보다 짧고 온전한 문장을 인용한다. */
const QUOTE_MIN = 14;
const clearest = (list) => [...list].sort((a, b) => a.length - b.length).find((t) => t.length >= QUOTE_MIN) || list[0];
/** 변호사나 로펌 이름만 센다(세무 질문은 세무사). 협회, 공단, 정부 기관, 찾기 서비스는 뺀다. 이름표에 로펌이라는 말이 빠진 곳은 firm-names.js에 적어 두고 센다. */
const LAW_FIRM = /법무법인|법률사무소|법률그룹|법무그룹|로펌|변호사|김앤장/; const TAX_FIRM = /세무|회계법인/;
const OFFICE = /법무법인|법률사무소|세무법인|회계법인/; const NOT_FIRM = /협회|변호사회|세무사회|공단|센터|검색|찾기|나의 변호사|추천|플랫폼|상담|위원회|법원|지원|^변호사닷컴$/;
export function isFirm(name, slug) {
  if (slug !== TAX_SLUG && SHORT_FIRMS.has(name)) return true;
  const firm = slug === TAX_SLUG ? TAX_FIRM : LAW_FIRM; const bare = name.replace(/\([^)]*\)/g, '');
  return firm.test(name) && ((firm.test(bare) && OFFICE.test(bare)) || !NOT_FIRM.test(name)); // '법무법인 ○○ 의료센터'처럼 로펌의 부서로 적힌 이름은 빼지 않는다.
}
const ASK_QUOTE_MAX = 60;
/** 같은 곳이 이름만 달리 적히면 하나로 센다: '법무법인 대륜'과 '법무법인(유한) 대륜', '보험전문로펌 스카이'와 '스카이 (보험 전문 로펌)'. 사람 이름은 '변호사'를 남겨 로펌과 섞이지 않게 한다. */
const placeOf = (name) => name.replace(/\([^)]*\)/g, '').replace(/[가-힣]*\s*전문\s*로펌/g, '').replace(/법무법인|법률사무소|세무법인|회계법인/g, '').replace(/\s+/g, '') || name;
const firmsIn = (r, slug) => (r.entities || []).filter((e) => e.role === 'answer' && isFirm(e.name, slug));
/** 전화할 말에 넣을 이름. 순위를 매기지 않게 가나다순으로 두고, AI 몇 곳이 댔는지만 함께 적는다. */
function namesIn(result, modelOf) {
  const found = new Map();
  for (const r of result.responses.filter((x) => x.status === 'ok')) for (const e of firmsIn(r, result.question.slug)) {
    const place = placeOf(e.name); const one = found.get(place) || { by: new Set(), written: [] }; one.by.add(modelOf(r)); found.set(place, one);
    const way = one.written.find((w) => w.name === e.name); if (way) way.times += 1; else one.written.push({ name: e.name, slug: e.slug, times: 1 });
  }
  return [...found.values()].map(({ by, written }) => { const [{ name, slug }] = written.sort((a, b) => SHORT_FIRMS.has(a.name) - SHORT_FIRMS.has(b.name) || b.times - a.times || a.name.length - b.name.length); return { name, slug, by: by.size }; }).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
}
/** said: 며칠, 몇 년인지까지 말함. vague: 기한이 있다고만 말함. named: 그 답이 이름을 댄 변호사·로펌의 수. where, when: 어느 지역인지, 언제 있었던 일인지 사람에게 되물음. genrank, here: 출처 목록에 GenRank.com, 이 일력을 적음. */
export function countQuestion(result, lengths = LENGTHS[result.question.slug]) {
  const keep = new RegExp(lengths.map((l) => l.replace(/^(\d+)/, '$1\\s?')).join('|'));
  const nameOf = new Map((result.models || []).map((m) => [m.model_id, m.name]));
  const modelOf = (r) => surfaceOf(nameOf.get(r.model_id) || r.model_id); const names = namesIn(result, modelOf);
  return { text: result.question.text, category: result.question.categories?.[0], firms: names.length, names, answers: result.responses.map((r) => {
    const model = modelOf(r);
    if (r.status !== 'ok' || !r.response_text) return { model, status: r.status === 'ok' ? 'empty' : r.status };
    const exact = findExactDeadline(r.response_text, lengths); const named = firmsIn(r, result.question.slug).length;
    const back = findAskBack(r.response_text); const short = (k, line) => (line && line.length <= ASK_QUOTE_MAX ? { [`${k}Quote`]: line.replace(/^([-*•·]|\d+[.)])\s*/, '') } : {}); // 짧은 문장만 인용으로 남긴다.
    const read = findCited(r.citations); const cited = { ...(read.genrank ? { genrank: true, pages: citedPages(r.citations) } : {}), ...(read.here ? { here: true } : {}) };
    const asks = { ...cited, ...(back.where ? { where: true, ...short('where', back.where) } : {}), ...(back.when ? { when: true, ...short('when', back.when) } : {}) };
    if (exact.length) return { model, status: 'ok', named, ...asks, said: true, quote: tidyQuote(clearest(exact), keep) };
    return { model, status: 'ok', named, ...asks, said: false, ...(findDeadlineTalk(r.response_text).length ? { vague: true } : {}) };
  }).sort((a, b) => orderOf(a.model) - orderOf(b.model)) };
}
export function countWeek(week, slugs) {
  const questions = {};
  for (const slug of slugs) questions[slug] = countQuestion(readJson(join(DATA, 'raw', week, `${slug}.json`)));
  writeJson(join(DATA, 'weeks', `${week}.json`), { week, countedAt: new Date().toISOString(), questions });
  forgetOldNames();
}
/** 이름 목록은 전화할 곳을 고르는 데만 쓰므로 가장 최근 주에만 남긴다. 지난 주 파일에는 수와 짧은 인용만 둔다. */
function forgetOldNames() {
  for (const { questions, ...rest } of savedWeeks().slice(1)) if (Object.values(questions).some((q) => q.names)) writeJson(join(DATA, 'weeks', `${rest.week}.json`), { ...rest, questions: Object.fromEntries(Object.entries(questions).map(([slug, { names, category, ...counted }]) => [slug, counted])) });
}
export function savedWeeks() {
  const dir = join(DATA, 'weeks'); if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().map((f) => readJson(join(dir, f)));
}
/** panel: 지금 측정하는 AI만 센다. 지난 주에는 지금 측정하지 않는 AI의 답도 있다. */
export const tally = (question, panel) => { const ok = question.answers.filter((a) => a.status === 'ok' && (!panel || panel.includes(a.model))); return { said: ok.filter((a) => a.said).length, total: ok.length, named: ok.reduce((n, a) => n + (a.named || 0), 0), where: ok.filter((a) => a.where).length, when: ok.filter((a) => a.when).length, genrank: ok.filter((a) => a.genrank).length, here: ok.filter((a) => a.here).length }; };
export const panelOf = (week) => [...new Set(Object.values(week.questions).flatMap((q) => q.answers.map((a) => a.model)))];
