import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { AIS } from '../dist/js/ais.js'; import { CASES, COUNTED } from '../dist/js/cases.js'; import { MEASURED } from '../dist/js/measured.js';
const MEASURED_AIS = AIS.filter((a) => MEASURED.ais.some((x) => x.model === a.model)); // GenRank.com이 재는 AI가 줄어도 매일 갱신이 멈추지 않게, 이번 주에 잰 AI만 본다.
import * as states from '../dist/js/states.js'; import { notUsualText, PARTS, sourceText } from '../dist/js/view.js'; import { isOffDay } from '../dist/js/core.js';
const paths = readdirSync('dist', { recursive: true }).map(String).filter((p) => p.endsWith('index.html')).map((p) => p.replaceAll('\\', '/').replace('index.html', ''));
const html = new Map(paths.map((p) => [p, readFileSync(`dist/${p}index.html`, 'utf8')])); const pick = (re) => [...html.values()].map((h) => h.match(re)?.[1]);
describe('따로 열리는 주소', () => {
  it('일, 질문, AI, 날짜마다 쪽이 있다', () => { CASES.forEach((c) => expect(html.has(`${c.id}/`)).toBe(true)); COUNTED.forEach((c) => expect(html.has(`q/${c.slug}/`)).toBe(true)); MEASURED_AIS.forEach((a) => expect(html.has(`ai/${a.id}/`)).toBe(true)); expect(html.has('d/2026-12-22/')).toBe(true); });
  it('제목, 설명, 대표 주소가 쪽마다 모두 다르다', () => { for (const re of [/<title>([^<]+)/, /name="description" content="([^"]+)/, /rel="canonical" href="([^"]+)/]) { const all = pick(re); expect(all.every(Boolean)).toBe(true); expect(new Set(all).size).toBe(paths.length); } });
  it('공유 그림 파일이 실제로 있다', () => { const all = pick(/og:image" content="[^"]*?\/(og\/[^"]+)/); expect(all.every((f) => f && existsSync(`dist/${f}`))).toBe(true); });
  it('검색을 막지 않고, 쪽마다 GenRank.com 출처와 측정 주가 첫 HTML에 있다', () => { for (const h of html.values()) { expect(/noindex/.test(h)).toBe(false); expect(h.includes('AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>')).toBe(true); expect(/\d+월 \d+일 주 측정/.test(h)).toBe(true); } });
  it('질문 쪽은 그 질문의 GenRank.com 답으로 간다', () => COUNTED.forEach((c) => expect(html.get(`q/${c.slug}/`).includes(`https://www.genrank.com/ko-kr/q/${c.slug}`)).toBe(true)));
  it('sitemap.xml에는 쉬는 날을 뺀 모든 쪽이 한 번씩 있다', () => { const listed = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https?:\/\/[^/]+\/(?:last-day\/)?([^<]*)<\/loc>/g)].map(([, p]) => decodeURI(p)); expect(new Set(listed).size).toBe(listed.length); expect([...listed].sort()).toEqual(paths.filter((p) => !(p.startsWith('d/') && isOffDay(p.slice(2, 12)))).sort()); expect(listed.length > 60).toBe(true); });
  it('안에서 거는 주소가 모두 열린다', () => { for (const [p, h] of html) for (const [, href] of h.matchAll(/href="(\.\.?\/[^"#]*)"/g)) { const to = decodeURIComponent(new URL(href, `http://x/${p}`).pathname.slice(1)); expect([p, href, existsSync(`dist/${to}`)]).toEqual([p, href, true]); } });
});
describe('첫 HTML의 글', () => {
  it('내용 없는 칸과 예시 문구가 없다', () => { for (const [p, h] of html) { const body = h.slice(h.indexOf('<body')).replace(/<(span|div|i)[^>]*(aria-hidden="true"|style="width:[^"]*%")[^>]*><\/\1>|<span class="six".*?<\/span>/g, ''); expect([p, body.match(/<(p|a|ul|ol|li|div|span|section|h2|b|small|td|th)\b[^>]*>\s*<\/\1>/)?.[0]]).toEqual([p, undefined]); expect([p, /예시/.test(body)]).toEqual([p, false]); } });
  it('사진첩은 3년이 아닌 일과 그 기한을 사진을 고르기 전에 알린다', () => { for (const c of CASES) expect([c.id, notUsualText.includes(c.name)]).toEqual([c.id, c.months !== 36]); expect(notUsualText.startsWith('부당해고, 빚이 있는 상속, 산재 불승인, 학교폭력 처분은 90일이나 3개월이라 훨씬 먼저 끝나요. 이혼 재산분할은 2년, 못 받은 전세 보증금은 10년이에요.')).toBe(true); expect(html.get('').includes(notUsualText)).toBe(true); });
  it('첫 화면에 적은 편수가 어떤 질문의 답인지 같은 화면에 적는다', () => { const n = MEASURED.law.total; for (const p of ['', 'd/2026-12-28/']) expect([p, html.get(p).includes(`맨 위의 ${n}편은 기한이 2년 이상인 변호사 질문 ${COUNTED.length - 5}개의 답이에요.`)]).toEqual([p, true]); });
  it('3년이 아닌 일의 쪽에는 3년인 기한 이야기가 달력 칸에 없다', () => CASES.filter((c) => c.months !== 36).forEach((c) => expect([c.id, html.get(`${c.id}/`).includes('id="year"')]).toEqual([c.id, false])));
  it('고르는 말은 휴대폰 한 줄에 들어가게 18자를 넘지 않는다', () => expect(CASES.filter((c) => c.phrase.length > 18).map((c) => c.phrase)).toEqual([]));
  it('첫 화면에는 숨겨 둔 예시 결과가 없다', () => { const home = html.get(''); expect(/<(section|p|ul|div)[^>]* hidden/.test(home)).toBe(false); expect(home.includes('장</b> 남았어요')).toBe(false); });
  it('첫 화면은 AI 답을 센 구역이 먼저, 일마다 있는 쪽은 전화할 말과 할 일이 먼저 온다', () => { const order = (p) => [...html.get(p).matchAll(/<section[^>]* data-part="([^"]+)"/g)].map(([, part]) => part); expect(order('')).toEqual(PARTS.day); CASES.forEach((c) => expect(order(`${c.id}/`)).toEqual(PARTS.mine.filter((part) => part !== 'until'))); expect([...PARTS.day].sort()).toEqual([...PARTS.mine].sort()); });
  it('질문과 답이 구조화 데이터로도 있고 화면의 기한과 같다', () => { for (const [p, h] of html) { const ld = h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1]; if (p.startsWith('ai/')) continue; const data = JSON.parse(ld); expect(data['@type']).toBe(p ? 'FAQPage' : 'WebApplication'); } COUNTED.forEach((c) => expect(html.get(`q/${c.slug}/`).match(/ld\+json">(.*?)<\/script>/)[1].includes(`${c.period} 안이에요(${c.law})`)).toBe(true)); });
  it('AI가 읽는 한 장(llms.txt)에 일과 질문이 모두 있다', () => { const text = readFileSync('dist/llms.txt', 'utf8'); CASES.forEach((c) => expect(text.includes(`/${c.id}/): ${c.right}은`)).toBe(true)); COUNTED.forEach((c) => expect(text.includes(`/q/${c.slug}/): `)).toBe(true)); });
});
describe('AI마다 센 값', () => {
  const add = (k, f) => MEASURED.ais.reduce((a, x) => a + x[k][f], 0);
  it('AI별 합이 전체 합과 같다', () => { expect(add('law', 'said')).toBe(MEASURED.law.said); expect(add('law', 'total')).toBe(MEASURED.law.total); expect(add('law', 'named')).toBe(MEASURED.law.named); expect(add('long', 'said')).toBe(MEASURED.longWeeks.said); });
  it('AI 쪽의 제목은 변호사 질문만 센 수다', () => MEASURED_AIS.forEach((a) => { const { law } = MEASURED.ais.find((x) => x.model === a.model); expect(html.get(`ai/${a.id}/`).includes(`<title>${a.model}에게 변호사를 물으면 기한도 알려 줄까요? ${law.total}편 중 ${law.said}편 |`)).toBe(true); }));
});
describe('화면에 적는 상태', () => {
  it('느림, 실패, 한도 초과, 새 오류마다 다른 말을 한다', () => { const week = '12월 20일 주'; const all = [sourceText.slow, sourceText.failed, sourceText.status({ ok: false, code: 'QUOTA_EXCEEDED' }), sourceText.status({ ok: false, code: 'UNAVAILABLE' }), sourceText.status({ ok: false, code: 'NEW' })]; expect(new Set(all).size).toBe(5); expect(sourceText.status({ ok: true })).toBe(''); expect(states.oldWeek(week).includes(week)).toBe(true); });
  it('README의 표에 적은 말이 화면의 말과 같다', () => { const readme = readFileSync('README.md', 'utf8'); const head = (text) => text.split(' 화면의 답은')[0]; for (const text of [states.apiError('UNAVAILABLE', ''), states.apiError('QUOTA_EXCEEDED', ''), states.slowAnswer, states.checkFailed(''), states.emptyAnswer, states.movedOver('나흘'), states.photoWithoutDay]) expect([head(text), readme.includes(head(text))]).toEqual([head(text), true]); });
});
