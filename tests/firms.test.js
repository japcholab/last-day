import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { fieldsOf, firmsOf, isOffice, ogName, periodDays } from '../scripts/firms.mjs';
import { CASES, COUNTED, namesFor } from '../dist/js/cases.js'; import { answerBlock, callBlock, gapLine } from '../dist/js/view.js'; import { solve } from '../dist/js/core.js'; import { emptyAnswer, noDeadline, vagueAnswer } from '../dist/js/states.js';
const named = (...names) => names.map((name) => ({ name, slug: name.replace(/[()\s]+/g, '-'), by: 1 }));
const asked = (slug, period, names, category = 'services-legal-labor') => ({ slug, name: slug, period, from: '그날', law: '법', names, category, said: 1, total: 6, all: { said: 2, total: 48 } });
const page = (path) => readFileSync(`dist/${path}index.html`, 'utf8');
describe('로펌 이름 고르기', () => {
  it('사람 이름과 업체 찾기 서비스는 빼고 로펌과 사무소만 고른다', () => {
    expect(['법무법인 하나', '김·이 법률사무소', '법무법인(유한) 하나', '세무법인 하나 (병원 전문)', '법무법인 하나 변호사무소'].map(isOffice)).toEqual([true, true, true, true, true]);
    expect(['홍길동 변호사', '홍길동 변호사 (법무법인 하나)', '홍길동 대표 변호사', '법무법인 하나 홍길동 변호사', '변호사찾기'].map(isOffice)).toEqual([false, false, false, false, false]);
  });
  it("'(유한)'만 다른 이름은 한 곳으로, 법무법인과 법률사무소는 다른 곳으로 센다", () => {
    const list = firmsOf([asked('a', '3년', named('법무법인 하나', '법률사무소 둘')), asked('b', '90일', named('법무법인(유한) 하나', '법무법인 둘')), asked('c', '2년', named('법무법인 하나'))]);
    expect(list.map((f) => [f.name, f.matters.map((m) => m.slug), f.also.map((x) => x.name)])).toEqual([['법무법인 하나', ['b', 'c', 'a'], ['법무법인(유한) 하나']]]);
  });
  it('로펌이라는 말을 빼고 적힌 이름은 온전한 이름과 한 곳으로 센다', () => {
    const list = firmsOf([asked('a', '3년', named('대륜', '보상과배상')), asked('b', '90일', named('법무법인(유한) 대륜')), asked('c', '2년', named('보상과배상'))]);
    expect(list.map((f) => [f.name, f.matters.map((m) => m.slug)])).toEqual([['법무법인(유한) 대륜', ['b', 'a']], ['보상과배상', ['c', 'a']]]); expect(['보상과배상', '노무SOS'].map(isOffice)).toEqual([true, false]);
  });
  it('한 질문에 두 가지로 적힌 이름은 그 일을 한 번만 적고 더 많은 AI의 수를 쓴다', () => { const twice = [{ name: '법무법인 하나', slug: 'a-1', by: 2 }, { name: '법무법인(유한) 하나', slug: 'a-2', by: 3 }]; const [f] = firmsOf([asked('a', '3년', twice), asked('b', '90일', [twice[0]])]); expect(f.matters.map((m) => [m.slug, m.by, m.as])).toEqual([['b', 2, 'a-1'], ['a', 3, 'a-2']]); expect(f.also.map((x) => x.slug)).toEqual(['a-2']); });
  it('질문 하나에서만 나온 이름은 쪽을 만들지 않고, 이름이 없는 주에도 멈추지 않는다', () => { expect(firmsOf([asked('a', '3년', named('법무법인 하나')), asked('b', '3년', [])])).toEqual([]); expect(firmsOf([])).toEqual([]); });
  it('기한이 짧은 일부터 놓는다', () => { expect(['10년', '3개월', '90일', '2년'].sort((a, b) => periodDays(a) - periodDays(b))).toEqual(['90일', '3개월', '2년', '10년']); });
  it('질문이 둘 이상인 분야만 고르고 모르는 분야는 넘어간다', () => {
    const list = fieldsOf([asked('a', '3년', []), asked('b', '90일', []), asked('c', '3개월', [], 'services-legal-estate'), asked('d', '1년', [], 'new-field'), asked('e', '2년', [], 'new-field')]);
    expect(list.map((f) => [f.id, f.matters.map((m) => m.slug), f.said, f.total])).toEqual([['labor', ['b', 'a'], 4, 96]]);
  });
});
describe('이름과 분야마다 여는 쪽', () => {
  const firms = firmsOf(COUNTED); const fields = fieldsOf(COUNTED);
  it('이름마다 일과 기한, GenRank.com의 답과 이름 쪽이 있다', () => { for (const f of firms) { const h = page(`firm/${f.slug}/`); expect(h.includes(`https://www.genrank.com/ko-kr/e/${encodeURIComponent(f.slug)}"`)).toBe(true); for (const m of f.matters) expect([f.name, m.slug, h.includes(`<small>${m.from}부터 ${m.period}</small>`), h.includes(`https://www.genrank.com/ko-kr/q/${m.slug}"`)]).toEqual([f.name, m.slug, true, true]); } });
  it('일을 누르면 그 이름을 골라 둔 채 내 날짜를 넣는 쪽으로 간다', () => { for (const f of firms) for (const m of f.matters.filter((x) => x.caseId)) { expect([f.name, m.slug, page(`firm/${f.slug}/`).includes(`href="../../${m.caseId}/?firm=${encodeURIComponent(m.as)}"`)]).toEqual([f.name, m.slug, true]); expect(namesFor(CASES.find((c) => c.id === m.caseId)).some((n) => n.slug === m.as)).toBe(true); } });
  it('같은 일의 다른 질문에서 나온 이름으로 넘어와도 고르는 칸에 한 번만 있고 골라져 있다', () => { const item = { ...CASES.find((c) => c.id === 'wage'), names: named('법무법인 하나', '법무법인 둘') }; const r = solve(item, item.example, '2026-12-25'); const options = (firm) => [...callBlock(item, item.example, r, firm).matchAll(/<option value="([^"]+)"( selected)?>/g)].map(([, slug, on]) => (on ? `*${slug}` : slug)); expect(options(named('법무법인 셋')[0])).toEqual(['*법무법인-셋', '법무법인-하나', '법무법인-둘']); expect(options(item.names[1])).toEqual(['법무법인-하나', '*법무법인-둘']); expect(options()).toEqual(['법무법인-하나', '법무법인-둘']); });
  it('검증된 추천이 아니고 그 로펌이 만든 쪽이 아니라고 적는다', () => { for (const f of firms) { const h = page(`firm/${f.slug}/`); expect(h.includes('검증된 추천은 아니에요') && h.includes('이름이 적힌 로펌이 만들거나 부탁한 쪽이 아니에요')).toBe(true); } });
  it('분야마다 그 분야의 질문이 모두 있고 GenRank.com 분야 쪽으로 간다', () => { expect(fields.length > 0).toBe(true); for (const f of fields) { const h = page(`c/${f.id}/`); expect(h.includes(`https://www.genrank.com/ko-kr/c/${f.category}"`)).toBe(true); for (const m of f.matters) expect([m.slug, h.includes(`href="../../q/${m.slug}/"`), h.includes(`https://www.genrank.com/ko-kr/q/${m.slug}"`)]).toEqual([m.slug, true, true]); } });
  it('첫 화면에서 이름과 분야를 고를 수 있다', () => { const home = page(''); for (const f of firms) expect([f.name, home.includes(`href="./firm/${f.slug}/"`)]).toEqual([f.name, true]); for (const f of fields) expect([f.id, home.includes(`href="./c/${f.id}/"`)]).toEqual([f.id, true]); });
  it('새 이름이라 그림을 아직 그리지 않았으면 이름 쪽의 공통 그림을 쓴다', () => { expect(existsSync('dist/og/firm.png')).toBe(true); for (const f of firms) { const own = existsSync(`dist/og/${ogName(f)}.png`); expect([f.name, page(`firm/${f.slug}/`).includes(`/og/${own ? ogName(f) : 'firm'}.png"`)]).toEqual([f.name, true]); } });
});
describe('없는 주소', () => {
  it('오늘 장으로 가는 길을 적고, 어느 깊이에서 열려도 주소가 맞는다', () => { const h = readFileSync('dist/404.html', 'utf8'); expect(h.includes('이번 주 AI 답에 나오지 않은 이름')).toBe(true); const inside = [...h.matchAll(/(?:href|src)="([^"]+)"/g)].map(([, u]) => u).filter((u) => !/^https?:|^tel:/.test(u)); expect(inside.length > 3).toBe(true); expect(inside.every((u) => u.startsWith('/'))).toBe(true); });
});
describe('질문 쪽의 주의할 점', () => {
  it('기한을 말하지 않은 AI는 까닭마다 한 줄에 모은다: 같은 말이 여섯 번 되풀이되면 빈 칸처럼 보인다', () => {
    for (const c of COUNTED) {
      const list = answerBlock(c).match(/<ul class="who">.*?<\/ul>/s)?.[0]; if (!list) continue; const said = c.answers.filter((a) => a.status === 'ok' && a.said);
      expect([c.slug, (list.match(/<q>/g) || []).length]).toEqual([c.slug, said.length]); expect([c.slug, c.answers.filter((a) => !list.includes(a.model)).map((a) => a.model)]).toEqual([c.slug, []]); // 숨기는 AI는 없다.
      for (const why of [noDeadline, vagueAnswer, emptyAnswer]) expect([c.slug, why, list.split(why).length - 1 <= 1]).toEqual([c.slug, why, true]);
    }
    const mixed = answerBlock({ slug: 'a', said: 1, total: 3, weeks: [], answers: [{ model: 'GPT', status: 'ok', said: false }, { model: 'Claude', status: 'ok', said: true, quote: '3년 안에' }, { model: 'Gemini', status: 'ok', said: false }, { model: '구글 AI 개요', status: 'empty', said: false }] }).match(/<ul class="who">.*?<\/ul>/s)[0].replace(/<\/li>/g, '|').replace(/<[^>]+>/g, '');
    expect(mixed).toBe(`Claude3년 안에|GPT, Gemini${noDeadline}|구글 AI 개요${emptyAnswer}|`);
  });
  it('절반이 넘는 답이 기한을 말했으면 적다는 뜻의 만을 붙이지 않는다', () => { const line = (said, total) => answerBlock({ slug: 'a', said, total, answers: [], weeks: [] }).replace(/<\/?a\b[^>]*>/g, '').match(/<span>AI 답 ([^<]+)<\/span>/)[1]; expect([5, 3, 6, 0].map((said) => line(said, 6))).toEqual(['6편 중 5편이 정확한 기한을 말했어요.', '6편 중 3편만 정확한 기한을 말했어요.', '6편 중 6편 모두 정확한 기한을 말했어요.', '6편 중 한 편도 몇 년, 며칠인지 말하지 않았어요.']); const places = (said) => gapLine({ slug: 'a', said, total: 6 }).match(/<b>([^<]+)<\/b>/)[1]; expect([5, 2].map(places)).toEqual(['5곳이', '2곳만']); });
  it('일마다 적은 주의할 점이 그 일의 질문 쪽과 구조화 데이터에도 있다', () => { for (const c of COUNTED.filter((x) => x.caseId)) { const { trap } = CASES.find((k) => k.id === c.caseId); const h = page(`q/${c.slug}/`); expect([c.slug, h.split(trap).length - 1 >= 2]).toEqual([c.slug, true]); } });
});
