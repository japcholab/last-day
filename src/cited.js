// AI 답의 출처 목록에서 GenRank.com과 이 일력을 찾는다. AI가 어떤 글을 읽고 답했는지 주마다 세는 데 쓴다.
const GENRANK = 'genrank.com';
const HERE = { host: 'japcholab.github.io', path: '/last-day' };

/** 출처 목록 -> { genrank, here }: GenRank.com을 적었는지, 이 일력을 적었는지. 주소로만 본다. 제목은 믿지 않는다. */
export function findCited(citations) {
  const urls = (citations || []).flatMap(({ url }) => (URL.canParse(url) ? [new URL(url)] : []));
  return {
    genrank: urls.some((u) => u.hostname === GENRANK || u.hostname.endsWith(`.${GENRANK}`)),
    here: urls.some((u) => u.hostname === HERE.host && `${u.pathname}/`.startsWith(`${HERE.path}/`)),
  };
}
