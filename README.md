# 마지막 날

**교통사고 배상은 보통 3년 안에 청구해야 합니다. 사고 난 날 찍은 사진을 누르면 그 마지막 날까지 일력이 뜯겨 나갑니다. AI가 변호사를 추천하면서 거의 묻지 않은 '언제'를 내 사진에서 찾아 줍니다.**

**써 보기: https://japcholab.github.io/last-day/** · [시연 영상](https://youtu.be/INzq2Jy4zts)

![휴대폰 화면: 첫 화면, 사진을 누른 뒤, 사진첩 벽, 내 마지막 날, 전화할 말, 보낼 글](docs/phone.png)

> **변호사를 추천한 AI 답 592편 중 어느 지역인지는 263편이 물었지만, 언제 있었던 일인지는 21편만 물었습니다.** 기한은 일이 있던 날부터 셉니다.

- **쓰는 사람과 때**: AI에게 변호사를 추천받은 직후의 사람. 맡길 곳은 들었지만 언제까지인지는 못 들었을 때 엽니다.
- **한 번 누르기**: 찌그러진 범퍼 사진을 누르면 일력 28장이 뜯겨 1월 25일에 멈추고, 그 장에 AI 6곳이 이 기한을 말했는지가 한 칸씩 적힙니다(12월 28일 기준, `src/strip.js`).
- **내 사진**: 한 장을 고르면 찍은 날부터 세고, 여러 장이면 먼저 끝나는 사진부터 벽에 겁니다. 노트북에서 300장을 0.3초에 걸고([잰 값](docs/album.md)) 기기 밖으로 보내지 않습니다.
- **다음 행동**: 달력 알림(90일·30일·7일 전), 추천받은 로펌에 전화해서 할 말, 할 일 체크, 상담용 인쇄로 이어집니다.
- **다시 오는 때**: 밤 12시마다 장이 바뀝니다. "내 일에 걸어 두기"를 하면 지난번보다 몇 장 줄었는지 보입니다.
- **쪽마다 다른 제목·설명·공유 그림**: 질문·브랜드·카테고리마다 주소가 따로 열립니다([만드는 코드](scripts/pages.mjs)).
- **늦을 때·빈 답·API 오류**: 화면에 그 말을 적습니다(늦음·오류 [화면](docs/states.png)·[코드](src/source-status.js), 빈 답 [코드](src/view.js)).
- **휴대폰**: 폭 320~430px에서 넘침 0px, 글자 13px·누르는 자리 44px 이상입니다([잰 값](docs/phone.md)).
- **새 주 답**: 하루 두 번 확인해 없는 주만 받습니다([예약 작업](.github/workflows/daily.yml)).

## 찾은 것: '어디'는 263편, '언제'는 21편

법정 기한이 2년 이상인 변호사 질문 11개의 9주 답(2026년 11월 1일~12월 27일 주) 592편에서 셌습니다. 몇 년 안에 움직여야 하는지 말한 답은 62편입니다.

- 네이버 AI탭은 12월 6일 주부터 11편 모두에서 '어디'를 묻습니다(11월 1일 주 0편). '언제'는 9주 내내 0편입니다. AI가 먼저 '언제'를 묻는 날 이 일력은 끝나고, 그날이 왔는지 매주 셉니다.
- 교통사고·의료사고 답 214편은 변호사·로펌 이름을 862번 댔지만 3년을 말한 답은 **6편**입니다.
- 물건을 추천한 답 13,789편(12월 13일~27일 주) 중 반품 기한 7일을 말한 답은 **1편**입니다.
- 센 것은 이 서비스이며 GenRank.com의 발표가 아닙니다. [센 규칙](docs/details.md)

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽고 브라우저는 API를 부르지 않습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 측정이 끝난 주인지 확인 |
| `GET /questions/results` | 최근 주의 답 받기(변호사·세무사 16개, 물건 767개) |
| `GET /questions/{slug}/results?week=` | 지난 주의 답 받기 |
| `GET /categories/{key}/questions` | 물건 질문의 목록 |

- **오늘 장에 걸 일을 API 답이 고릅니다.** 변호사를 찾는 일 12가지 가운데 그날 밤 끝나고 AI가 기한을 가장 자주 빠뜨린 셋입니다(`src/view.js`의 `endings`).
- **사진을 누르면 나오는 여섯 칸도 API 답입니다.** 이번 주 답에서 로펌은 몇 곳 추천했고 기한은 몇 곳이 말했는지 셉니다. 답을 바꾸면 여섯 칸과 첫 문장이 바뀌는지 `tests/from-answers.test.js`가 봅니다.
- **답을 센 문장마다 그 답이 있는 GenRank.com 쪽이 열립니다.** 빠진 곳은 `tests/pages.test.js`가 찾습니다.

```html
<a href="https://www.genrank.com/ko-kr/q/legal-realestate-best-general"><small>AI 답 54편 중</small> 알려 준 답 <b>0편</b></a>
```

- **새 주 갱신**: `daily.yml`이 하루 두 번 `scripts/fetch-week.mjs --goods`를 돌립니다.

```js
for (const week of await completedWeeks(client, count)) {
  if (existsSync(join(DATA, 'weeks', `${week}.json`))) continue; // 이미 세어 둔 주
  /* 새 주의 답을 받아 */ countWeek(week, SLUGS); // 세고 저장
}
```

## 빈 결과, 느린 응답, 오류

그 작업이 API의 성공이나 오류를 사이트의 `data/status.json`에 남기고, 화면이 읽어 알립니다(`src/source-status.js`에서 줄여 옮김).

```js
const slow = setTimeout(() => show(text.slow), slowMs); // 1.5초 넘게 늦을 때
try {
  const response = await read(); // 8초에 끊음
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  show(text.status(await response.json()) || stale); // 한도 초과, API 오류
} catch { show(text.failed); } finally { clearTimeout(slow); } // 끊김, 망가진 응답
```

| 때 | 화면에 적는 말 |
|---|---|
| 늦을 때 | 새 측정이 있는지 확인하고 있어요. 지금 화면은 그대로 쓸 수 있어요. |
| 못 읽을 때 | 새 측정이 있는지 확인하지 못했어요. |
| API 오류 | GenRank.com이 제때 답하지 않아 새 답을 못 받았어요. |
| 한도 초과 | 오늘 읽을 수 있는 횟수를 다 써서 새 답을 못 받았어요. |
| 빈 답 | 이번 주 답이 비어 있었어요 |
| 쉬는 날 | 쉬는 날 몫까지 나흘 치가 한꺼번에 끝나요. |

못 받으면 어느 주의 값인지 적습니다. 시험은 `tests/source-status.test.js`입니다.

## 따로 열리는 주소

`scripts/pages.mjs`가 쪽마다 그 내용의 제목, 설명, 공유 그림을 답니다. `sitemap.xml`에 100개가 넘습니다.

```js
`<title>${title}</title><meta name="description" content="${desc}"><meta property="og:image" content="${og}">`
```

| 주소 | 제목의 예 |
|---|---|
| [/q/{질문}/](https://japcholab.github.io/last-day/q/legal-personal-injury-best-traffic-accident/) 16개 | 교통사고 로펌 3년 기한, AI 답 54편 중 한 편도 말하지 않았어요 |
| [/firm/{브랜드}/](https://japcholab.github.io/last-day/firm/법무법인-대륜/) 35개 | 법무법인 대륜에 전화하기 전에 볼 기한, 90일부터 10년까지 |
| [/c/{카테고리}/](https://japcholab.github.io/last-day/c/labor/) 4개 | 노동 사건의 마지막 날, 90일부터 3년까지 |
| [/wage/](https://japcholab.github.io/last-day/wage/) 등 일 13개 | 못 받은 월급, 마지막 날은 언제일까요? |

## 휴대폰 화면

폭에 따라 크기와 칸 수가 바뀝니다(`src/style.css`에서 줄여 옮김).

```css
:root{--wall:#e9b52e;--paper:#fdfdfb}
body{background:var(--wall);font:400 16px/1.7 "IBM Plex Sans KR"}
h1,h2,h3{font-family:"Noto Serif KR"}
h1{font-size:clamp(26px,8vw,31px)}
@media (max-width:359px){.marks{grid-template-columns:1fr 1fr}}
@media (min-width:900px){.top{grid-template-columns:1fr 400px}}
```

## 실행

Node 24. 설치할 패키지는 없고, 저장해 둔 답이 있어 키 없이도 열립니다.

```sh
git clone https://github.com/japcholab/last-day && cd last-day
npm run build && npm run serve  # http://localhost:4173
npm test  # 269개
npm run key && npm run connect  # 키를 넣고 새 주의 답 받기
```

날짜는 민법 제157조·제160조·제161조로 셉니다. 법률 자문이 아니며 132로 안내합니다. 잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다.
