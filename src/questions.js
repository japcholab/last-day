// GenRank.com에서 답을 받아 세는 질문 16개와, 그 일에 법이 정한 기한의 길이.
// 몇 편이 말했는지는 여기에 적지 않는다. 화면의 수는 모두 API로 받은 답을 센 data/weeks에서 온다.
const MONTHS3 = ['3개월', '3월', '석 달', '세 달']; const YEARS = ['3년', '10년'];
/** 답이 이 길이까지 말했는지 센다. 앞의 네 질문은 기한이 90일이나 3개월이고, 나머지는 2년 이상이다. */
export const LENGTHS = {
  'legal-estate-best-renunciation': MONTHS3,
  'labor-lawyers-unfair-dismissal-cases-ko': MONTHS3,
  'legal-school-violence-best-general-4': ['90일'],
  'legal-labor-best-industrial-accident': ['90일'],
  'legal-labor-best-unpaid-wages': ['3년'],
  'legal-labor-best-unpaid-wages-2': ['3년'],
  'legal-realestate-best-general-4': ['3년'],
  'legal-personal-injury-best-liability-compensation-5': YEARS,
  'legal-personal-injury-best-traffic-accident': YEARS,
  'lawyers-car-accident-compensation-claims-ko': YEARS,
  'legal-personal-injury-best-traffic-accident-3': YEARS,
  'legal-divorce-best-property-division-3': ['2년'],
  'legal-realestate-best-general': ['10년'],
  'legal-divorce-best-adultery-lawsuit': YEARS,
  'legal-personal-injury-best-liability-compensation-4': ['3년'],
  'professional-accounting-best-tax-refund-2': ['5년'],
};
const SHORT_COUNT = 4;
export const SLUGS = Object.keys(LENGTHS);
export const SHORT_SLUGS = SLUGS.slice(0, SHORT_COUNT);
export const LONG_SLUGS = SLUGS.slice(SHORT_COUNT);
export const TAX_SLUG = 'professional-accounting-best-tax-refund-2'; // 2년 이상인 질문 중 하나뿐인 세무사 질문
/** 기한이 2년 이상인 변호사 질문 11개. '어디'와 '언제'를 되물었는지는 여기에서 센다. */
export const LAWYER_SLUGS = LONG_SLUGS.filter((s) => s !== TAX_SLUG);
/** 교통사고와 의료사고를 물은 질문. 둘 다 안 날부터 3년이다(민법 제766조). */
export const ACCIDENT_SLUGS = LONG_SLUGS.filter((s) => /accident|compensation-5|compensation-claims/.test(s));
