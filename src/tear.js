// 일력을 손가락으로 옆으로 밀어 뜯거나, 사진이 가리키는 날까지 여러 장을 잇달아 뜯는다. 위아래로 넘기는 손짓은 그대로 둔다.
import { addDays, diffDays } from './dates.js';
const MOST_PAGES = 7;
/** 두 날 사이에서 넘겨 보일 날짜. 1,095장이라도 고르게 골라 일곱 장만 넘긴다. */
export function pagesBetween(from, to) {
  const all = diffDays(from, to); const count = Math.min(all - 1, MOST_PAGES);
  return Array.from({ length: Math.max(0, count) }, (_, i) => addDays(from, Math.round(((i + 1) * all) / (count + 1))));
}
const TEAR_PX = 90; const START_PX = 12; const TILT = 0.05;
export function enableSwipe(pad, canTear, onTear) {
  let from = null; let sheet = null; let moved = 0;
  const reset = () => { if (sheet) { sheet.style.transform = ''; sheet.classList.remove('held'); } from = null; sheet = null; };
  pad.addEventListener('pointerdown', (e) => { if (e.button !== 0 || !canTear()) return; from = e.clientX; moved = 0; sheet = pad.querySelector('.sheet:not(.torn)'); });
  pad.addEventListener('pointermove', (e) => {
    if (from === null) return; moved = e.clientX - from; if (Math.abs(moved) < START_PX) return;
    if (!pad.hasPointerCapture(e.pointerId)) pad.setPointerCapture(e.pointerId);
    sheet.classList.add('held'); sheet.style.transform = `translateX(${moved}px) rotate(${moved * TILT}deg)`;
  });
  pad.addEventListener('pointerup', () => { const done = from !== null && Math.abs(moved) > TEAR_PX; if (!done) { reset(); return; } sheet.style.transform = ''; from = null; sheet = null; onTear(); });
  pad.addEventListener('pointercancel', reset);
  // 밀다가 놓은 자리에 링크가 있어도 열지 않는다.
  pad.addEventListener('click', (e) => { if (Math.abs(moved) >= START_PX) { e.preventDefault(); moved = 0; } }, true);
}
