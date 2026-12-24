/**
 * GenRank.com 이름표(entities)에는 로펌이라는 말이 빠져 있지만, 받아 둔 답 글에 '법무법인 ○○'이나 '○○ 법률사무소'로 적힌 것을 읽고 확인한 곳.
 * 왼쪽은 이름표의 이름, 오른쪽은 답 글에 적힌 온전한 이름이다. 새 주의 답에 더 있는지는 node scripts/review.mjs names 로 찾는다.
 */
const OFFICES = { 보상과배상: '보상과배상 법률사무소', 씨앤파트너스: '씨앤파트너스 법률사무소', 헬프미: '헬프미 법률사무소', 우창: '법률사무소 우창' };
const CORPORATIONS = ['대륜', '오현', '로엘', '바른', '태신', '유일', '정세', '안심', '이현', '린', 'YK', '에이블', '에이엘', '로블', '로어스', '테헤란', '인터렉스', '아이앤에스', '대륙아주', '클라스한결', '김앤파트너스'];
export const SHORT_FIRMS = new Map([...Object.entries(OFFICES), ...CORPORATIONS.map((name) => [name, `법무법인 ${name}`])]);
