// 쪽의 본문에서, AI 답을 센 문장인데 그 문장에도 바로 다음 문단에도 GenRank.com 링크가 없는 것을 찾는다.
const COUNT = /[\d,]+(<\/b>)?(편|번 댔)/;
const PIECE = /<(p|ul|table|h2|h3|details|blockquote|div)\b[^>]*>(?:(?!<(?:p|ul|table|h2|h3|details|blockquote|div)\b)[\s\S])*/g;
const isLinked = (piece = '') => piece.includes('https://www.genrank.com/ko-kr/');

export function unlinked(html) {
  const pieces = html.slice(html.indexOf('<main'), html.indexOf('<footer')).match(PIECE) || [];
  return pieces.filter((piece, i) => COUNT.test(piece.replace(/<a [^>]*>/g, '')) && !isLinked(piece) && !isLinked(pieces[i + 1])).map((piece) => piece.replace(/<[^>]+>/g, '').slice(0, 60));
}
