// 새 측정이 있는지 확인하는 동안 화면에 알린다: 느릴 때, 실패할 때, API 한도를 다 썼을 때.
export const SLOW_MS = 1500; // 이보다 늦으면 '확인하고 있어요'
export const GIVE_UP_MS = 8000; // 이보다 늦으면 실패로 본다

/**
 * read:  매일 새벽 작업이 남긴 확인 결과(data/status.json)를 읽는 함수
 * show:  화면의 안내 칸에 글을 적는 함수. 빈 글이면 칸을 숨긴다
 * text:  { slow, failed, status(result) } 화면에 적을 말(states.js)
 * stale: 저장해 둔 답이 오래됐을 때의 말. 오래되지 않았으면 빈 글
 */
export async function watchSource({ read, show, text, stale, slowMs = SLOW_MS }) {
  show(stale);
  const slow = setTimeout(() => show(text.slow), slowMs);
  try {
    const response = await read();
    if (response.status === 404) { show(stale); return; } // 아직 확인한 적이 없는 날. 실패가 아니다.
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    show(text.status(await response.json()) || stale); // 한도 초과, API 오류는 이유를 적는다.
  } catch {
    show(text.failed); // 끊김, 시간 초과, 망가진 응답
  } finally {
    clearTimeout(slow);
  }
}
