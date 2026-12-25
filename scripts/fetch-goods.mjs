// 물건을 추천한 답을 받아 센다. 실행: node --env-file-if-exists=.env scripts/fetch-goods.mjs [지난 주 날짜]
// 날짜를 적지 않으면 가장 최근 주를 받는다. 지난 주는 질문 하나씩 천천히 받고, 끊기면 받은 다음부터 잇는다.
import { completedWeeks, createClient } from './genrank.mjs';
import { fetchPastGoods, goodsRaw, keepRaw, listGoods, readRaw, saveGoods, updateGoods } from './goods.mjs';
const client = createClient({ log: (t) => console.log(`  ${t}`) }); const [latest] = await completedWeeks(client, 1); const week = process.argv[2] || latest;
if (week === latest) console.log(await updateGoods(client, week)); else {
  const path = goodsRaw(week); const skipPath = path.replace('.json', '.skip.json'); const keep = ({ got, skipped }) => { keepRaw(path, got); keepRaw(skipPath, skipped); };
  const last = await fetchPastGoods(client, week, await listGoods(client), { have: readRaw(path, {}), skipped: readRaw(skipPath, []), save: keep }); keep(last); if (last.done) saveGoods(week, last.got);
  console.log(`${week} 주: 질문 ${Object.keys(last.got).length}개, 그 주에 재지 않은 질문 ${last.skipped.length}개. ${last.done ? '다 받아서 셌어요.' : '횟수가 모자라 내일 이어서 받아요.'}`);
}
console.log(`오늘 남은 횟수 ${client.left.day ?? '모름'}, 이번 달 ${client.left.month ?? '모름'}`);
