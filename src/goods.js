// 택배 반품: 물건을 추천한 AI 답에서 센 수와, 쇼핑몰에 보낼 글. 기한과 배송비는 전자상거래법 제17조와 제18조를 따른다.
import { comma, longDate, monthDay, nextWorkingDay, shortDate, weeksText } from './core.js';
import { addDays, endOfMonthsPeriod } from './dates.js';
import { categoryPage, escapeHtml, genrank, PRODUCTS } from './links.js';
import { MEASURED } from './measured.js';

const { goods } = MEASURED;
export const goodsSpan = weeksText(goods);
const LAW = 'https://www.law.go.kr/법령/전자상거래등에서의소비자보호에관한법률/제17조';
const ASK = '1372 소비자상담센터';

/** 설명과 다른 물건은 받은 날부터 3개월까지 돌려보낼 수 있다(제17조 제3항). 7일이 지난 사람에게 남은 길이다. */
const WRONG_MONTHS = 3; const wrongLast = (base) => nextWorkingDay(endOfMonthsPeriod(base, WRONG_MONTHS));
const tooLate = (base, r) => addDays(r.last, -r.left) > wrongLast(base);
/** 언제까지, 어떻게. 다른 일과 달리 전화가 아니라 글로 남기고, 글은 쉬는 날에도 보낼 수 있다. */
export function returnAdvice(r) {
  if (r.left < 0) return r.last && tooLate(addDays(r.last, -r.total), r) ? `설명과 다른 물건에 주는 3개월까지 지났어요. 고장 난 물건이라면 무엇을 할 수 있는지 ${ASK}에 물어보세요.` : '7일은 지났어요. 설명과 다른 물건이면 받은 날부터 3개월, 다른 걸 안 날부터 30일까지 반품할 수 있어요.';
  if (r.left === 0) return '오늘 밤 12시에 끝나요. 지금 쇼핑몰에 글로 남기세요.';
  const by = `<strong>${shortDate(r.last)}</strong>까지 쇼핑몰에 글로 남기세요.`;
  if (r.moved) return `${by} 7일째가 쉬는 날이라 법이 그날 밤 12시까지 봐 줘요.`;
  return r.off ? `${by} 쉬는 날에 끝나면 법은 ${shortDate(nextWorkingDay(r.last))}까지 봐 주지만, 글은 쉬는 날에도 남길 수 있어요.` : by;
}
/** 쇼핑몰에 그대로 보낼 글. 받는 쪽이 있는 글이라 합니다체로 적는다. */
export function returnLines(base, r) {
  const got = `안녕하세요. ${longDate(base)}에 받은 물건`;
  if (r.left < 0) return [`${got}이 상품 설명과 달라 반품하겠습니다.`, '전자상거래법 제17조 제3항에 따라 받은 날부터 3개월, 다른 것을 안 날부터 30일 안에 알려 드립니다.', '반품 배송비를 부담해 주시고, 돌려받으신 날부터 3영업일 안에 환불해 주세요.'];
  const why = r.moved ? `전자상거래법 제17조의 7일째가 쉬는 날이라, 민법 제161조에 따라 ${monthDay(r.last)}까지 알려 드릴 수 있습니다.` : '전자상거래법 제17조에 따라 받은 날부터 7일 안에 알려 드립니다.';
  return [`${got}을 반품하겠습니다.`, why, '물건을 보낼 곳을 알려 주시고, 돌려받으신 날부터 3영업일 안에 환불해 주세요.'];
}
/** note: 아직 고르지 않은 것이 있을 때 먼저 적는 말. 있으면 복사 대신 고르는 자리로 보낸다. */
export function returnText(base, r, note, toPick) {
  if (tooLate(base, r)) return `${note}<p class="lead">7일도, 설명과 다른 물건에 주는 3개월도 지났어요. 고장 난 물건이라면 무엇을 할 수 있는지 <a href="tel:1372">${ASK}</a>에 물어보세요.</p>`;
  return `${note}${r.left < 0 ? '<p class="lead"><b>7일이 지났어요.</b> 물건이 설명과 다를 때만 보낼 수 있는 글이에요.</p>' : ''}<blockquote class="script">${returnLines(base, r).map((line) => `<span>${line}</span>`).join(' ')}</blockquote>
<div class="acts no-print">${toPick || '<button class="btn" type="button" id="copy-call">보낼 글 복사하기</button>'}<a class="btn ghost go" href="${PRODUCTS}">GenRank.com에서 물건 답 보기</a></div>
<p class="src">마음이 바뀐 반품은 배송비를 내가 내고, 설명과 다른 물건이면 파는 쪽이 내요(전자상거래법 제18조).</p>`;
}
const HOW = `<p class="lead">택배 반품은 쇼핑몰의 반품 신청이나 문의 칸에 이렇게 적어 보내세요. 글은 보낸 날에 효력이 생겨요(<a href="${LAW}">전자상거래법 제17조 제4항</a>).</p>`;
export const returnBlock = (base, r, note, toPick) => `${tooLate(base, r) ? '' : HOW}<div id="call-text">${returnText(base, r, note, toPick)}</div>`;

const SMALLEST_BAR = 0.3; // 한 편도 막대로 보이게 하는 가장 짧은 길이(%). 53편과 1편이 같은 길이로 보이지 않게 짧게 둔다.
/** 물건을 추천한 답 가운데 몇 편이 반품을 꺼냈고, 몇 편이 7일을 말했는지. 분야마다의 수는 접어 둔다. */
export function goodsBlock() {
  const bar = (label, n) => `<li><span>${label}</span><i style="width:${Math.max(SMALLEST_BAR, (n / goods.total) * 100).toFixed(1)}%"></i><b>${comma(n)}편</b></li>`;
  const { heard } = goods; const talkers = [...goods.ais].filter((a) => a.talk).sort((a, b) => b.talk - a.talk);
  return `<ul class="asks">${bar('물건을 추천한 답', goods.total)}${bar('반품 이야기를 꺼낸 답', goods.talk)}${bar('7일 안이라고 말한 답', goods.said)}</ul>
${heard ? `<p class="lead"><q>${escapeHtml(heard.quote)}</q> ${goods.said > 1 ? '7일은 이렇게 말해요.' : '7일을 말한 답은 이 하나예요.'} <a href="${genrank(heard.slug)}">${heard.model}의 ${monthDay(heard.week)} 주 답</a></p>` : ''}<p class="lead">반품 이야기를 꺼낸 답도 대개 “반품 조건을 확인하세요”에서 끝나요.</p>
<details class="more"><summary>분야 ${goods.kinds.length}곳 하나씩 보기</summary><p class="lead">물건을 추천한 답 가운데 7일을 말한 답이에요. 분야를 누르면 GenRank.com에서 질문과 답을 볼 수 있어요.</p><ul class="count">${goods.kinds.map((k) => `<li class="ai"><a href="${categoryPage(k.key)}">${k.name}</a><span>${comma(k.total)}편 중 ${comma(k.said)}편</span></li>`).join('')}</ul><p class="src">반품 이야기를 꺼낸 답은 ${talkers.map((a) => `${a.model} ${comma(a.talk)}편`).join(', ')}이에요.</p></details>
<p class="src"><a href="${PRODUCTS}">GenRank.com에서 물건을 추천한 답 읽기</a> · ${goodsSpan} 측정. 반품을 말했는지는 저희가 셌어요.</p>`;
}
