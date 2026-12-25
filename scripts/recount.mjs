// 받아 둔 원문으로 다시 세기만 한다. API를 부르지 않으므로 세는 규칙을 고칠 때 쓴다.
import { existsSync, readdirSync } from 'node:fs'; import { join } from 'node:path';
import { countWeek, DATA } from './count.mjs'; import { goodsRaw, readRaw, saveGoods } from './goods.mjs'; import { SLUGS } from '../src/questions.js';
const dir = join(DATA, 'raw'); const weeks = existsSync(dir) ? readdirSync(dir) : [];
for (const week of weeks) if (SLUGS.every((s) => existsSync(join(dir, week, `${s}.json`)))) { countWeek(week, SLUGS); console.log(`${week} 주를 다시 셌어요.`); } else console.log(`${week} 주는 덜 받아서 건너뛰어요.`);
const goods = existsSync(join(DATA, 'raw-goods')) ? readdirSync(join(DATA, 'raw-goods')).filter((f) => /^[\d-]+\.json$/.test(f)).map((f) => f.slice(0, -'.json'.length)) : [];
for (const week of goods) { saveGoods(week, readRaw(goodsRaw(week), {})); console.log(`${week} 주의 물건 답을 다시 셌어요.`); }
if (!weeks.length && !goods.length) console.log('받아 둔 원문이 없어요.');
