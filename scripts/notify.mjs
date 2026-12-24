// 오늘 바뀐 쪽을 검색엔진에 알린다(IndexNow, https://www.indexnow.org). 매일 배포가 끝난 뒤 .github/workflows/daily.yml이 부른다.
import { readFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
/** 비밀값이 아니다. 이 이름의 글 파일이 사이트에 있으면 사이트 주인이 보낸 것으로 받아 준다. */
export const OWNER = 'last-day-by-japcholab';
const ENGINES = ['https://searchadvisor.naver.com/indexnow', 'https://www.bing.com/indexnow'];
export const changedOn = (sitemap, day) => [...sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].filter(([, , at]) => at === day).map(([, url]) => url);
export const message = (urls, site) => ({ host: new URL(site).host, key: OWNER, keyLocation: `${site}/${OWNER}.txt`, urlList: urls });

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const site = process.env.SITE_URL; if (!site?.startsWith('https://')) throw new Error('SITE_URL에 공개 주소를 넣어 주세요.');
  const { todayKey } = await import('../dist/js/dates.js'); const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  const urls = process.argv.includes('--all') ? [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url) : changedOn(sitemap, todayKey());
  for (const engine of ENGINES) {
    const r = await fetch(engine, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(message(urls, site)) }).catch((e) => ({ status: e.message }));
    console.log(`${new URL(engine).host}: 바뀐 쪽 ${urls.length}개를 알렸어요(${r.status}).`);
  }
}
