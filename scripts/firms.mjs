// 로펌 이름마다(/firm/…), 분야마다(/c/…) 여는 쪽의 재료. 이름은 GenRank.com 답의 entities에서, 기한은 법 조문에서 온다.
import { createHash } from 'node:crypto';
import { SHORT_FIRMS } from './firm-names.js';
const LEAST = 2; // 질문 하나에서만 나온 이름은 질문 쪽에서 이미 볼 수 있어 쪽을 따로 만들지 않는다.
const OFFICE = /법무법인|법률사무소|세무법인|노무법인/; const PERSON = /(변호사|세무사|노무사)$/;
/** 사람 이름으로 된 쪽은 만들지 않는다. 괄호 속 소속을 떼고도 로펌이나 사무소 이름이어야 한다. */
export const isOffice = (name) => { const bare = name.replace(/\([^)]*\)/g, '').trim(); return SHORT_FIRMS.has(name) || (OFFICE.test(bare) && !PERSON.test(bare)); };
/** '법무법인 대륜'과 '법무법인(유한) 대륜'은 같은 곳이다. '법무법인 신'과 '법률사무소 신'은 다른 곳이라 합치지 않는다. */
const SAFE_SLUG = /^[\p{L}\p{N}-]+$/u; // 폴더 이름으로 쓴다.
const officeKey = (name) => (SHORT_FIRMS.get(name) || name).replace(/\((유한|유)\)/g, '').replace(/\s+/g, '');
const UNIT_DAYS = { 일: 1, 개월: 365 / 12, 년: 365 };
/** 기한이 짧은 일부터 놓을 때만 쓰는 어림 날수. 실제 날짜는 dates.ts가 센다. */
export const periodDays = (period) => { const [, n, unit] = period.match(/^(\d+)(일|개월|년)$/); return Number(n) * UNIT_DAYS[unit]; };
const shortFirst = (list) => [...list].sort((a, b) => periodDays(a.period) - periodDays(b.period));
/** 이번 주 AI가 질문 둘 이상에 이름을 댄 로펌. 순위를 매기지 않게 가나다순으로 둔다. */
export function firmsOf(counted) {
  const found = new Map();
  for (const c of counted) for (const n of (c.names || []).filter((x) => isOffice(x.name) && SAFE_SLUG.test(x.slug))) {
    const key = officeKey(n.name); const one = found.get(key) || { written: [], matters: [] }; found.set(key, one);
    one.written.push(n); const same = one.matters.find((m) => m.slug === c.slug); // 한 질문에 두 가지로 적히면 더 많은 AI가 쓴 이름을 따른다.
    if (!same) one.matters.push({ ...c, by: n.by, as: n.slug }); else if (n.by > same.by) Object.assign(same, { by: n.by, as: n.slug });
  }
  return [...found.values()].filter((f) => f.matters.length >= LEAST).map(({ written, matters }) => {
    const times = (slug) => written.filter((w) => w.slug === slug).length; const ways = [...new Map(written.map((w) => [w.slug, w])).values()].sort((a, b) => SHORT_FIRMS.has(a.name) - SHORT_FIRMS.has(b.name) || times(b.slug) - times(a.slug) || a.name.length - b.name.length);
    return { name: ways[0].name, slug: ways[0].slug, also: ways.slice(1).map(({ name, slug }) => ({ name, slug })), matters: shortFirst(matters) };
  }).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
}
/** GenRank.com의 분야를 부르는 말. 여기에 없는 새 분야는 말을 정할 때까지 넘어간다. */
const FIELDS = { 'services-legal-labor': ['labor', '노동 사건'], 'services-legal-personal-injury': ['injury', '사고 배상'], 'services-legal-realestate': ['realestate', '부동산 사건'], 'services-legal-divorce': ['divorce', '이혼 사건'], 'services-legal-estate': ['estate', '상속 사건'], 'services-legal-school-violence': ['school', '학교폭력 사건'], 'services-professional-accounting': ['tax', '세금 사건'] };
export const fieldsOf = (counted) => Object.entries(FIELDS).map(([category, [id, name]]) => { const matters = shortFirst(counted.filter((c) => c.category === category)); const add = (k) => matters.reduce((a, m) => a + m.all[k], 0); return { id, name, category, matters, said: add('said'), total: add('total') }; }).filter((f) => f.matters.length >= LEAST);
/** 이름 쪽의 공유 그림 파일 이름. 한글 파일 이름을 피하려고 이름 주소를 짧은 글자로 바꾼다. */
export const ogName = (firm) => `firm-${createHash('sha1').update(firm.slug).digest('hex').slice(0, 8)}`;
/** 기한이 일마다 얼마나 다른지. */
export function spread(matters) {
  const all = [...new Set(matters.map((m) => m.period))]; const [a] = all; const b = all.at(-1); const starts = new Set(matters.map((m) => m.from)).size;
  if (all.length === 1) return { one: true, short: `모두 ${a}`, long: starts > 1 ? `기한은 모두 ${a}이고, 세기 시작하는 날이 달라요.` : `기한은 모두 ${a}이에요.` };
  return all.length === 2 ? { short: `${a} 또는 ${b}`, long: `기한은 무슨 일이냐에 따라 ${a}이거나 ${b}이에요.` } : { short: `${a}부터 ${b}까지`, long: `기한은 무슨 일이냐에 따라 ${a}부터 ${b}까지 달라요.` };
}
