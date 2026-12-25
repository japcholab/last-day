import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from './expect.js';
import { AIS } from '../dist/js/ais.js'; import { CASES, COUNTED, fromOf } from '../dist/js/cases.js'; import { MEASURED } from '../dist/js/measured.js';
const MEASURED_AIS = AIS.filter((a) => MEASURED.ais.some((x) => x.model === a.model)); // GenRank.com이 재는 AI가 줄어도 매일 갱신이 멈추지 않게, 이번 주에 잰 AI만 본다.
import * as states from '../dist/js/states.js'; import { notUsualText, PARTS, sourceText } from '../dist/js/view.js'; import { isOffDay, periodOf } from '../dist/js/core.js';
const paths = readdirSync('dist', { recursive: true }).map(String).filter((p) => p.endsWith('index.html')).map((p) => p.replaceAll('\\', '/').replace('index.html', ''));
const html = new Map(paths.map((p) => [p, readFileSync(`dist/${p}index.html`, 'utf8')])); const pick = (re) => [...html.values()].map((h) => h.match(re)?.[1]);
describe('따로 열리는 주소', () => {
  it('일, 질문, AI, 날짜마다 쪽이 있다', () => { CASES.forEach((c) => expect(html.has(`${c.id}/`)).toBe(true)); COUNTED.forEach((c) => expect(html.has(`q/${c.slug}/`)).toBe(true)); MEASURED_AIS.forEach((a) => expect(html.has(`ai/${a.id}/`)).toBe(true)); expect(html.has('d/2026-12-22/')).toBe(true); });
  it('제목, 설명, 대표 주소가 쪽마다 모두 다르다', () => { for (const re of [/<title>([^<]+)/, /name="description" content="([^"]+)/, /rel="canonical" href="([^"]+)/]) { const all = pick(re); expect(all.every(Boolean)).toBe(true); expect(new Set(all).size).toBe(paths.length); } });
  it('일마다 여는 쪽의 설명과 AI가 읽는 한 장은 무엇을, 언제부터, 얼마 동안 할 수 있는지 한 문장으로 적는다', () => { const llms = readFileSync('dist/llms.txt', 'utf8'); CASES.forEach((c) => { const line = `${c.right.replace('마지막 날', '기간')}은 ${fromOf(c)}부터 ${periodOf(c)}이에요(${c.law}).`; const h = html.get(`${c.id}/`); expect([c.id, h.match(/name="description" content="([^"]+)/)[1].startsWith(line), h.match(/ld\+json">(.*?)<\/script>/)[1].includes(line), llms.includes(line)]).toEqual([c.id, true, true, true]); }); });
  it('공유 그림 파일이 실제로 있다', () => { const all = pick(/og:image" content="[^"]*?\/(og\/[^"]+)/); expect(all.every((f) => f && existsSync(`dist/${f}`))).toBe(true); });
  it('검색을 막지 않고, 쪽마다 GenRank.com 출처와 측정 주가 첫 HTML에 있다', () => { for (const h of html.values()) { expect(/noindex/.test(h)).toBe(false); expect(h.includes('AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>')).toBe(true); expect(/\d+월 \d+일 주 측정/.test(h)).toBe(true); } });
  it('검색 결과와 공유 글에 뜨는 설명에 편수를 적으면 언제 잰 것인지도 함께 적는다', () => { for (const [p, h] of html) { const desc = h.match(/name="description" content="([^"]+)/)[1]; if (/\d편/.test(desc)) expect([p, /\d+월 \d+일 주(, \d+주)? 측정/.test(desc)]).toEqual([p, true]); } });
  it('AI 답을 센 문장마다 그 답이 있는 GenRank.com 쪽이 그 문장이나 바로 다음 문단에서 열린다', () => {
    const COUNT = /[\d,]+(<\/b>)?(편|번 댔)/; const PIECE = /<(p|ul|table|h2|h3|details|blockquote|div)\b[^>]*>(?:(?!<(?:p|ul|table|h2|h3|details|blockquote|div)\b)[\s\S])*/g; const missing = [];
    for (const [p, h] of html) {
      const pieces = h.slice(h.indexOf('<main'), h.indexOf('<footer')).match(PIECE) || [];
      pieces.forEach((piece, i) => { if (COUNT.test(piece.replace(/<a [^>]*>/g, '')) && ![piece, pieces[i + 1] || ''].some((x) => x.includes('https://www.genrank.com/ko-kr/'))) missing.push(`${p || '첫 쪽'}: ${piece.replace(/<[^>]+>/g, '').slice(0, 60)}`); });
    }
    expect(missing).toEqual([]);
  });
  it('질문 쪽은 그 질문의 GenRank.com 답으로 간다', () => COUNTED.forEach((c) => expect(html.get(`q/${c.slug}/`).includes(`https://www.genrank.com/ko-kr/q/${c.slug}`)).toBe(true)));
  it('sitemap.xml에는 쉬는 날을 뺀 모든 쪽이 한 번씩 있다', () => { const listed = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https?:\/\/[^/]+\/(?:last-day\/)?([^<]*)<\/loc>/g)].map(([, p]) => decodeURI(p)); expect(new Set(listed).size).toBe(listed.length); expect([...listed].sort()).toEqual(paths.filter((p) => !(p.startsWith('d/') && isOffDay(p.slice(2, 12)))).sort()); expect(listed.length > 60).toBe(true); });
  it('안에서 거는 주소가 모두 열린다', () => { for (const [p, h] of html) for (const [, href] of h.matchAll(/href="(\.\.?\/[^"#]*)"/g)) { const to = decodeURIComponent(new URL(href, `http://x/${p}`).pathname.slice(1)); expect([p, href, existsSync(`dist/${to}`)]).toEqual([p, href, true]); } });
});
describe('첫 HTML의 글', () => {
  it('내용 없는 칸과 예시 문구가 없다', () => { for (const [p, h] of html) { const body = h.slice(h.indexOf('<body')).replace(/<(span|div|i)[^>]*(aria-hidden="true"|style="width:[^"]*%")[^>]*><\/\1>|<span class="six".*?<\/span>/g, ''); expect([p, body.match(/<(p|a|ul|ol|li|div|span|section|h2|b|small|td|th)\b[^>]*>\s*<\/\1>/)?.[0]]).toEqual([p, undefined]); expect([p, /예시/.test(body)]).toEqual([p, false]); } });
  it('사진첩은 3년이 아닌 일과 그 기한을 사진을 고르기 전에 알린다', () => { for (const c of CASES) expect([c.id, notUsualText.includes(c.name)]).toEqual([c.id, c.months !== 36]); expect(notUsualText.startsWith('택배 반품은 7일, 부당해고, 빚이 있는 상속, 산재 불승인, 학교폭력 처분은 90일이나 3개월이라 훨씬 먼저 끝나요. 이혼 재산분할은 2년, 못 받은 전세 보증금은 10년이에요.')).toBe(true); expect(html.get('').includes(notUsualText)).toBe(true); });
  it('일마다 여는 쪽의 사진첩 예시는 3년이 아니라 그 일의 기한으로 센 것이다', () => CASES.forEach((c) => { const h = html.get(`${c.id}/`); const wall = h.slice(h.indexOf('id="album-wall"'), h.indexOf('id="album-note"')); const said = [...wall.matchAll(/찍은 사진, [^."]+\. (\S+) 기한이면/g)].map((m) => m[1]); expect([c.id, said, h.includes(`찍은 날부터 ${periodOf(c)}을 셌을 때`)]).toEqual([c.id, [periodOf(c), periodOf(c), periodOf(c)], true]); expect((wall.match(/지났어요/g) || []).length).toBe(1); }));
  it('첫 화면에 적은 편수가 어떤 질문의 답인지 같은 화면에 적는다', () => { const { goods } = MEASURED; for (const p of ['', 'd/2026-12-28/']) expect([p, html.get(p).replace(/<\/?a\b[^>]*>/g, '').includes(`맨 위의 ${goods.total.toLocaleString('ko-KR')}편은 전자기기, 옷, 화장품처럼 택배로 받는 물건을 추천해 달라는 질문 ${goods.questions}개의 답이에요.`)]).toEqual([p, true]); });
  it('첫 화면에서 더 늦게 끝날 수 있다고 적을 때는 어떤 일이 그런지 함께 적는다', () => { for (const p of ['', 'd/2026-12-28/']) expect([p, html.get(p).includes('>월급, 배상, 보험금, 보증금은 그사이 소송을 냈거나 상대가 갚겠다고 했다면 더 늦게 끝날 수 있어요.<')]).toEqual([p, true]); });
  it('AI 답, 전화할 말, 할 일 구역은 어떤 일의 이야기인지 그 자리에서 말한다', () => { const part = (h, name) => h.slice(h.indexOf(`data-part="${name}"`), h.indexOf('</section>', h.indexOf(`data-part="${name}"`))); for (const c of [...CASES, { id: '', name: CASES[0].name }]) for (const name of ['answer', 'call', 'steps']) { const text = part(html.get(c.id ? `${c.id}/` : ''), name).replace(/<select[\s\S]*?<\/select>/g, ''); expect([c.id, name, text.includes(c.name)]).toEqual([c.id, name, true]); } });
  it('첫 화면은 고르기 전이라 어떤 일로 적어 뒀는지 말하고, 일마다 여는 쪽에는 적지 않는다', () => { const note = '택배 반품으로 먼저 적어 뒀어요. 위에서 일을 고르면 그 일로 바뀌어요.'; for (const p of ['', 'd/2026-12-28/']) expect([p, html.get(p).includes(note)]).toEqual([p, true]); CASES.forEach((c) => expect([c.id, html.get(`${c.id}/`).includes(note)]).toEqual([c.id, false])); });
  it('3년이 아닌 일의 쪽에는 3년인 기한 이야기가 달력 칸에 없다', () => CASES.filter((c) => c.months !== 36).forEach((c) => expect([c.id, html.get(`${c.id}/`).includes('id="year"')]).toEqual([c.id, false])));
  it('고르는 말은 휴대폰 한 줄에 들어가게 18자를 넘지 않는다', () => expect(CASES.filter((c) => c.phrase.length > 18).map((c) => c.phrase)).toEqual([]));
  it('첫 화면에는 숨겨 둔 예시 결과가 없다', () => { const home = html.get(''); expect(/<(section|p|ul|div)[^>]* hidden/.test(home)).toBe(false); expect(home.includes('장</b> 남았어요')).toBe(false); });
  it('일마다 여는 쪽은 날짜를 고르기 전에 남은 장수나 마지막 날을 적지 않고, 법이 정한 기한과 언제부터 세는지를 적는다', () => CASES.forEach((c) => { const h = html.get(`${c.id}/`); const pad = h.slice(h.indexOf('id="pad"'), h.indexOf('id="stack"')); expect([c.id, h.includes('id="result"'), h.includes('장</b> 남았어요'), pad.includes(`>${periodOf(c)}</p>`), pad.includes(`${fromOf(c)}부터`)]).toEqual([c.id, false, false, true, true]); }));
  it('날짜를 고르기 전의 전화할 말에는 어느 날로 적었는지 말하고, 복사 대신 날짜를 고르게 한다', () => { for (const p of ['', ...CASES.map((c) => `${c.id}/`)]) expect([p, new RegExp(`>\\d{4}년 \\d+월 \\d+일의 일로 적어 뒀어요\\. ${p ? '날짜를' : '날짜와 일을'} 고르면 바뀌어요`).test(html.get(p)), html.get(p).includes('id="copy-call"')]).toEqual([p, true, false]); });
  it('질문의 수를 일의 수처럼 적지 않는다', () => { for (const [p, h] of html) expect([p, /(사건|배상|세금 문제|마지막 날|댄 일은)( |<b>)*\d+가지/.test(h)]).toEqual([p, false]); });
  it('일마다 여는 쪽에서는 기한 바로 다음에 날짜를 고르는 칸이 온다', () => CASES.forEach((c) => { const h = html.get(`${c.id}/`); const between = h.slice(h.indexOf('id="stack"'), h.indexOf('id="date"')); expect([c.id, /<(a|button) /.test(between)]).toEqual([c.id, false]); }));
  it('일마다 여는 쪽에 숨겨 둔 첫 화면의 말이 없다', () => CASES.forEach((c) => { const h = html.get(`${c.id}/`); expect([c.id, /<(section|p|ul|div|label|button)[^>]* hidden/.test(h), h.includes('맨 위의'), h.includes('갚겠다고 했다면')]).toEqual([c.id, false, false, false]); }));
  it('첫 화면에서 AI 답 붙여 넣기와 추천받은 이름으로 바로 갈 수 있고, 이번 주에 나온 이름이 없으면 이름 쪽 바로 가기도 없다', () => { const home = html.get(''); const hasFirms = paths.some((p) => p.startsWith('firm/')); for (const [id, shown] of [['paste-here', true], ['firms', hasFirms]]) expect([id, home.includes(`href="#${id}"`), home.includes(`id="${id}"`)]).toEqual([id, shown, shown]); });
  it('첫 화면은 AI 답을 센 구역이 먼저, 일마다 있는 쪽은 전화할 말과 할 일이 먼저 온다', () => { const order = (p) => [...html.get(p).matchAll(/<section[^>]* data-part="([^"]+)"/g)].map(([, part]) => part); expect(order('')).toEqual(PARTS.day); CASES.forEach((c) => expect(order(`${c.id}/`)).toEqual(PARTS.mine.filter((part) => part !== 'until'))); expect([...PARTS.day].sort()).toEqual([...PARTS.mine].sort()); });
  it('질문과 답이 구조화 데이터로도 있고 화면의 기한과 같다', () => { for (const [p, h] of html) { const ld = h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1]; if (p.startsWith('ai/')) continue; const data = JSON.parse(ld); expect(data['@type']).toBe(p ? 'FAQPage' : 'WebApplication'); } COUNTED.forEach((c) => expect(html.get(`q/${c.slug}/`).match(/ld\+json">(.*?)<\/script>/)[1].includes(`${c.period} 안이에요(${c.law})`)).toBe(true)); });
  it('AI가 읽는 한 장(llms.txt)에 일과 질문이 모두 있다', () => { const text = readFileSync('dist/llms.txt', 'utf8'); CASES.forEach((c) => expect(text.includes(`/${c.id}/): `)).toBe(true)); COUNTED.forEach((c) => expect(text.includes(`/q/${c.slug}/): `)).toBe(true)); });
});
describe('AI마다 센 값', () => {
  const add = (k, f) => MEASURED.ais.reduce((a, x) => a + x[k][f], 0);
  it('AI별 합이 전체 합과 같다', () => { expect(add('law', 'said')).toBe(MEASURED.law.said); expect(add('law', 'total')).toBe(MEASURED.law.total); expect(add('law', 'named')).toBe(MEASURED.law.named); expect(add('long', 'said')).toBe(MEASURED.longWeeks.said); });
  it('AI 쪽의 제목은 변호사 질문만 센 수다', () => MEASURED_AIS.forEach((a) => { const { law } = MEASURED.ais.find((x) => x.model === a.model); expect(html.get(`ai/${a.id}/`).includes(`<title>${a.model}에게 변호사를 물으면 기한도 알려 줄까요? ${law.total}편 중 ${law.said}편 |`)).toBe(true); }));
});
describe('화면에 적는 상태', () => {
  it('느림, 실패, 한도 초과, 새 오류마다 다른 말을 한다', () => { const week = '12월 20일 주'; const all = [sourceText.slow, sourceText.failed, sourceText.status({ ok: false, code: 'QUOTA_EXCEEDED' }), sourceText.status({ ok: false, code: 'UNAVAILABLE' }), sourceText.status({ ok: false, code: 'NEW' })]; expect(new Set(all).size).toBe(5); expect(sourceText.status({ ok: true })).toBe(''); expect(states.oldWeek(week).includes(week)).toBe(true); });
  it('README와 상세 문서의 표에 적은 말이 화면의 말과 같다', () => {
    const head = (text) => text.split(' 화면의 답은')[0]; const both = [states.apiError('UNAVAILABLE', ''), states.apiError('QUOTA_EXCEEDED', ''), states.slowAnswer, states.checkFailed(''), states.emptyAnswer, states.movedOver('나흘')];
    for (const [file, texts] of [['README.md', both], ['docs/details.md', [...both, states.photoWithoutDay, states.offline]]]) for (const text of texts) expect([file, head(text), readFileSync(file, 'utf8').includes(head(text))]).toEqual([file, head(text), true]);
  });
});
