// 새로 끝난 측정 주의 답을 받아 센다. 실행: npm run connect (최근 1주) / npm run connect:weeks (최근 12주까지)
// 매일 밤 작업은 --goods를 붙여 물건을 추천한 답도 받는다. 질문이 많아 하루 횟수를 거의 다 쓰므로, 연결만 확인할 때는 받지 않는다.
import { existsSync } from 'node:fs'; import { join } from 'node:path';
import { completedWeeks, createClient } from './genrank.mjs';
import { countWeek, DATA, writeJson } from './count.mjs';
import { updateGoods } from './goods.mjs';
import { SLUGS } from '../src/questions.js';
const count = Number(process.argv.find((a) => a.startsWith('--weeks='))?.slice(8) || 1);
const status = (extra) => writeJson(join(DATA, 'status.json'), { checkedAt: new Date().toISOString(), ...extra });
const rawPath = (week, slug) => join(DATA, 'raw', week, `${slug}.json`);
try {
  const client = createClient({ log: (t) => console.log(`  ${t}`) });
  const weeks = await completedWeeks(client, count);
  if (!weeks.length) throw Object.assign(new Error('측정이 끝난 주를 찾지 못했어요.'), { code: 'NO_WEEK' });
  console.log(`연결됐어요. 측정이 끝난 주: ${weeks.join(', ')}`);
  for (const week of weeks) {
    if (existsSync(join(DATA, 'weeks', `${week}.json`))) { console.log(`  ${week} 주: 이미 세어 둔 주라 다시 받지 않아요.`); continue; }
    let missing = SLUGS.filter((slug) => !existsSync(rawPath(week, slug)));
    // 가장 최근 주는 한 번에 받는다(횟수는 질문 수만큼 똑같이 센다). 받은 것은 저장해 두고 다시 읽지 않는다.
    if (missing.length && week === weeks[0]) {
      const { results } = await client.get('/questions/results', { slugs: missing.join(',') });
      for (const r of results) if (r.week_start === week && missing.includes(r.question.slug)) writeJson(rawPath(week, r.question.slug), r);
      missing = missing.filter((slug) => !existsSync(rawPath(week, slug)));
    }
    try { for (const slug of missing) writeJson(rawPath(week, slug), await client.get(`/questions/${slug}/results`, { week })); } catch (e) {
      if (e.code !== 'WEEK_NOT_MEASURED') throw e;
      console.log(`  ${week} 주: 아직 재지 않던 질문이 있어 여기까지만 받아요.`); break; // 질문 수가 다른 주를 섞으면 합계를 견줄 수 없다.
    }
    countWeek(week, SLUGS);
    console.log(`  ${week} 주: 질문 ${SLUGS.length}개를 받아서 셌어요.`);
  }
  status({ ok: true, week: weeks[0] });
  // 물건 답을 받지 못해도 변호사 답과 연결 상태는 그대로 둔다. 화면에는 물건 답을 받은 주를 따로 적는다.
  if (process.argv.includes('--goods')) console.log(`  ${await updateGoods(client, weeks[0]).catch((e) => `물건 답을 받지 못했어요(${e.code || e.message}). 다음 날 다시 받아요.`)}`);
  console.log(`요청 ${client.requests}번. 오늘 남은 횟수 ${client.left.day ?? '확인 못 함'}, 이번 달 남은 횟수 ${client.left.month ?? '확인 못 함'}`);
} catch (e) {
  const code = e.code || 'UNKNOWN';
  if (code !== 'NO_KEY') status({ ok: false, code });
  console.error(`새 답을 받지 못했어요(${code}). ${e.message}`);
  process.exitCode = 1;
}
