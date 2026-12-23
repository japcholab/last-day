# 마지막 날

**오늘 밤 12시에 끝나는 법정 기한을 하루 한 장씩 보여 주는 일력입니다. AI가 변호사를 추천하면서 빠뜨린 날짜입니다.**

**써 보기: https://japcholab.github.io/last-day/**

![왼쪽부터 휴대폰 첫 화면, 사진첩 벽, 내 마지막 날, 질문 쪽](docs/phone.png)

> **AI는 변호사를 추천하면서 어느 지역인지는 222번, 언제 있었던 일인지는 19번 물었습니다.** 기한은 일이 있던 날부터 셉니다. 그래서 이 일력은 날짜부터 봅니다.

- **쓰는 사람과 때**: AI에게 변호사를 추천받은 직후의 사람. 누구에게 맡길지는 들었지만 언제까지인지는 못 들었을 때 엽니다.
- **첫 화면**: 오늘 밤 끝나는 기한과 남은 시간이 넣은 것 없이 바로 보입니다. 예를 들어 꼭 3년 전 오늘 못 받은 월급입니다. 옆으로 밀거나 버튼을 눌러 한 장 뜯으면 내일 끝나는 기한이 나오고, 밤 12시가 지나면 장이 저절로 뜯깁니다.
- **사진첩에서 끝나는 날 찾기**: 언제였는지 기억나지 않으면 사진을 여러 장 고르세요. 사진에 적힌 찍은 날을 읽어, 3년 기한이 가까운 순서로 벽에 겁니다. 시험용 사진 300장을 3.3초에 읽었고(노트북 크롬), 사진은 기기 밖으로 나가지 않습니다(`src/album.js`, `src/photo.js`).
- **내 일**: 사진을 누르거나 날짜와 일을 고르면 내 마지막 날로 넘어갑니다.
- **다음 행동**: 달력 알림(90일·30일·7일 전), 할 일 체크, 전화, 상담용 인쇄로 이어집니다.
- **다시 오는 때**: 장이 매일 바뀝니다. "내 일에 걸어 두기"를 하면 지난번보다 몇 장 줄었는지 보이고, "이 장 보내기"로 그날 일이 있던 사람에게 그날 장을 보냅니다.

| 확인할 것 | 있는 곳 |
|---|---|
| AI 답으로 첫 장의 순서와 숫자 정하기 | `src/view.js`의 `endings`, `daySheet` |
| 새로 끝난 주만 받아 갱신 | `scripts/fetch-week.mjs`, `.github/workflows/daily.yml` |
| 느린 응답, 실패, 한도 초과 안내 | `src/source-status.js`, `tests/source-status.test.js`, 화면은 [docs/states.png](docs/states.png) |
| 색, 글꼴, 여백과 휴대폰 실측 | `src/style.css`, [docs/phone.md](docs/phone.md), 화면은 [docs/phone.png](docs/phone.png) |

## GenRank.com 답에서 찾은 것: '어디'는 222번, '언제'는 19번

변호사를 추천해 달라는 질문 가운데 법정 기한이 2년 이상인 11개의 8주 답(2026년 11월 1일~12월 20일 주) 526편을 셌습니다.

| 526편 가운데 | 답의 수 |
|---|---|
| 사람에게 **어느 지역인지** 되물은 답 | 222편 |
| 사람에게 **언제 있었던 일인지** 되물은 답 | **19편** |
| 몇 년 안에 움직여야 하는지 말한 답 | 55편(그중 22편이 Claude) |
| 답에 나온 변호사·로펌 이름 | 2,005번 |

- '언제'에는 "체불 기간", "계약 기간"처럼 넓은 말도 넉넉하게 넣었습니다. 그래도 19편이고, 교통사고·의료사고 답 190편에서는 **1편**입니다.
- 되물은 말은 `src/ask-back.js`의 규칙으로 셌습니다. '언제'로 센 19편은 문장을 모두 읽었고, '어디'는 표본과 놓친 문장을 읽어 규칙을 고쳤습니다.

기한을 말했는지는 이렇게 갈립니다.

| 법정 기한 | 12월 20일 주 | 8주 합계 |
|---|---|---|
| 90일·3개월 (질문 4개) | 24편 중 17편 | 191편 중 142편 |
| 2년 이상, 변호사 질문 11개 | 66편 중 6편 | 526편 중 55편 |
| 2년 이상, 세금 경정청구 1개 | 6편 중 5편 | 48편 중 45편 |

- 교통사고와 의료사고 질문 4개는 더합니다. 답 190편이 이름을 678번 댔고, 3년을 말한 답은 **4편**입니다. "교통사고 전문 로펌"과 "전세 보증금" 질문은 8주 동안 한 편도 말하지 않았습니다.
- 급한 기한은 대개 말하지만 몇 년 남은 기한은 빠뜨립니다. 세금 경정청구는 예외입니다.
- 지금 측정하는 AI 6곳의 답만 셌고, 답에 없었다는 뜻이지 AI가 모른다는 뜻은 아닙니다.
- 이름은 API가 준 `entities`에서 변호사와 로펌만 세고 협회·공단·찾기 서비스는 뺐습니다(`scripts/count.mjs`의 `isFirm`). 기한은 `src/deadline-talk.js`의 규칙으로 셌고, 센 문장은 `scripts/review.mjs`로 뽑아 Claude Code가 읽으며 규칙을 고쳤습니다.

## GenRank.com API를 쓰는 곳

주소는 `https://www.genrank.com/api/v2`, 키는 환경 변수 `GENRANK_API_KEY`로만 읽습니다(`scripts/genrank.mjs`).

| 경로 | 쓰는 곳 |
|---|---|
| `GET /runs` | 측정이 끝난 주인지 확인. 새 주가 끝났을 때만 답을 받습니다 |
| `GET /questions/results` | 가장 최근 주의 질문 16개 답을 한 번에 받기 |
| `GET /questions/{slug}/results?week=` | 지난 주의 답 받기 |

- **첫 장의 순서와 숫자를 API 답으로 정합니다.** 그날 밤 끝나는 일마다 "48편 중 1편"처럼 기한을 말한 답의 수를 적고, AI가 자주 빠뜨린 일부터 놓습니다(`src/view.js`의 `endings`, `daySheet`). 새 주의 답을 받으면 순서와 숫자가 함께 바뀝니다.
- `response_text`에서 되물은 말과 기한을, `entities`에서 이름을 세어 AI마다 한 말, 주마다 센 값, AI 견주기를 만듭니다. 세는 일은 이 서비스가 하며 GenRank.com의 발표가 아닙니다.
- 센 결과와 짧은 인용은 `data/weeks/`에 저장하고 다시 받지 않습니다. 원문은 저장소에 올리지 않습니다.
- 내 마지막 날 장에는 그 일을 물은 8주 답으로 **"AI 답 48편 중 이 기한을 말한 답은 6편이에요"**를 측정 주와 함께 날짜 바로 아래에 적습니다(`heardLine`). 일을 바꾸면 수도 바뀝니다.
- 숫자가 있는 곳마다 그 GenRank.com 질문 페이지로 가는 링크가 있습니다. 첫 화면에만 38개이고, 합쳐 센 222편·19편·55편 바로 아래에는 센 질문 11개가 모두 링크로 있습니다(`tests/ask-back.test.js`가 11개의 합이 전체와 같은지 확인).
- 새 주 갱신: `scripts/fetch-week.mjs`가 `/runs`의 끝난 주와 `data/weeks/`를 견줘, 없는 주만 받아 셉니다. `.github/workflows/daily.yml`이 매일 0시 5분에 이 작업을 하고 오늘 장을 만들어 올립니다. 저장소에 키를 등록해야 새 답을 받습니다. 받지 못하면 저장해 둔 답을 쓰고, 화면에 어느 주 값인지와 이유를 적습니다.

```js
const weeks = await completedWeeks(client, count);                               // /runs: 측정이 끝난 주
for (const week of weeks) {
  if (existsSync(join(DATA, 'weeks', `${week}.json`))) continue;                 // 이미 세어 둔 주는 다시 받지 않음
  const { results } = await client.get('/questions/results', { slugs });         // 새 주만 받아
  countWeek(week, SLUGS);                                                        // 세고 data/weeks에 저장
}
```
(`scripts/fetch-week.mjs`에서 줄여 옮김)

## 따로 열리는 주소

`scripts/build.mjs`가 모든 쪽을 완성된 HTML로 만듭니다. 자바스크립트가 없어도 날짜와 센 값이 보입니다. 쪽마다 제목, 설명, 대표 주소, 공유 그림이 다르고 `sitemap.xml`에 72개가 있습니다(`tests/pages.test.js`가 확인).

| 주소 | 쪽 | 예 |
|---|---|---|
| `/{일}/` | 일마다 9개 | [못 받은 월급](https://japcholab.github.io/last-day/wage/) |
| `/q/{질문}/` | GenRank.com 질문마다 16개: 주마다 몇 편이 말했는지 | [교통사고 전문 로펌](https://japcholab.github.io/last-day/q/legal-personal-injury-best-traffic-accident/) |
| `/ai/{AI}/` | AI마다 6개: 자주 빠뜨린 기한 | [Claude](https://japcholab.github.io/last-day/ai/claude/) |
| `/d/{날짜}/` | 60일 뒤까지 날짜마다: 그날 밤 끝나는 기한 | [12월 28일](https://japcholab.github.io/last-day/d/2026-12-28/) |

## 휴대폰 화면

폭 320·360·375·390·412·430px에서 쪽 5가지를 열어 쟀습니다. 30칸 모두 **옆으로 넘침 0px, 글자 13px 이상, 누르는 자리 높이 44px 이상, 글자 대비 5.9:1 이상**입니다. 표는 [docs/phone.md](docs/phone.md), 재는 코드는 `scripts/phone-check.mjs`입니다.

노란 벽지에 걸린 종이 일력 한 장이 화면입니다. 390×844 첫 화면에는 위에서부터 제목(64px 높이, Noto Serif KR 31px), 한 줄 설명(16px), 오늘 날짜(Abril Fatface 137px), 오늘 밤 끝나는 일 세 줄(줄마다 56px), 사진첩 버튼(785~839px)이 스크롤 없이 들어옵니다. 요소마다 잰 값은 docs/phone.md에 있습니다. 쇠못, 절취선, 남은 장의 두께까지 그림 없이 CSS로 그렸고, 색은 벽·종이·먹·빨강·파랑만 씁니다. 규칙은 `src/style.css` 맨 위에 적었습니다.

```css
:root{--wall:#e9b52e;--paper:#fdfdfb;--ink:#17150f;--soft:#57503d;--red:#c4161c;--blue:#17469e}
body{background:var(--wall);font:400 16px/1.7 "IBM Plex Sans KR"}      /* 본문 */
h1,h2{font-family:"Noto Serif KR";font-weight:900;letter-spacing:-.045em;line-height:1.28}
main{max-width:480px;padding:0 24px}                                    /* 휴대폰 폭이 기준 */
.ends a{min-height:56px;border-bottom:1px solid var(--edge)}            /* 끝나는 일 한 줄 */
@media (min-width:900px){.top{grid-template-columns:1fr 400px;gap:0 64px}} /* 넓은 화면은 일력을 오른쪽에 */
```
(`src/style.css`에서 줄여 옮김)

## 빈 결과, 느린 응답, 오류

![하루 한도를 다 쓴 때, 확인이 늦어질 때, 확인에 실패한 때, 답에 기한이 없을 때, 사진에 날짜가 없을 때, 인터넷이 끊겼을 때의 화면](docs/states.png)

화면에 적는 말은 `src/states.js`에, 띄우는 처리는 `src/source-status.js`에 있습니다. `tests/source-status.test.js`가 느린 응답, 503, 끊김, 망가진 응답, 한도 초과를 하나씩 넣어 확인합니다.

```js
const slow = setTimeout(() => show(text.slow), slowMs);        // 1.5초 넘게 늦으면 '확인하고 있어요'
try {
  const response = await read();                               // 8초에 끊음
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  show(text.status(await response.json()) || stale);           // 한도 초과, API 오류는 이유를 적음
} catch { show(text.failed); } finally { clearTimeout(slow); } // 끊김, 시간 초과, 망가진 응답
```
(`src/source-status.js`에서 줄여 옮김)

| 때 | 화면에 적는 말 |
|---|---|
| 1.5초 넘게 답이 없을 때 | 새 측정이 있는지 확인하고 있어요. 지금 화면은 그대로 쓸 수 있어요. |
| 확인에 실패했을 때(8초에 끊음) | 새 측정이 있는지 확인하지 못했어요. 화면의 답은 12월 20일 주 측정 값이에요. |
| API 하루 한도를 다 썼을 때 | 오늘 읽을 수 있는 횟수를 다 써서 새 답을 못 받았어요. |
| AI 답이 비어 있을 때 | 이번 주 답이 비어 있었어요 |
| 끝나는 기한이 없는 날 | 쉬는 날이라 끝나는 기한이 없어요 |
| 사진에 날짜가 없을 때 | 이 사진에는 찍은 날이 남아 있지 않아요. 날짜를 눌러 직접 골라 주세요. |
| 인터넷이 끊겼을 때 | 인터넷이 끊겼어요. 날짜 계산과 내 일은 그대로 쓸 수 있어요. |

저장할 수 없는 브라우저, 아직 오지 않은 날짜, 너무 짧은 붙여 넣기, 복사 실패, 자바스크립트 꺼짐에도 할 수 있는 일을 적습니다.

## 날짜 계산
- 민법 제157조(첫날 빼기), 제160조(달 단위)로 셉니다. 마지막 날이 쉬는 날이면 법은 다음 평일까지로 보지만, 일부러 **그 전 평일**을 알려 줍니다.
- 조문은 국가법령정보센터 현행 원문을 확인했습니다. 근로기준법 제28조·제49조, 상가건물 임대차보호법 제10조의4, 민법 제766조·제839조의2·제1019조, 상법 제662조.
- 법률 자문이 아닙니다. 시효가 멈추거나 늘어나는 사정은 계산하지 않고 132로 안내합니다.

## 실행
Node 24. 설치할 패키지는 없습니다. 저장해 둔 답이 있어 키 없이도 열립니다. 글꼴은 Google Fonts(Abril Fatface, IBM Plex Sans KR, Noto Serif KR)를 씁니다.

| 명령 | 하는 일 |
|---|---|
| `npm run build` 뒤 `npm run serve` | http://localhost:4173 에서 보기 |
| `npm test` | 날짜 계산, 공휴일, 사진첩, 기한과 되물은 말 찾기, 쪽마다 다른 제목과 열리는 주소, 느린 응답과 오류, API 한도, GenRank.com 링크 80개 확인 |
| `npm run key` (Windows는 `set-key.cmd`) | 키를 가려서 받아 `.env`에 저장하고 연결 확인 |
| `npm run connect` | **새 주로 갱신**: 최근 주의 답을 받아 세고, 원문을 읽어 정한 기준값과 비교하고, 화면을 만들고 시험 |
| `npm run connect:weeks` | 같은 질문을 재 온 지난 주까지 넓혀 받기 |
| `npm run recount` | API를 부르지 않고 받아 둔 원문으로 다시 세기 |
| `node scripts/review.mjs` | 센 문장을 모두 적어 하나씩 읽어 확인하기 |

## 만든 방법
잡초랩이 기획하고 Claude Code로 코드와 문구를 썼습니다. AI 답은 GenRank.com, 법 조문은 국가법령정보센터, 글꼴은 Google Fonts에서 가져왔습니다.
