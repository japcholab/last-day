# 마지막 날

**밤 12시마다 끝나는 법정 기한을 하루 한 장씩 보여 주는 일력입니다. AI가 물건이나 변호사를 추천하면서 빠뜨린 '언제까지'를 알려 줍니다.**

**써 보기: https://japcholab.github.io/last-day/** · [58초 시연 영상](https://www.youtube.com/watch?v=INzq2Jy4zts)

![휴대폰 첫 화면, 택배를 받은 날을 골랐을 때, 쇼핑몰에 보낼 글, 사진첩 벽, 추천받은 이름으로 찾기, 로펌에 전화할 말](docs/phone.png)

> **AI 6곳이 물건을 추천한 답 9,188편은 물건과 브랜드 이름을 54,887번 댔습니다. 산 물건을 7일 안에 돌려보낼 수 있다고 말한 답은 1편입니다.** GenRank.com의 답을 '누가 불렸나'가 아니라 '무엇을 말하지 않았나'로 읽고, 찾은 빈칸을 오늘 밤 끝나는 일로 바꿨습니다.

- **쓰는 사람과 때**: AI가 추천한 물건을 택배로 받은 사람, AI에게 변호사를 추천받은 사람. 무엇을 살지, 누구에게 맡길지는 들었지만 언제까지인지는 못 들었을 때 엽니다.
- **첫 화면**: 다가오는 밤 12시에 끝나는 기한과 남은 시간이 아무것도 넣지 않아도 바로 보입니다. 첫 줄은 7일 전에 받은 택배의 반품입니다. 밤 12시가 지나면 한 장이 저절로 뜯깁니다.
- **내 날짜 고르기**: 택배를 받은 날을 고르면 마지막 날, 쇼핑몰에 그대로 보낼 글, 달력 알림이 나옵니다. 7일이 지났으면 설명과 다른 물건에 주는 3개월로 글이 바뀝니다.
- **사진첩에서 찾기**: 언제였는지 모르면 사진을 여러 장 고르세요. 찍은 날을 읽어 끝나는 날이 가까운 순서로 벽에 겁니다. 3MB 사진 300장을 1초 안에 읽었고([잰 값](docs/album.md)), 사진은 기기 밖으로 나가지 않습니다.
- **AI 답 붙여 넣기**: 무슨 일인지, 마지막 날이 빠졌는지, 이어서 무엇을 할지 찾습니다. 받아 둔 답 9,905편의 98.6%를 맞게 읽었고([잰 값](docs/pasted.md)), 틀리면 눌러서 바꿉니다.
- **추천받은 이름으로 찾기**: 이번 주 답에서 질문 둘 이상에 이름이 나온 로펌 36곳은 쪽이 따로 있습니다. 일과 날짜를 고르면 "제가 센 마지막 날은 …이에요. …까지 맡아 주실 수 있을까요?"처럼 전화해서 읽을 말이 됩니다.
- **다시 오는 때**: 택배를 받을 때마다 7일이 새로 시작되고, 장은 매일 바뀝니다. "내 일에 걸어 두기"를 하면 지난번보다 몇 장 줄었는지 보입니다.
- **이 일력이 끝나는 날**: AI가 언제 있었던 일인지 먼저 묻기 시작하면 이 일력은 필요 없어집니다. 그날이 왔는지 매주 GenRank.com의 새 답으로 셉니다.

## 실행

Node 24. 설치할 패키지는 없고, 저장해 둔 답이 있어 키 없이도 열립니다.

```sh
git clone https://github.com/japcholab/last-day && cd last-day
npm run build && npm run serve   # http://localhost:4173
npm test                         # 239개
npm run key && npm run connect   # 키를 .env에 넣고 새 주의 답 받기
```

## 심사 항목마다 볼 곳

| 항목 | 화면 | 코드 |
|---|---|---|
| 독창성 | 첫 화면: 순위가 아니라 AI가 빠뜨린 기한을 센 일력 한 장 | `src/view.js`의 `daySheet` |
| 데이터 | 첫 문장의 "9,188편 중 1편", 첫 장의 순서와 수, "어디인지는 묻고, 언제인지는 거의 묻지 않았어요" | `scripts/goods.mjs`, `scripts/count.mjs` |
| 사용자와 문제 | 첫 화면의 제목, 한 줄 설명, 남은 시간 | `src/view.js`의 `claim` |
| 핵심 기능 | [택배 반품](https://japcholab.github.io/last-day/parcel/): 날짜 고르기 → 보낼 글 복사 → 달력 알림 | `src/core.js`, `src/goods.js`, `src/calendar.js` |
| 디자인 | 아래 "휴대폰 화면": 종이 일력 한 장 | `src/style.css`, `scripts/phone-check.mjs` |
| 검색 노출 | 아래 "따로 열리는 주소": 쪽마다 다른 제목·설명·공유 그림 | `scripts/build.mjs`, `scripts/pages.mjs` |
| GenRank 연결 | 줄마다 오른쪽 "알려 준 답 1편"을 누르면 그 답이 있는 GenRank.com 쪽, 그 아래에 측정 주 | `src/links.js`, `scripts/fetch-week.mjs` |
| 안정성 | 아래 "빈 결과, 느린 응답, 오류": 때마다 화면에 적는 말 | `src/source-status.js`, `src/states.js` |

## 찾은 것: 이름은 말하고 '언제까지'는 빠뜨린다

물건 답은 택배로 받는 물건을 추천해 달라는 질문 767개(2026년 12월 20일 주, 13일 주는 765개, 빈 답은 뺌), 변호사 답은 법정 기한이 2년 이상인 질문 11개(11월 1일~12월 20일 주, 빈 답 2편은 뺌)에 AI 6곳이 한 답입니다.

| | 세어 본 것 | 답의 수 |
|---|---|---|
| 물건을 추천한 답 9,188편 | 반품 이야기를 꺼낸 답 | 53편 |
| | 반품 기한 7일을 말한 답 | **1편** ([GPT, 12월 13일 주](https://www.genrank.com/ko-kr/q/health-sleep-best-pillow)) |
| 변호사를 추천한 답 526편 | **어느 지역인지** 되물은 답 | 228편 |
| | **언제 있었던 일인지** 되물은 답 | **19편** |
| | 몇 년 안에 움직여야 하는지 말한 답 | 55편(그중 22편이 Claude) |

| 네이버 AI탭, 11편 가운데 | 11/1 | 11/8 | 11/15 | 11/22 | 11/29 | 12/6 | 12/13 | 12/20 |
|---|---|---|---|---|---|---|---|---|
| 어느 지역인지 물은 답 | 0 | 0 | 3 | 1 | 2 | **11** | **11** | **11** |
| 언제 있었던 일인지 물은 답 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

- **네이버 AI탭은 12월 6일 주부터 모든 답에서 '어디'를 묻습니다. '언제'는 8주 내내 묻지 않았습니다.** 법정 기한은 그 일이 있던 날이나 안 날부터 셉니다.
- 교통사고·의료사고 답 190편은 변호사와 로펌 이름을 759번 댔지만 3년을 말한 답은 **4편**이고, 언제인지 물은 말은 하나입니다: "사고 발생 시점과 주요 결과(사망·중증 장애·수술 후유증 등)" ([구글 AI 개요, 12월 20일 주](https://www.genrank.com/ko-kr/q/legal-personal-injury-best-liability-compensation-5))
- 90일·3개월처럼 급한 기한은 191편 중 142편이, 5년인 세금 경정청구는 48편 중 45편이 말했습니다.
- **네이버 AI가 GenRank.com을 출처로 적기 시작했습니다.** 네이버 AI 두 곳의 같은 질문 답에서 11월 1일 주 21편 중 0편, 12월 20일 주 22편 중 15편입니다.
- 되물은 문장 247개와 반품을 꺼낸 답 53편은 뽑아서 모두 읽었습니다(`scripts/review.mjs`). 센 것은 이 서비스이며 GenRank.com의 발표가 아닙니다. 규칙과 예외는 [docs/details.md](docs/details.md)에 있습니다.

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽습니다. `GET /runs`로 측정이 끝난 주를 확인하고, `GET /questions/results`로 최근 주의 답을 질문 50개씩 받습니다(변호사·세무사 16개, 물건 767개). 물건 질문의 목록은 `GET /categories/{key}/questions`, 지난 주의 답은 `GET /questions/{slug}/results?week=`입니다.

| 화면에 나오는 것 | API의 값 |
|---|---|
| 첫 문장의 "9,188편 중 1편" | 물건 질문의 `response_text`에서 7일을 말한 답 |
| 첫 장에 적는 일의 순서와 "48편 중 0편" | 변호사 질문의 `response_text`에서 기한을 말한 답 |
| 어디 228편, 언제 19편, AI가 한 말 그대로 | `response_text`에서 되물은 말 |
| 로펌 이름마다 여는 쪽, 전화할 곳 고르기 | `entities` |
| GenRank.com과 이 일력을 출처로 적은 답 | `citations` |

- **API 답이 바뀌면 화면이 바뀝니다.** 첫 장은 AI가 기한을 자주 빠뜨린 일부터 놓습니다(`src/view.js`의 `endings`). `tests/from-answers.test.js`가 물건 답을 모두 '7일을 말함'으로 바꾸면 택배가 첫 줄에서 맨 뒤로 가고 첫 문장과 인용도 바뀌는지 봅니다. 코드에는 법 조문의 기한 길이만 있습니다.
- **링크**: AI 답을 센 문장마다 그 문장이나 바로 다음 줄에서 그 답이 있는 GenRank.com 쪽이 열립니다. `tests/pages.test.js`가 모든 쪽에서 빠진 곳이 없는지 봅니다. 첫 쪽에만 질문, 로펌(브랜드), 분야 쪽으로 가는 링크가 100개 넘게 있습니다.

```html
<a href="https://www.genrank.com/ko-kr/c/products"><small>AI 답 9,188편 중</small> 알려 준 답 <b>1편</b></a>
```

- **새 주 갱신**: `scripts/fetch-week.mjs`가 `/runs`의 끝난 주와 저장해 둔 주(`data/weeks/`, `data/goods/`)를 견줘 없는 주만 받아 저장합니다. `.github/workflows/daily.yml`이 매일 0시 5분에 실행합니다.

```js
for (const week of await completedWeeks(client, count)) {
  if (existsSync(join(DATA, 'weeks', `${week}.json`))) continue; // 이미 세어 둔 주
  /* 새 주의 답을 받아 */ countWeek(week, SLUGS); // 세고 저장
}
```

## 휴대폰 화면

노란 벽지에 걸린 종이 일력 한 장입니다. 쇠못, 절취선, 남은 장의 두께까지 CSS로 그렸습니다.

```css
:root{--wall:#e9b52e;--paper:#fdfdfb;--ink:#17150f;--red:#c4161c;--blue:#17469e}
body{background:var(--wall);font:400 16px/1.7 "IBM Plex Sans KR"}
h1,h2,h3{font-family:"Noto Serif KR";font-weight:900;letter-spacing:-.045em;line-height:1.28}
main{max-width:480px;padding:0 24px}
```

폭 320~430px 여섯 가지에서 화면 10가지를 잰 60칸([docs/phone.md](docs/phone.md)) 모두 넘침 0px, 글자 13px 이상, 누르는 자리 44px 이상, 대비 5.3:1 이상입니다.

## 따로 열리는 주소

`scripts/build.mjs`가 완성된 HTML로 만들고, 쪽마다 그 내용에 맞는 제목, 설명(meta description), 공유 그림(og:image)을 답니다. [sitemap.xml](https://japcholab.github.io/last-day/sitemap.xml)에 100개가 넘게 있고 날짜 쪽이 매일 늘어납니다(`tests/pages.test.js`가 확인).

| 주소 | 제목의 예 |
|---|---|
| [/q/{질문}/](https://japcholab.github.io/last-day/q/legal-personal-injury-best-traffic-accident/) 16개 | 교통사고 로펌 3년 기한, AI 답 48편 중 한 편도 말하지 않았어요 |
| [/firm/{로펌}/](https://japcholab.github.io/last-day/firm/법무법인-대륜/) 36개(브랜드) | 법무법인 대륜에 전화하기 전에 볼 기한, 90일부터 10년까지 |
| [/c/{분야}/](https://japcholab.github.io/last-day/c/labor/) 4개(카테고리) | 노동 사건의 마지막 날, 90일부터 3년까지 |
| [/ai/{AI}/](https://japcholab.github.io/last-day/ai/claude/) 6개 | Claude에게 변호사를 물으면 기한도 알려 줄까요? 88편 중 22편 |
| [/{일}/](https://japcholab.github.io/last-day/parcel/) 13개 | 택배 반품, 마지막 날은 언제일까요? |
| [/d/{날짜}/](https://japcholab.github.io/last-day/d/2026-12-28/) 날짜마다 | 2026년 12월 28일 밤 12시에 끝나는 법정 기한 |

질문과 답을 구조화 데이터(FAQPage)와 [llms.txt](https://japcholab.github.io/last-day/llms.txt)로도 두고, 매일 바뀐 쪽을 네이버와 Bing에 알립니다(`scripts/notify.mjs`). 12월 27일 주부터는 이 일력을 출처로 적은 답을 세어 첫 쪽에 적습니다(`src/cited.js`).

## 빈 결과, 느린 응답, 오류

키를 숨기려고 브라우저는 API를 부르지 않습니다. 새벽 작업이 API의 성공이나 오류를 사이트의 `data/status.json`에 남기면(저장소에는 없음) 화면이 읽어 이유를 적습니다.

| 때 | 화면에 적는 말 |
|---|---|
| API가 오류를 내거나 답하지 않은 날 | GenRank.com이 제때 답하지 않아 새 답을 못 받았어요. 화면의 답은 12월 20일 주 측정 값이고, 내일 새벽에 다시 확인해요. |
| API 하루 한도를 다 쓴 날 | 오늘 읽을 수 있는 횟수를 다 써서 새 답을 못 받았어요. (뒤는 같음) |
| 기록을 읽는 데 1.5초가 넘을 때 | 새 측정이 있는지 확인하고 있어요. 지금 화면은 그대로 쓸 수 있어요. |
| 기록을 못 읽을 때(끊김, 8초 초과) | 새 측정이 있는지 확인하지 못했어요. 화면의 답은 12월 20일 주 측정 값이에요. |
| AI 답이 비었을 때 | 이번 주 답이 비어 있었어요 |
| 쉬는 날이라 그날 끝나는 기한이 없을 때 | 쉬는 날 몫까지 나흘 치가 한꺼번에 끝나요. |

처리는 `src/source-status.js`, 시험은 `tests/source-status.test.js`, 화면은 [docs/states.png](docs/states.png)입니다.

## 그 밖에

- 날짜는 민법 제157조·제160조·제161조로 세고, 조문은 국가법령정보센터 원문을 확인했습니다. 법률 자문이 아니며 132 대한법률구조공단(반품은 1372 소비자상담센터)으로 안내합니다.
- 잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다.
