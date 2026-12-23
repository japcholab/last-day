// 일력을 손가락으로 옆으로 밀어 뜯는다. 위아래로 넘기는 손짓은 그대로 둔다.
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
