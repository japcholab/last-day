/** 링크는 글자만 남기고 주소는 지운다. 주소 속 마침표에서 문장이 끊기는 것을 막는다. */
export const plainText = (answer) => answer.replace(/!?\[([^\]]*)\]\((?:[^()\s]|\([^()]*\))*\)/g, '$1').replace(/https?:\/\/\S+/g, '');

/** AI 답에 기한 이야기가 있는 문장. '폐기한', '무기한'처럼 기한이 아닌 말은 뺀다. */
export function findDeadlineTalk(answer) {
  const clean = plainText(answer).replace(/(폐기|포기|무|유효|제기|연기|동기)한(?=[^\d]|$)/g, '');
  const re = /[^.!?\n]*(소멸\s?시효|시효|제척\s?기간|제소\s?기간|기한|마감일|\d+\s?(년|개월|일)\s?(이내|안에|내에))[^.!?\n]*/g;
  return (clean.match(re) || []).map((s) => s.trim()).filter(Boolean);
}

const LIMIT_WORDS = /시효|제척|(제소|청구|신청)\s?기간|기한|마감|이내|안에|내에|지나면|경과하면|넘기|소멸/;
const RESUME = /경력|경험|명성|전담|승소|사례|실적|이상의?\s?(사건|경력)|고용\s?(인원|했)|직원을 고용/; // '최근 3년 내 승소 사례', '5년 이내에 직원을 고용' 같은 소개와 조건
const CLAIM = /시효|소멸|제척|기한|청구\s?(기간|해야|할)|신청해야/;

/**
 * 그 일의 기한이 며칠, 몇 년인지까지 말한 문장. lengths 예: ['3년', '10년'].
 * '14일 이내 지급'처럼 다른 기한은 세지 않는다. '최근 5년 치를 돌려받는다'처럼 돌려 말한 것은 말한 것으로 친다.
 */
export function findExactDeadline(answer, lengths) {
  const length = `(?<![\\d.])(?:${lengths.map((l) => l.replace(/^(\d+)/, '$1\\s?')).join('|')})`;
  const has = new RegExp(length); const within = new RegExp(`${length}\\s?(내|안)(?![가-힣])`); const fromDay = new RegExp(`(날|일|때)(로)?부터\\s?${length}`); const lookBack = new RegExp(`(지난|최근|과거)\\s?${length}.*(돌려|환급|소급|청구)`);
  return plainText(answer).split(/(?<!\d)\.(?!\d)|(?<=\d)\.(?=\s)|[!?\n]/).map((s) => s.trim())
    .filter((s) => has.test(s) && (LIMIT_WORDS.test(s) || within.test(s) || fromDay.test(s) || lookBack.test(s)) && !(RESUME.test(s) && !CLAIM.test(s)));
}
