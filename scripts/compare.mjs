// 자동으로 센 값이 원문을 읽어 정한 기준값과 맞는지, 긴 기한을 말한 답이 중단 기준(30%)을 넘는지 본다.
import { LAWYER_SLUGS, LONG_SLUGS, SHORT_SLUGS } from '../src/questions.js'; import { panelOf, readJson, savedWeeks, tally } from './count.mjs';
const HAND = readJson('tests/fixtures/read-by-hand.json');
const STOP_RATE = 0.3; const weeks = savedWeeks();
if (!weeks.length) { console.log('받아 둔 주가 없어요. npm run connect를 먼저 실행하세요.'); process.exit(1); }
const panel = weeks.length ? panelOf(weeks[0]) : [];
const sum = (w, slugs) => slugs.map((s) => tally(w.questions[s], panel)).reduce((a, t) => ({ said: a.said + t.said, total: a.total + t.total }), { said: 0, total: 0 });
const rate = (t) => `${t.total}편 중 ${t.said}편(${t.total ? Math.round((t.said / t.total) * 100) : 0}%)`;
const same = weeks.find((w) => w.week === HAND.week);
if (same) {
  const diff = Object.entries(HAND.counts).map(([slug, hand]) => ({ slug, hand, ...tally(same.questions[slug]) })).filter((x) => x.hand !== x.said || x.total !== 6);
  console.log(`\n[원문을 읽어 정한 기준값과 비교: ${HAND.week} 주] 질문 ${Object.keys(HAND.counts).length}개 중 ${Object.keys(HAND.counts).length - diff.length}개 일치`);
  for (const d of diff) { console.log(`  다름 ${d.slug}: 사람 ${d.hand}, 자동 ${d.said} (답 ${d.total}편)`); for (const a of same.questions[d.slug].answers) console.log(`    - ${a.model}: ${a.status !== 'ok' ? a.status : a.said ? a.quote : a.vague ? '기한이 있다고만' : '없음'}`); }
} else console.log(`\n기준값을 정한 ${HAND.week} 주가 아직 없어서 비교하지 못했어요.`);
console.log('\n[주마다 기한을 말한 답]');
for (const w of weeks) console.log(`  ${w.week}  3개월·90일 ${rate(sum(w, SHORT_SLUGS))}  |  2년 이상 ${rate(sum(w, LONG_SLUGS))}`);
for (const model of panel) { const l = LAWYER_SLUGS.flatMap((s) => weeks.map((w) => tally(w.questions[s], [model]))); console.log(`  ${model}: 변호사 질문의 긴 기한 ${rate(l.reduce((a, t) => ({ said: a.said + t.said, total: a.total + t.total })))}`); }
const all = weeks.map((w) => sum(w, LONG_SLUGS)).reduce((a, t) => ({ said: a.said + t.said, total: a.total + t.total }));
console.log(`\n[중단 기준] 2년 이상 기한을 말한 답 ${rate(all)}. 기준 30%를 ${all.said / all.total > STOP_RATE ? '넘었어요. 주제를 다시 봐야 해요.' : '넘지 않았어요.'}`);
