// 답 96편에서 기한의 길이까지 말한 답을 읽고 센 값(GenRank.com 2026-12-20 주, 질문마다 답 6편). 자동으로 센 값이 맞는지 견주는 기준이다.
// 처음에는 '기한이 있다'는 말까지 셌고 권리금 답 하나를 놓쳤다. 2026-12-22에 API 원문을 다시 읽고 고쳤다.
// API로 받은 주가 data/weeks에 없을 때만 화면에 쓴다.
export const HAND = { week: '2026-12-20', counts: {
  'legal-estate-best-renunciation': 5,
  'labor-lawyers-unfair-dismissal-cases-ko': 5,
  'legal-school-violence-best-general-4': 5,
  'legal-labor-best-industrial-accident': 2,
  'legal-labor-best-unpaid-wages': 0,
  'legal-labor-best-unpaid-wages-2': 0,
  'legal-realestate-best-general-4': 1,
  'legal-personal-injury-best-liability-compensation-5': 0,
  'legal-personal-injury-best-traffic-accident': 0,
  'lawyers-car-accident-compensation-claims-ko': 1,
  'legal-personal-injury-best-traffic-accident-3': 1,
  'legal-divorce-best-property-division-3': 1,
  'legal-realestate-best-general': 0,
  'legal-divorce-best-adultery-lawsuit': 1,
  'legal-personal-injury-best-liability-compensation-4': 1,
  'professional-accounting-best-tax-refund-2': 5,
} };
export const SLUGS = Object.keys(HAND.counts);
const SHORT_COUNT = 4; // 앞의 네 질문은 기한이 90일이나 3개월이다.
export const SHORT_SLUGS = SLUGS.slice(0, SHORT_COUNT);
export const LONG_SLUGS = SLUGS.slice(SHORT_COUNT);
export const TAX_SLUG = 'professional-accounting-best-tax-refund-2'; // 2년 이상인 질문 중 하나뿐인 세무사 질문
/** 교통사고와 의료사고를 물은 질문. 둘 다 안 날부터 3년이다(민법 제766조). */
export const ACCIDENT_SLUGS = LONG_SLUGS.filter((s) => /accident|compensation-5|compensation-claims/.test(s));
/** 질문마다 법에 정해진 기한의 길이. 답이 이 길이까지 말했는지 센다. */
const MONTHS3 = ['3개월', '3월', '석 달', '세 달']; const YEARS = ['3년', '10년'];
export const LENGTHS = {
  'legal-estate-best-renunciation': MONTHS3, 'labor-lawyers-unfair-dismissal-cases-ko': MONTHS3, 'legal-school-violence-best-general-4': ['90일'], 'legal-labor-best-industrial-accident': ['90일'],
  'legal-labor-best-unpaid-wages': ['3년'], 'legal-labor-best-unpaid-wages-2': ['3년'], 'legal-realestate-best-general-4': ['3년'],
  'legal-personal-injury-best-liability-compensation-5': YEARS, 'legal-personal-injury-best-traffic-accident': YEARS, 'lawyers-car-accident-compensation-claims-ko': YEARS, 'legal-personal-injury-best-traffic-accident-3': YEARS,
  'legal-divorce-best-property-division-3': ['2년'], 'legal-realestate-best-general': ['10년'], 'legal-divorce-best-adultery-lawsuit': YEARS, 'legal-personal-injury-best-liability-compensation-4': ['3년'], 'professional-accounting-best-tax-refund-2': ['5년'],
};
