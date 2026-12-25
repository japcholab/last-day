// 받아 둔 AI 답을 하나씩 붙여 넣었다고 치고, 무슨 일인지와 추천한 곳을 얼마나 맞게 읽는지 세어 docs/pasted.md에 적는다. 원문이 있는 PC에서만 돈다: npm run build && node scripts/pasted-check.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { AIS } from '../dist/js/ais.js'; import { CASES, COUNTED } from '../dist/js/cases.js'; import { firmsInText, matterOf } from '../dist/js/pasted.js';
import { isFirm, readJson, surfaceOf } from './count.mjs'; import { goodsRaw, savedGoods } from './goods.mjs';
const RAW = 'data/raw'; if (!existsSync(RAW)) { console.log('받아 둔 답 원문이 없어 잴 수 없어요. 원문은 저장소에 올리지 않아요.'); process.exit(0); }
const weeks = readdirSync(RAW).sort(); const asked = COUNTED.filter((c) => c.caseId); // 내 날짜로 셀 수 있는 일의 질문
/** 첫 쪽의 수와 같은 답만 잰다: 지금 GenRank.com이 재는 AI의 답 가운데 비어 있지 않은 것. */
const answers = (week, slug) => {
  const file = `${RAW}/${week}/${slug}.json`; if (!existsSync(file)) return []; const { models, responses } = JSON.parse(readFileSync(file, 'utf8'));
  const measured = new Set(models.filter((m) => AIS.some((a) => a.model === surfaceOf(m.name))).map((m) => m.model_id)); return responses.filter((a) => measured.has(a.model_id) && a.status === 'ok' && a.response_text?.trim());
};
const read = weeks.flatMap((week) => asked.flatMap((c) => answers(week, c.slug).map((a) => ({ c, as: matterOf(a.response_text) }))));
const right = read.filter(({ c, as }) => as?.id === c.caseId).length; const unknown = read.filter(({ as }) => !as).length; const wrong = read.filter(({ c, as }) => as && as.id !== c.caseId);
/** 답에 적힌 이름은 GenRank.com이 답마다 정리해 준 이름(entities)과 견준다. */
const bare = (name) => name.replace(/\([^)]*\)/g, '').replace(/\s+/g, ''); const same = (a, b) => a.includes(b) || b.includes(a);
const named = asked.flatMap((c) => answers(weeks.at(-1), c.slug).map((a) => ({ written: a.entities.filter((e) => e.role === 'answer' && isFirm(e.name, c.slug)).map((e) => bare(e.name)), found: firmsInText(a.response_text, CASES.find((k) => k.id === c.caseId)).map((n) => bare(n.name)) }))).filter((x) => x.written.length);
const written = named.flatMap((x) => x.written.map((name) => x.found.some((f) => same(f, name)))); const found = written.filter(Boolean).length; const some = named.filter((x) => x.found.length).length;
/** 물건을 추천한 답은 택배 반품으로 읽어야 한다. */
const kept = savedGoods().filter(({ week }) => existsSync(goodsRaw(week)));
const goods = kept.flatMap(({ week }) => Object.values(readJson(goodsRaw(week))).flatMap((q) => q.responses.map((a) => matterOf(a.t))));
const returns = goods.filter((as) => as?.goods).length; const silent = goods.filter((as) => !as).length; const asLaw = goods.filter((as) => as && !as.goods);
const mistakes = [...new Set(wrong.map(({ c }) => c.name))].map((name) => { const list = wrong.filter((x) => x.c.name === name); return `${name} ${list.length}편 → ${[...new Set(list.map((x) => x.as.name))].join('·')}`; }).join(', ');
const n = (x) => x.toLocaleString('ko-KR'); const share = (a, b) => `${Math.floor((a / b) * 1000) / 10}%`;
writeFileSync('docs/pasted.md', `# 붙여 넣은 답을 얼마나 맞게 읽는지

\`scripts/pasted-check.mjs\`가 GenRank.com API로 받아 둔 답을 하나씩 붙여 넣었다고 치고 센 값입니다. 화면이 쓰는 코드(\`src/pasted.js\`)를 그대로 불러 셉니다. 답 원문은 저장소에 올리지 않습니다.

| 무엇을 읽나 | 견준 답 | 맞게 읽은 것 | 나머지 |
|---|---|---|---|
| 일 ${CASES.length}가지 가운데 무슨 일인지 | 변호사 질문 ${asked.length}개에 AI ${AIS.length}곳이 ${weeks.length}주 동안 한 답 ${n(read.length)}편 | ${n(right)}편(${share(right, read.length)}) | 모른다고 한 답 ${unknown}편, 틀린 답 ${wrong.length}편 |
| 물건을 추천한 답인지 | 물건 질문에 AI ${AIS.length}곳이 ${kept.length}주 동안 한 답 ${n(goods.length)}편 | ${n(returns)}편(${share(returns, goods.length)}) | 모른다고 한 답 ${n(silent)}편, 다른 일로 읽은 답 ${asLaw.length}편 |
| 답이 추천한 변호사와 로펌 | ${weeks.at(-1)} 주, 이름이 있는 답 ${named.length}편의 이름 ${n(written.length)}개 | ${n(found)}개(${share(found, written.length)}) | 답 ${named.length}편 중 ${some}편에서 한 곳 이상 찾음 |

- 틀린 답: ${mistakes || '없음'}. 화면에서 읽은 일을 눌러 다른 일로 바꿀 수 있습니다.
- 물건을 추천한 답은 제품, 가격, 용량 같은 말이 가장 많고 변호사나 소송 이야기가 하나도 없을 때만 택배 반품으로 읽습니다. '전세집에 맞는 정수기'를 보증금 일로 읽지 않습니다.
- 두 일이 똑같은 횟수로 나오거나 아무 일도 나오지 않으면 짐작하지 않고 고르게 합니다.
- 일을 알아보는 말(\`WORDS\`)은 이 답들을 읽고 정했습니다. 처음 보는 답에서는 더 틀릴 수 있어, 새 주의 답을 받으면 다시 잽니다.
- 이름은 이번 주 답에 나온 곳만 찾습니다. '법무법인' 없이 두 글자로 줄여 적은 이름은 다른 낱말과 헷갈려 찾지 않습니다.
`);
console.log(`물건 ${returns}/${goods.length}, 모름 ${silent}, 다른 일 ${asLaw.length}(${[...new Set(asLaw.map((as) => as.name))].join('·')})`); console.log(`일 ${right}/${read.length}, 모름 ${unknown}, 틀림 ${wrong.length} | 이름 ${found}/${written.length}, 답 ${some}/${named.length} | ${mistakes}`);
