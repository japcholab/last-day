// 센 문장을 하나씩 읽어 확인할 수 있게 모두 적는다. API는 부르지 않는다.
import { readdirSync } from 'node:fs'; import { join } from 'node:path';
import { DATA, readJson } from './count.mjs'; import { findDeadlineTalk, findExactDeadline } from '../src/deadline-talk.js'; import { LENGTHS, SLUGS } from '../src/hand-count.js';
const weeks = readdirSync(join(DATA, 'raw')).sort(); const only = process.argv[2];
for (const slug of SLUGS) { console.log(`\n## ${slug} ${LENGTHS[slug].join('·')}`);
  for (const w of weeks) { const r = readJson(join(DATA, 'raw', w, `${slug}.json`)); const name = Object.fromEntries(r.models.map((m) => [m.model_id, m.name]));
    for (const a of r.responses) { const t = a.response_text || ''; const exact = findExactDeadline(t, LENGTHS[slug]); const loose = findDeadlineTalk(t);
      if (exact.length && only !== 'loose') console.log(`O ${w.slice(5)} ${name[a.model_id].slice(0, 9)} | ${exact[0].slice(0, 120)}`);
      if (!exact.length && loose.length && only !== 'exact') console.log(`x ${w.slice(5)} ${name[a.model_id].slice(0, 9)} | ${loose.map((s) => s.slice(0, 80)).slice(0, 2).join(' // ')}`); } } }
