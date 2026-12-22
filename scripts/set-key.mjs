// GenRank.com 키를 가려서 받아 .env에 넣고, 한 번 불러 연결을 확인한다. 키는 화면에 나오지 않는다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { completedWeeks, createClient } from './genrank.mjs';
const FILE = process.env.ENV_FILE || '.env'; const NAME = 'GENRANK_API_KEY';
const readHidden = () => new Promise((done, stop) => {
  const input = process.stdin; let typed = ''; input.setEncoding('utf8'); if (input.isTTY) input.setRawMode(true); input.resume();
  const finish = () => { if (input.isTTY) input.setRawMode(false); input.pause(); input.removeAllListeners('data'); process.stdout.write('\n'); done(typed.trim()); };
  input.on('data', (chunk) => { for (const ch of chunk) { if (ch === '\r' || ch === '\n') return finish(); if (ch === '\u0003') return stop(new Error('멈췄어요.')); if (ch === '\b' || ch === '\u007f') typed = typed.slice(0, -1); else if (ch >= ' ') { typed += ch; if (input.isTTY) process.stdout.write('*'); } } });
  input.on('end', finish);
});
process.stdout.write('GenRank.com에서 받은 키를 붙여 넣고 Enter를 누르세요(별표로만 보여요).\n> ');
const key = (await readHidden()).replace(/[\u001b]\[20[01]~/g, '').replace(/^\[200~|\[201~$/g, '');
if (!/^grk_[\w-]{8,}$/.test(key)) { console.log('grk_로 시작하는 키가 아니에요. 저장하지 않았어요. 다시 실행해 주세요.'); process.exit(1); }
const rest = existsSync(FILE) ? readFileSync(FILE, 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith(`${NAME}=`)) : [];
writeFileSync(FILE, `${[...rest, `${NAME}=${key}`].join('\n')}\n`, { mode: 0o600 });
console.log('이 PC의 .env 파일에 저장했어요. 이 파일은 저장소에 올라가지 않아요. 연결을 확인할게요.');
try { const c = createClient({ key }); const [week] = await completedWeeks(c, 1); console.log(`연결됐어요. 가장 최근 측정은 ${week} 주예요. 오늘 남은 횟수: ${c.left.day ?? '확인 못 함'}`); } catch (e) { console.log(`저장은 했지만 연결은 안 됐어요. ${e.message}`); process.exitCode = 1; }
