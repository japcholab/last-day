// 센 문장을 하나씩 읽어 확인할 수 있게 모두 적는다. API는 부르지 않고 data/raw의 원문을 읽는다.
// node scripts/review.mjs         기한을 말한 문장(O)과 말한 듯하지만 세지 않은 문장(x)
// node scripts/review.mjs exact   센 문장만 / loose 세지 않은 문장만
// node scripts/review.mjs asks    어느 지역인지, 언제 있었던 일인지 되물은 문장
// node scripts/review.mjs cited   GenRank.com을 출처로 적는 AI의 답에 주마다 많이 적힌 사이트
// node scripts/review.mjs returns 물건을 추천한 답에서 반품을 꺼낸 문장(7일을 말했으면 O)과, 7일은 있지만 반품 이야기가 아니라 세지 않은 문장(x)
// node scripts/review.mjs names   로펌으로 세지 않은 이름 가운데 답 글에는 법무법인이나 법률사무소로 적힌 것. 로펌이 맞으면 firm-names.js에 더한다.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, isFirm, readJson, surfaceOf } from './count.mjs';
import { goodsRaw, savedGoods } from './goods.mjs';
import { findAskBack } from '../src/ask-back.js';
import { findCited } from '../src/cited.js';
import { findDeadlineTalk, findExactDeadline, plainText } from '../src/deadline-talk.js';
import { LAWYER_SLUGS, LENGTHS, SLUGS } from '../src/questions.js';
import { findReturnTalk } from '../src/return-talk.js';

const only = process.argv[2];
const weeks = readdirSync(join(DATA, 'raw')).sort();
const short = (text, length) => text.slice(0, length);
const rawOf = (week, slug) => readJson(join(DATA, 'raw', week, `${slug}.json`));
/** 화면과 같은 기준: 지금 측정하는 AI만 본다. 11월 답에는 이제 측정하지 않는 AI도 있다. */
const panel = new Set(rawOf(weeks.at(-1), SLUGS[0]).models.map((m) => surfaceOf(m.name)));

/** 질문 하나의 모든 주, 모든 AI 답을 차례로 준다. */
function* answersOf(slug) {
  for (const week of weeks) {
    const raw = rawOf(week, slug);
    const nameOf = Object.fromEntries(raw.models.map((m) => [m.model_id, surfaceOf(m.name)]));
    for (const answer of raw.responses) {
      const model = nameOf[answer.model_id];
      if (panel.has(model)) yield { week: week.slice(5), model, text: answer.response_text || '', citations: answer.citations || [], entities: answer.entities || [] };
    }
  }
}

if (only === 'asks') {
  const found = { 어디: 0, 언제: 0 };
  for (const slug of LAWYER_SLUGS) {
    console.log(`\n## ${slug}`);
    for (const { week, model, text } of answersOf(slug)) {
      const asked = findAskBack(text);
      for (const [label, sentence] of [['어디', asked.where], ['언제', asked.when]]) {
        if (!sentence) continue;
        found[label] += 1;
        console.log(`${label} ${week} ${model} | ${short(sentence, 200)}`);
      }
    }
  }
  console.log(`\n어디 ${found.어디}편, 언제 ${found.언제}편`);
} else if (only === 'returns') {
  const SEVEN = /(?<![\d.])7\s?일|일주일|칠\s?일/; const BUYING = /교환|취소|수령|구매|체험|보장|배송|도착|받은|받으/; // 반품이라고 적지 않았어도 산 물건 이야기일 수 있는 말
  let talked = 0; let told = 0;
  for (const { week } of savedGoods()) for (const [slug, { responses }] of Object.entries(readJson(goodsRaw(week)))) for (const { m, t } of responses) {
    const { talk, said } = findReturnTalk(t); talked += Number(Boolean(talk)); told += Number(Boolean(said));
    if (talk) console.log(`${said ? 'O' : '-'} ${week.slice(5)} ${m} ${slug} | ${short(said || talk, 160)}`);
    for (const line of plainText(t).split(/\n|(?<=[.!?])\s/)) if (!said && SEVEN.test(line) && BUYING.test(line)) console.log(`x ${week.slice(5)} ${m} ${slug} | ${short(line.trim(), 160)}`);
  }
  console.log(`\n반품을 꺼낸 답 ${talked}편, 7일을 말한 답 ${told}편`);
} else if (only === 'names') {
  const answers = SLUGS.flatMap((slug) => [...answersOf(slug)].map((a) => ({ ...a, slug, text: a.text.replace(/[*_#`]/g, '') })));
  const missed = new Set(answers.flatMap((a) => a.entities.filter((e) => e.role === 'answer' && !isFirm(e.name, a.slug)).map((e) => e.name)));
  for (const name of missed) {
    const word = RegExp.escape(name.replace(/\([^)]*\)/g, '').trim()); const letter = '[가-힣A-Za-z]';
    const written = new RegExp(`(?:법무법인|법률사무소)\\s*(?:\\(유한\\)|\\(유\\))?\\s*${word}(?!${letter})|(?<!${letter})${word}\\s*(?:법률사무소|법무법인)`, 'g');
    const found = answers.flatMap((a) => a.text.match(written) || []); if (found.length) console.log(`${name} | ${found.length}번, 예: ${[...new Set(found)].slice(0, 3).join(' / ')}`);
  }
} else if (only === 'cited') {
  const answers = LAWYER_SLUGS.flatMap((slug) => [...answersOf(slug)]).filter((a) => a.text);
  const readers = new Set(answers.filter((a) => findCited(a.citations).genrank).map((a) => a.model));
  const site = ({ url }) => (URL.canParse(url) ? new URL(url).hostname.replace(/^(www|m)\./, '') : '');
  console.log(`GenRank.com을 출처로 적은 적이 있는 AI: ${[...readers].join(', ')}\n변호사 질문 11개의 답에서, 그 사이트를 한 번이라도 적은 답의 수`);
  for (const week of weeks) {
    const own = answers.filter((a) => a.week === week.slice(5) && readers.has(a.model));
    const count = new Map();
    for (const a of own) for (const name of new Set(a.citations.map(site).filter(Boolean))) count.set(name, (count.get(name) || 0) + 1);
    const top = [...count].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => `${name} ${n}`);
    console.log(`${week.slice(5)} 답 ${own.length}편 | ${top.join(', ')} | GenRank.com ${own.filter((a) => findCited(a.citations).genrank).length}`);
  }
} else {
  for (const slug of SLUGS) {
    console.log(`\n## ${slug} ${LENGTHS[slug].join('·')}`);
    for (const { week, model, text } of answersOf(slug)) {
      const exact = findExactDeadline(text, LENGTHS[slug]);
      const loose = findDeadlineTalk(text);
      if (exact.length && only !== 'loose') console.log(`O ${week} ${model} | ${short(exact[0], 120)}`);
      if (!exact.length && loose.length && only !== 'exact') console.log(`x ${week} ${model} | ${loose.map((s) => short(s, 80)).slice(0, 2).join(' // ')}`);
    }
  }
}
