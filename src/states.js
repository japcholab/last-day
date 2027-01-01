// 화면이 제대로 보여 줄 수 없을 때 쓰는 말을 모두 모았다: 빈 결과, 느린 응답, API 오류, 한도 초과, 저장 실패, 잘못 넣은 값.
// 규칙: 무슨 일이 있었는지 적고, 지금 무엇을 할 수 있는지 이어서 적는다.
const LIMIT = '오늘 읽을 수 있는 횟수를 다 써서 새 답을 못 받았어요.';
const LATE = 'GenRank.com이 제때 답하지 않아 새 답을 못 받았어요.';
/** 매일 새벽 작업(scripts/fetch-week.mjs)이 남긴 오류 이름마다 화면에 적을 말. */
const API_ERRORS = { RATE_LIMITED: LIMIT, QUOTA_EXCEEDED: LIMIT, UNAVAILABLE: LATE, INTERNAL_ERROR: LATE, NETWORK: LATE };

export const slowAnswer = '새 측정이 있는지 확인하고 있어요. 지금 화면은 그대로 쓸 수 있어요.';
export const checkFailed = (week) => `새 측정이 있는지 확인하지 못했어요. 화면의 답은 ${week} 값이에요.`;
export const apiError = (code, week) => `${API_ERRORS[code] || '새 답을 받는 연결에 문제가 생겼어요.'} 화면의 답은 ${week} 값이고, 내일 새벽에 다시 확인해요.`;
export const oldWeek = (week) => `새 주의 답을 아직 못 읽어서 ${week} 값을 보여 드려요. 날짜 계산은 오늘 기준이에요.`;

export const emptyAnswer = '이번 주 답이 비어 있었어요';
export const vagueAnswer = '기한이 있다고만 했어요';
export const noDeadline = '기한 말이 없어요';
export const movedOver = (days) => `쉬는 날 몫까지 ${days} 치가 한꺼번에 끝나요.`;

export const offline = '인터넷이 끊겼어요. 날짜 계산과 내 일은 그대로 쓸 수 있어요.';
export const cannotSave = '이 브라우저에는 저장할 수 없어요. 달력에 넣어 두세요.';
export const cannotCopy = '복사하지 못했어요. 글자를 길게 눌러 복사해 주세요.';
export const futureDay = '아직 오지 않은 날이에요. 일이 일어난 날을 골라 주세요.';
export const shortPaste = 'AI에게 받은 답을 통째로 붙여 넣어 주세요.';
export const unknownPaste = '이 답만 보고는 무슨 일인지 알 수 없었어요. 골라 주시면 이어서 볼게요.';
export const notPicked = '날짜와 일을 고르면 한 일까지 저장해 드려요.';
export const photoWithoutDay = '이 사진에는 찍은 날이 남아 있지 않아요. 날짜를 눌러 직접 골라 주세요.';
export const cannotDraw = '이 브라우저가 열지 못하는 사진이라 날짜만 읽었어요.';
export const noScript = '날짜를 바꾸려면 자바스크립트를 켜 주세요. 법에 정해진 기한과 AI가 한 말은 그대로 볼 수 있어요.';
