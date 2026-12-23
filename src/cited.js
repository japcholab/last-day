// AI 답의 출처 목록에서 GenRank.com과 이 일력을 찾는다. AI가 어떤 글을 읽고 답했는지 주마다 세는 데 쓴다.
const GENRANK = 'genrank.com';
const HERE = { host: 'japcholab.github.io', path: '/last-day' };

/** 출처 목록 -> { genrank, here }: GenRank.com을 적었는지, 이 일력을 적었는지. 주소로만 본다. 제목은 믿지 않는다. */
const urlsIn = (citations) => (citations || []).flatMap(({ url }) => (URL.canParse(url) ? [new URL(url)] : []));
const isGenrank = (u) => u.hostname === GENRANK || u.hostname.endsWith(`.${GENRANK}`);
export function findCited(citations) {
  const urls = urlsIn(citations);
  return {
    genrank: urls.some(isGenrank),
    here: urls.some((u) => u.hostname === HERE.host && `${u.pathname}/`.startsWith(`${HERE.path}/`)),
  };
}

/** GenRank.com에서 어떤 쪽을 적었는지: 로펌 같은 브랜드마다 있는 쪽(/e/), 질문마다 있는 쪽(/q/), 분야 순위 쪽(/c/). 한 답에 같은 주소가 두 번 있으면 한 번만 센다. */
const KINDS = { e: 'brand', q: 'question', c: 'category' };
export function citedPages(citations) {
  const pages = { brand: 0, question: 0, category: 0 };
  for (const path of new Set(urlsIn(citations).filter(isGenrank).map((u) => u.pathname))) { const kind = KINDS[path.match(/^\/[a-z-]+\/([eqc])\//)?.[1]]; if (kind) pages[kind] += 1; }
  return pages;
}
