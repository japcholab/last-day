// AI가 답 끝에서 사람에게 되물은 것을 센다: 어디인지(where)와 언제 있었던 일인지(when).
// 변호사에게 물어볼 질문 목록("상담 때 물어보세요")은 사람에게 물은 것이 아니라서 세지 않는다.
const REQUEST = /(알려|말씀해|답변해|공유해|적어|남겨|답해)\s?(주시|주세|주실|주면|줄래|주십)/; // '지역을 알려 주시면'
const DIRECT = /(어느 지역|어느 시·?도|위치\(지역\)는 어디|지역\s?(\([^)]*\))?\s?[은는이가] (어디|있으신가요)|거주 지역은|거주하시는 곳|사시는 곳|지역인가요|지역이신가요)[^?]*\?/; // '어느 지역이신가요?', '지역(도시/구)은 어디인가요?'
const LIST = /^([-*•·]|\d+[.)])\s/; const LIST_LINES = 8; // '아래 내용을 알려 주시겠어요?' 뒤에 이어지는 목록
const WHERE = /지역|거주지|거주하|사시는|사는 곳|위치|어디|시·도|시\/도|시·군·구|시·구|소재지/;
// '체불 기간', '계약 기간'처럼 언제인지 짐작할 수 있는 것도 넉넉하게 센다. 혼인 기간, 근무 기간, 진단 기간은 일이 일어난 때가 아니라서 뺀다.
const WHEN = /언제|날짜|시점|시기|발생일|사고일|퇴직일|이혼일|만료일|종료일|계약일|체불\s?(금액과 |액·|금액 및 )?기간|계약 기간|임대 기간|남은 기간|얼마나 (밀렸|지났|됐|오래)|며칠|몇 (년|달|개월) (전|됐|지)/;
const NOT_WHEN = /선임 시점|확정일자|진행할지|소요 기간|준비 시점|계약 기간이 끝났/;
const LAWYER_ADVICE = /물어보|물어봐|질문하|확인하세요|변호사에게|담당 변호사/;
/** 답 하나를 읽어 { asked, where, when }을 돌려준다. 문장도 함께 남겨 사람이 읽고 확인할 수 있게 한다. */
export function findAskBack(text) {
  const lines = text.replaceAll('**', '').split(/\n|(?<=[.!?])\s/).map((line) => line.replace(/\[\d+\]/g, '').trim()).filter(Boolean);
  const found = { asked: '', where: '', when: '' }; let lastRequest = -Infinity;
  lines.forEach((line, i) => {
    const at = line.search(REQUEST); const direct = DIRECT.test(line); const inList = LIST.test(line) && i - lastRequest <= LIST_LINES;
    if (LAWYER_ADVICE.test(line) || (at < 0 && !direct && !inList)) return;
    if (at >= 0) lastRequest = i; found.asked ||= line;
    const part = at >= 0 ? line.slice(0, at) : line; // '알려 주시면 그 지역에서'의 뒤쪽 낱말은 물은 것이 아니다.
    if (WHERE.test(part) || direct) found.where ||= line;
    if (WHEN.test(part.replace(NOT_WHEN, ''))) found.when ||= line;
  });
  return found;
}
