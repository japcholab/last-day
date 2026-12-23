# 마지막 날

**오늘 밤 12시에 끝나는 법정 기한을 하루 한 장씩 보여 주는 일력입니다. AI가 변호사를 추천하면서 빠뜨린 날짜입니다.**

**써 보기: https://japcholab.github.io/last-day/**

![왼쪽부터 휴대폰 첫 화면, 사진첩 벽, 내 마지막 날, 질문 쪽](docs/phone.png)

> **AI는 변호사를 추천하면서 어느 지역인지는 222번, 언제 있었던 일인지는 19번 물었습니다.** 기한은 일이 있던 날부터 셉니다. 그래서 이 일력은 날짜부터 봅니다.

- **쓰는 사람과 때**: AI에게 변호사를 추천받은 직후의 사람. 누구에게 맡길지는 들었지만 언제까지인지는 못 들었을 때 엽니다.
- **첫 화면**: 오늘 밤 끝나는 기한과 남은 시간이 넣은 것 없이 바로 보입니다. 예를 들어 꼭 3년 전 오늘 못 받은 월급입니다. 한 장 뜯으면 내일 끝나는 기한이 나오고, 밤 12시가 지나면 장이 저절로 뜯깁니다.
- **사진첩에서 끝나는 날 찾기**: 언제였는지 모르면 사진을 여러 장 고르세요. 찍은 날을 읽어 3년 기한이 가까운 순서로 벽에 겁니다. 시험용 사진 300장을 3.3초에 읽었고(노트북 크롬), 사진은 기기 밖으로 나가지 않습니다(`src/album.js`).
- **다음 행동**: 달력 알림(90일·30일·7일 전), 할 일 체크, 전화, 상담용 인쇄로 이어집니다.
- **다시 오는 때**: 장이 매일 바뀝니다. "내 일에 걸어 두기"를 하면 지난번보다 몇 장 줄었는지 보입니다.

## 실행

Node 24. 설치할 패키지는 없고, 저장해 둔 답이 있어 키 없이도 열립니다.

```sh
git clone https://github.com/japcholab/last-day && cd last-day
npm run build && npm run serve   # http://localhost:4173
npm test                         # 81개
npm run key && npm run connect   # 키를 .env에 넣고 새 주의 답 받기
```

## 찾은 것: '어디'는 222번, '언제'는 19번

법정 기한이 2년 이상인 변호사 질문 11개의 8주 답(2026년 11월 1일~12월 20일 주) 526편을 셌습니다.

| 526편 가운데 | 답의 수 |
|---|---|
| **어느 지역인지** 되물은 답 | 222편 |
| **언제 있었던 일인지** 되물은 답 | **19편** |
| 몇 년 안에 움직여야 하는지 말한 답 | 55편(그중 22편이 Claude) |
| 답에 나온 변호사·로펌 이름 | 2,005번 |

- 어디인지는 이렇게 묻습니다: "어느 지역에서 변호사를 찾으시나요?" ([네이버 AI탭, 12월 20일 주](https://www.genrank.com/ko-kr/q/legal-divorce-best-adultery-lawsuit))
- 교통사고·의료사고 답 190편 가운데 언제인지 물은 말은 이 하나입니다: "사고 발생 시점과 주요 결과(사망·중증 장애·수술 후유증 등)" ([구글 AI 개요, 12월 20일 주](https://www.genrank.com/ko-kr/q/legal-personal-injury-best-liability-compensation-5))
- 같은 190편은 이름을 678번 댔지만, 3년을 말한 답은 **4편**입니다.
- 90일·3개월처럼 급한 기한은 191편 중 142편이 말했습니다. 급한 기한은 말하고 몇 년 남은 기한은 빠뜨립니다.
- 센 것은 이 서비스이며 GenRank.com의 발표가 아닙니다. 세는 규칙과 예외는 [docs/details.md](docs/details.md)에 있습니다.

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽습니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 측정이 끝난 주인지 확인 |
| `GET /questions/results` | 가장 최근 주의 질문 16개 답 받기 |
| `GET /questions/{slug}/results?week=` | 지난 주의 답 받기 |

- **첫 장의 순서와 숫자를 API 답으로 정합니다.** 오늘 밤 끝나는 일마다 기한을 말한 답의 수를 적고, AI가 자주 빠뜨린 일부터 놓습니다(`src/view.js`의 `endings`, `daySheet`). 결과 장에도 고른 일의 수가 측정 주와 함께 나옵니다.
- **숫자나 바로 옆 링크를 누르면 그 GenRank.com 질문이 열립니다.** 첫 쪽에만 38개이고, 222·19·55편 바로 아래에는 센 질문 11개가 모두 링크로 있습니다. 첫 장의 한 줄을 줄여 적으면 이렇습니다.

```html
<li><a href="https://www.genrank.com/ko-kr/q/lawyers-car-accident-compensation-claims-ko">일어난 교통사고의 배상 <span>48편 중 <b>2편</b></span></a></li>
```

- **새 주 갱신**: `scripts/fetch-week.mjs`가 `/runs`의 끝난 주와 `data/weeks/`를 견줘 없는 주만 받아 저장합니다. `.github/workflows/daily.yml`이 매일 0시 5분에 실행하고, 마지막으로 확인한 시각을 [data/status.json](https://japcholab.github.io/last-day/data/status.json)에 남깁니다.

```js
for (const week of await completedWeeks(client, count)) {
  if (existsSync(join(DATA, 'weeks', `${week}.json`))) continue;  // 이미 세어 둔 주
  /* 새 주의 답을 받아 */ countWeek(week, SLUGS);                   // 세고 저장
}
```

## 빈 결과, 느린 응답, 오류

```js
const slow = setTimeout(() => show(text.slow), slowMs);        // 1.5초 넘으면 '확인하고 있어요'
try {
  const response = await read();                               // 8초에 끊음
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  show(text.status(await response.json()) || stale);           // 한도 초과, API 오류는 이유를 적음
} catch { show(text.failed); } finally { clearTimeout(slow); } // '확인하지 못했어요'
```

처리는 `src/source-status.js`, 시험은 `tests/source-status.test.js`, 화면은 [docs/states.png](docs/states.png)입니다. AI 답이 비면 "이번 주 답이 비어 있었어요", 끝나는 기한이 없는 날은 "쉬는 날이라 끝나는 기한이 없어요"라고 적습니다.

## 휴대폰 화면

노란 벽지에 걸린 종이 일력 한 장입니다. 쇠못, 절취선, 남은 장의 두께까지 그림 없이 CSS로 그렸습니다.

```css
:root{--wall:#e9b52e;--paper:#fdfdfb;--ink:#17150f;--red:#c4161c;--blue:#17469e}
body{background:var(--wall);font:400 16px/1.7 "IBM Plex Sans KR"}
h1,h2{font-family:"Noto Serif KR";font-weight:900;letter-spacing:-.045em;line-height:1.28}
main{max-width:480px;padding:0 24px}
.ends a{min-height:56px;border-bottom:1px solid var(--edge)}
@media (min-width:900px){.top{grid-template-columns:1fr 400px;gap:0 64px}}
```

폭 320~430px 여섯 가지에서 쪽 5가지를 쟀습니다. 30칸 모두 넘침 0px, 글자 13px 이상, 누르는 자리 44px 이상, 대비 5.9:1 이상, 머리글과 제목의 왼쪽 끝 차이 0px입니다. 요소마다 잰 값은 [docs/phone.md](docs/phone.md)에 있습니다.

## 따로 열리는 주소

`scripts/build.mjs`가 완성된 HTML로 만들고, 제목·설명(meta description)·공유 그림(og:image)이 쪽마다 다릅니다. [sitemap.xml](https://japcholab.github.io/last-day/sitemap.xml)에 72개가 있습니다(`tests/pages.test.js`가 확인).

| 주소 | 쪽마다 다른 제목의 예 |
|---|---|
| [/q/{질문}/](https://japcholab.github.io/last-day/q/legal-personal-injury-best-traffic-accident/) 16개 | 교통사고 로펌 3년 기한, AI 답 48편 중 한 편도 말하지 않았어요 |
| [/ai/{AI}/](https://japcholab.github.io/last-day/ai/claude/) 6개 | Claude에게 변호사를 물으면 기한도 알려 줄까요? 96편 중 30편 |
| [/{일}/](https://japcholab.github.io/last-day/wage/) 9개 | 못 받은 월급, 마지막 날은 언제일까요? |
| [/d/{날짜}/](https://japcholab.github.io/last-day/d/2026-12-28/) 날짜마다 | 2026년 12월 28일 밤 12시에 끝나는 법정 기한 |

## 그 밖에

- 날짜는 민법 제157조·제160조로 세고, 조문은 국가법령정보센터 원문을 확인했습니다. 법률 자문이 아니며 132로 안내합니다.
- 잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다. 글꼴은 Google Fonts를 씁니다.
