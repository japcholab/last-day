// 수와 이름의 출처: GenRank.com의 질문, 이름, 분야 쪽 주소.
export const SOURCE = 'https://www.genrank.com/ko-kr';
export const genrank = (slug) => `${SOURCE}/q/${slug}`;
export const brandPage = (slug) => `${SOURCE}/e/${encodeURIComponent(slug)}`;
export const categoryPage = (slug = 'services-legal') => `${SOURCE}/c/${slug}`;
export const PRODUCTS = categoryPage('products'); // 물건을 추천해 달라는 질문을 모은 분야
export const escapeHtml = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
