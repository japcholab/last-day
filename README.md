# 마지막 날

**사진첩에 3년 전 오늘 찍은 사고 사진이 있다면, 배상도 보험금도 오늘 밤 12시에 끝납니다(쉬는 날이면 다음 평일). 찍은 날을 읽어 권리가 먼저 끝나는 사진부터 벽에 거는 일력입니다.**

**써 보기: https://japcholab.github.io/last-day/** · [시연 영상](https://youtu.be/INzq2Jy4zts)

![첫 화면, 사진첩 벽, 내 마지막 날, 로펌에 전화할 말, 추천받은 이름으로 찾기, 쇼핑몰에 보낼 글](docs/phone.png)

> **변호사를 추천한 AI 답 526편 중 어느 지역인지는 228편이 물었지만, 언제 있었던 일인지는 19편만 물었습니다.**

- **쓰는 사람과 때**: AI에게 변호사를 추천받은 직후의 사람. 누구에게 맡길지는 들었지만 언제까지인지는 못 들었을 때 엽니다.
- **사진첩에서 끝나는 날 찾기**: 사진을 여러 장 고르면 기한이 가까운 순서로 벽에 겁니다. 벽 아래에는 그 기한을 말한 AI 답의 수(3년인 일 6가지는 288편 중 37편)를 적습니다. 3MB 사진 300장을 1초 안에 읽었고([노트북에서 잰 값](docs/album.md)), 사진은 기기 밖으로 나가지 않습니다(`src/album.js`).
- **첫 화면**: 다가오는 밤 12시에 끝나는 일과 남은 시간이 바로 보입니다. 한 장 뜯으면 다음 날이 나오고, 밤 12시가 지나면 저절로 뜯깁니다.
- **다음 행동**: 달력 알림(90일·30일·7일 전), 추천받은 로펌에 전화해서 할 말, 할 일 체크, 상담용 인쇄로 이어집니다.
- **다시 오는 때**: 장이 매일 바뀝니다. "내 일에 걸어 두기"를 하면 지난번보다 몇 장 줄었는지 보입니다.

## 실행

Node 24. 설치할 패키지는 없고, 저장해 둔 답이 있어 키 없이도 열립니다.

```sh
git clone https://github.com/japcholab/last-day && cd last-day
npm run build && npm run serve  # http://localhost:4173
npm test  # 253개
npm run key && npm run connect  # 키를 .env에 넣고 새 주의 답 받기
```

## 찾은 것: '어디'는 228편, '언제'는 19편

법정 기한이 2년 이상인 변호사 질문 11개의 8주 답(2026년 11월 1일~12월 20일 주)입니다.

| 526편 가운데 | 답의 수 |
|---|---|
| **어느 지역인지** 되물은 답 | 228편 |
| **언제 있었던 일인지** 되물은 답 | **19편** |
| 몇 년 안에 움직여야 하는지 말한 답 | 55편 |

- 네이버 AI탭은 12월 6일 주부터 11편 모두에서 '어디'를 묻습니다(11월 1일 주 0편). '언제'는 8주 내내 0편입니다. AI가 먼저 '언제'를 묻는 날 이 일력은 끝나고, 그날이 왔는지 매주 셉니다.
- 교통사고·의료사고 답 190편은 변호사·로펌 이름을 759번 댔지만 3년을 말한 답은 **4편**입니다.
- 물건을 추천한 답 9,188편(12월 13일·20일 주) 중 반품 기한 7일을 말한 답은 **1편**입니다.
- 센 것은 이 서비스이며 GenRank.com의 발표가 아닙니다. 규칙은 [docs/details.md](docs/details.md)에 있습니다.

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽고 브라우저는 API를 부르지 않습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 측정이 끝난 주인지 확인 |
| `GET /questions/results` | 최근 주의 답 받기(변호사·세무사 16개, 물건 767개) |
| `GET /questions/{slug}/results?week=` | 지난 주의 답 받기 |
| `GET /categories/{key}/questions` | 물건 질문의 목록 |

- **오늘 장에 걸 일을 API 답이 고릅니다.** 변호사를 찾는 일 12가지 가운데 그날 밤 끝나고 AI가 기한을 가장 자주 빠뜨린 셋입니다(`src/view.js`의 `endings`). 답을 바꾸면 첫 문장과 순서가 바뀌는지 `tests/from-answers.test.js`가 봅니다.
- **답을 센 문장마다 그 답이 있는 GenRank.com 쪽이 열립니다.** 첫 쪽에만 링크가 100개 넘고, 빠진 곳이 없는지 `tests/pages.test.js`가 모든 쪽을 봅니다.

```html
<a href="https://www.genrank.com/ko-kr/q/legal-realestate-best-general"><small>AI 답 48편 중</small> 알려 준 답 <b>0편</b></a>
```

- **새 주 갱신**: `.github/workflows/daily.yml`이 하루 두 번 `scripts/fetch-week.mjs --goods`를 돌려 변호사 답과 물건 답을 없는 주만 받아 저장합니다.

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

못 받은 때에는 화면의 답이 어느 주의 값인지 이어 적습니다. 시험은 `tests/source-status.test.js`, 화면은 [docs/states.png](docs/states.png)입니다.

## 따로 열리는 주소

`scripts/build.mjs`가 완성된 HTML로 만들고 쪽마다 다른 제목, 설명, 공유 그림(og:image)을 답니다. `sitemap.xml`에 100개가 넘습니다.

| 주소 | 제목의 예 |
|---|---|
| [/q/{질문}/](https://japcholab.github.io/last-day/q/legal-personal-injury-best-traffic-accident/) 16개 | 교통사고 로펌 3년 기한, AI 답 48편 중 한 편도 말하지 않았어요 |
| [/firm/{브랜드}/](https://japcholab.github.io/last-day/firm/법무법인-대륜/) 36개 | 법무법인 대륜에 전화하기 전에 볼 기한, 90일부터 10년까지 |
| [/c/{카테고리}/](https://japcholab.github.io/last-day/c/labor/) 4개 | 노동 사건의 마지막 날, 90일부터 3년까지 |
| [/wage/](https://japcholab.github.io/last-day/wage/) 등 일 13개 | 못 받은 월급, 마지막 날은 언제일까요? |

AI 6곳은 `/ai/{AI}/`, 날짜마다는 `/d/{날짜}/`입니다.

## 휴대폰 화면

노란 벽지에 걸린 종이 일력 한 장입니다. 쇠못, 절취선, 남은 장의 두께까지 CSS로 그렸습니다(`src/style.css`에서 줄여 옮김).

```css
:root{--wall:#e9b52e;--paper:#fdfdfb;--ink:#17150f;--red:#c4161c;--blue:#17469e}
body{background:var(--wall);font:400 16px/1.7 "IBM Plex Sans KR"}
h1,h2,h3{font-family:"Noto Serif KR";font-weight:900;letter-spacing:-.045em;line-height:1.28}
main{max-width:480px;padding:0 24px}
.ends a{min-height:56px}
@media (min-width:900px){.top{grid-template-columns:1fr 400px;gap:0 64px}}
```

폭 320~430px 여섯 가지, 화면 10가지를 잰 60칸([docs/phone.md](docs/phone.md)) 모두 넘침 0px, 글자 13px 이상, 누르는 자리 44px 이상, 대비 5.3:1 이상입니다.

날짜는 민법 제157조·제160조·제161조로 셉니다. 법률 자문이 아니며 132로 안내합니다. 잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다.
