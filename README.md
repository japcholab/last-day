# 마지막 날

**교통사고 배상은 보통 3년 안에 청구해야 합니다. 사고 난 날 찍은 사진을 누르면 사진 속 날짜가 그 마지막 날로 바뀌고, 일력이 그날까지 뜯겨 나갑니다. AI가 변호사를 추천하면서 거의 묻지 않은 '언제'를 내 사진에서 찾아 줍니다.**

**써 보기: https://japcholab.github.io/last-day/** · [시연 영상](https://youtu.be/INzq2Jy4zts)

![휴대폰 화면: 첫 화면, 사진을 누른 뒤, 마지막 날이 찍힌 내 사진, 사진첩 벽, 내 마지막 날, 전화할 말](docs/phone.png)

> **변호사를 추천한 [AI 답 592편](https://www.genrank.com/ko-kr/c/services-legal) 중 어느 지역인지는 263편이 물었지만, 언제 있었던 일인지는 21편만 물었습니다. 교통사고 답 160편에서는 0편입니다.** 기한은 보통 일이 있던 날이나 그 일을 안 날부터 셉니다.

- **쓰는 사람과 때**: AI에게 변호사를 막 추천받은 사람. 맡길 곳은 들었지만 언제까지인지 못 들었을 때 엽니다.
- **한 번 누르기**: 찌그러진 범퍼 사진을 누르면 '24 1 25가 '27 1 25로 바뀌고 일력 28장이 뜯깁니다. 그 장에 AI 6곳이 이 기한을 말했는지 한 칸씩 적힙니다(12월 28일 기준, `src/strip.js`).
- **내 사진에 찍기**: 한 장을 고르면 찍은 날을 읽어 마지막 날을 찍고, 그 기한을 말한 AI 답의 수를 적어 저장합니다. 사진은 기기 밖으로 나가지 않습니다(`src/stamp.js`).
- **사진첩 벽**: 여러 장이면 먼저 끝나는 사진부터 겁니다. 노트북에서 300장에 0.3초입니다([잰 값](docs/album.md)).
- **다음 행동**: 달력 알림(90·30·7일 전), 추천받은 로펌에 전화할 말, 할 일 체크, 상담용 인쇄.
- **다시 오는 때**: 밤 12시마다 장이 바뀝니다. "내 일에 걸어 두기"를 하면 지난번보다 몇 장 줄었는지 보입니다.
- **휴대폰**: 폭 320~430px에서 넘침 0px, 글자 13px·누르는 자리 44px 이상입니다([잰 값](docs/phone.md)).

## 찾은 것: '어디'는 263편, '언제'는 21편

법정 기한이 2년 이상인 변호사 질문 11개의 9주 답(2026년 11월 1일~12월 27일 주) 592편에서 셌습니다. 몇 년 안인지 말한 답은 62편입니다.

- **[교통사고 답 160편](https://www.genrank.com/ko-kr/c/services-legal-personal-injury) 중 '어디'는 74편, '언제'는 0편이 물었습니다.** 의료사고까지 214편은 변호사·로펌 이름을 862번 댔지만 3년은 **6편**만 말했습니다.
- [물건을 추천한 답](https://www.genrank.com/ko-kr/c/products) 13,789편(12월 13일~27일 주) 중 반품 기한 7일을 말한 답은 **1편**입니다.
- 네이버 AI탭은 12월 6일 주부터 11편 모두에서 '어디'를 묻습니다(11월 1일 주 0편). '언제'는 9주 내내 0편입니다. AI가 먼저 '언제'를 묻는 날 이 일력은 끝나고, 그날인지 매주 셉니다.
- 센 것은 저희이며 GenRank.com의 발표가 아닙니다. [센 규칙](docs/details.md)

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 측정이 끝난 주인지 확인 |
| `GET /questions/results` | 최근 주의 답 받기(변호사·세무사 16개, 물건 767개) |
| `GET /questions/{slug}/results?week=` | 지난 주의 답 받기 |
| `GET /categories/{key}/questions` | 물건 질문의 목록 |

- **오늘 장에 걸 일을 API 답이 고릅니다.** 그날 밤 끝나고 AI가 기한을 가장 자주 빠뜨린 셋입니다(`src/view.js`의 `endings`).
- **수는 답 원문에서 셉니다**(`scripts/count.mjs`에서 줄여 옮김). 답을 바꾸면 화면이 바뀌는지 `tests/from-answers.test.js`가 봅니다.

```js
const exact = findExactDeadline(r.response_text, lengths); // '3년'까지 말한 문장
const back = findAskBack(r.response_text); // 어디, 언제를 되물은 문장
const named = firmsIn(r, slug).length; // entities에서 변호사·로펌
```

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

그 작업이 API의 성공이나 오류를 `data/status.json`에 남기고 화면이 읽어 알립니다(`src/source-status.js`에서 줄여 옮김, 시험 `tests/source-status.test.js`).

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

## 따로 열리는 주소

`scripts/pages.mjs`가 쪽마다 제목, 설명, 공유 그림을 답니다. 일 13개와 날짜까지 `sitemap.xml`에 100개가 넘습니다.

```js
`<title>${title}</title><meta name="description" content="${desc}"><meta property="og:image" content="${og}">`
```

| 주소 | 제목의 예 |
|---|---|
| [/q/{질문}/](https://japcholab.github.io/last-day/q/legal-personal-injury-best-traffic-accident/) 16개 | 교통사고 로펌 3년 기한, AI 답 54편 중 한 편도 말하지 않았어요 |
| [/firm/{브랜드}/](https://japcholab.github.io/last-day/firm/법무법인-대륜/) 35개 | 법무법인 대륜에 전화하기 전에 볼 기한, 90일부터 10년까지 |
| [/c/{카테고리}/](https://japcholab.github.io/last-day/c/labor/) 4개 | 노동 사건의 마지막 날, 90일부터 3년까지 |

## 휴대폰 화면

폭에 따라 크기와 칸 수가 바뀝니다(`src/style.css`에서 줄여 옮김).

```css
:root{--wall:#e9b52e;--paper:#fdfdfb}
body{background:var(--wall);font:400 16px/1.7 "IBM Plex Sans KR"}
h1{font-size:clamp(26px,8vw,31px)}
@media (max-width:359px){.marks{grid-template-columns:1fr 1fr}}
@media (min-width:900px){.top{grid-template-columns:1fr 400px}}
```

## 실행

Node 24. 설치할 패키지가 없고 키 없이도 열립니다.

```sh
git clone https://github.com/japcholab/last-day && cd last-day
npm run build && npm run serve  # http://localhost:4173
npm test  # 281개
npm run key && npm run connect  # 새 주의 답 받기
```

날짜는 민법 제157·160·161조로 셉니다. 법률 자문이 아니며 132로 안내합니다. 잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다.
