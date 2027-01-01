// 내 사진에 마지막 날 찍기: 필름 카메라가 찍은 날을 남기던 자리에, 그 일의 권리가 끝나는 날을 찍는다.
// 사진은 이 기기 안에서만 그린다. 숫자는 글꼴 없이 일곱 선분으로 그려서 화면(SVG)과 저장한 사진(캔버스)이 같은 모양이다.
import { longDate } from './core.js';
import { parts } from './dates.js';
import { albumTold, heardLine } from './view.js';

const LINES = { a: 'M1 0H7', b: 'M8 1V6', c: 'M8 8V13', d: 'M1 14H7', e: 'M0 8V13', f: 'M0 1V6', g: 'M1 7H7' };
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const STEP = 12; const SPACE = 7; const TICK = 4; export const STAMP_HEIGHT = 14;
const moved = (path, x) => path.replace(/([MH])(\d+)/g, (_, c, n) => `${c}${Number(n) + x}`);

export const stampText = (day) => { const [y, m, d] = parts(day); return `'${String(y).slice(-2)} ${m} ${d}`; };
/** 글자를 선분으로 바꾼다. 한 글자의 높이는 14, 숫자 한 칸은 12다. */
export function stampPath(text) {
  let x = 0; let d = '';
  for (const c of text) {
    if (c === ' ') { x += SPACE; continue; } if (c === "'") { d += `M${x} 0V4`; x += TICK; continue; }
    if (!DIGITS[c]) throw new Error(`찍을 수 없는 글자: ${c}`);
    d += [...DIGITS[c]].map((line) => moved(LINES[line], x)).join(''); x += STEP;
  }
  return { d, width: x - (STEP - 8) };
}
/** kind: 'taken' 찍은 날(주황 글자), 'last' 마지막 날(빨간 딱지). */
export function stampSvg(day, kind) { const { d, width } = stampPath(stampText(day)); return `<svg class="stamp ${kind}" viewBox="-3 -3 ${width + 6} ${STAMP_HEIGHT + 6}" aria-hidden="true"><path d="${d}"/></svg>`; }

const LONG_SIDE = 1600;
export function fitPhoto(width, height) { const k = Math.min(1, LONG_SIDE / Math.max(width, height)); return { width: Math.round(width * k), height: Math.round(height * k) }; }
const bare = (html) => html.replace(/ <small>.*<\/small>/, '').replace(/<[^>]+>/g, '').replace(/\.$/, '');
/** 사진 아래 흰 여백에 적는 두 줄: 무엇이 언제까지인지, 그 기한을 AI는 몇 편이나 말했는지. */
export function cardLines(item, r) {
  const when = `${longDate(r.last)}${r.left < 0 ? '에 끝났어요' : '까지'}`;
  return [item.id ? `${item.name}, ${when}` : `3년 기한이면 ${when}`, `${bare(item.id ? heardLine(item) : albumTold())}. 출처\u00a0GenRank.com`];
}

const COLORS = { paper: '#fdfdfb', ink: '#17150f', soft: '#57503d', red: '#c4161c', taken: '#ff7a1f' };
const TITLE = '"Noto Serif KR", serif'; const BODY = '"IBM Plex Sans KR", sans-serif';
/** 띄어쓰기에서 줄을 바꿔, 글자를 줄이지 않고 칸에 맞춘다. widthOf는 글자의 폭을 재는 함수다. */
export function wrap(text, room, widthOf) {
  const lines = ['']; for (const word of text.split(' ')) { const next = `${lines.at(-1)} ${word}`.trim(); if (lines.at(-1) && widthOf(next) > room) lines.push(word); else lines[lines.length - 1] = next; }
  return lines;
}
function drawStamp(ctx, day, { right, bottom, height, kind, past }) {
  const { d, width } = stampPath(stampText(day)); const k = height / STAMP_HEIGHT; const path = new Path2D(d); const pad = kind === 'last' ? 6 : 0;
  ctx.save(); ctx.translate(right - (width + pad) * k, bottom - (STAMP_HEIGHT + pad) * k); ctx.scale(k, k); ctx.lineCap = 'round';
  if (kind === 'last') { ctx.fillStyle = past ? COLORS.ink : COLORS.red; ctx.fillRect(-pad, -pad, width + pad * 2, STAMP_HEIGHT + pad * 2); } else { ctx.strokeStyle = 'rgba(23,21,15,.72)'; ctx.lineWidth = 4.4; ctx.stroke(path); }
  ctx.strokeStyle = kind === 'last' ? COLORS.paper : COLORS.taken; ctx.lineWidth = 2.2; ctx.stroke(path); ctx.restore();
}
const TITLE_SIZE = 0.058; const TOLD_SIZE = 0.052; const LEADING = 1.42; // 사진 폭에 견준 글자 크기. 폭 320px 휴대폰에서도 작은 글자가 13px를 넘는다.
/** 고른 사진을 그리고 그 위에 찍은 날과 마지막 날을 찍는다. 이 브라우저가 열지 못하는 사진이면 false를 돌려준다. */
export async function drawCard(canvas, file, { item, r, day }) {
  const photo = await createImageBitmap(file).catch(() => null); if (!photo) return false;
  const { width, height } = fitPhoto(photo.width, photo.height); const edge = Math.round(width * 0.03); const ctx = canvas.getContext('2d'); const [title, told] = cardLines(item, r);
  const styles = [{ text: title.replace(/(\d월) /, '$1\u00a0'), px: Math.round(width * TITLE_SIZE), weight: 900, family: TITLE, color: COLORS.ink }, { text: told, px: Math.round(width * TOLD_SIZE), weight: 400, family: BODY, color: COLORS.soft }];
  await Promise.all(styles.map((x) => document.fonts.load(`${x.weight} 20px ${x.family}`, x.text))).catch(() => {}); // 글꼴을 못 받아도 기본 글꼴로 그린다.
  const rows = styles.flatMap((x) => { const font = `${x.weight} ${x.px}px ${x.family}`; ctx.font = font; return wrap(x.text, width, (t) => ctx.measureText(t).width).map((text) => ({ ...x, font, text, tall: Math.round(x.px * LEADING) })); });
  canvas.width = width + edge * 2; canvas.height = edge + height + Math.round(edge * 0.6) + rows.reduce((sum, x) => sum + x.tall, 0) + edge; // 크기를 바꾸면 캔버스가 비워지므로 글자를 잰 다음에 바꾼다.
  ctx.fillStyle = COLORS.paper; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(photo, edge, edge, width, height); photo.close();
  const unit = Math.min(width, height) / 100; const right = edge + width - unit * 4; const bottom = edge + height - unit * 4; const tall = unit * 8;
  drawStamp(ctx, r.last, { right, bottom, height: tall, kind: 'last', past: r.left < 0 }); drawStamp(ctx, day, { right: right - unit, bottom: bottom - tall * 2.25, height: tall * 0.62, kind: 'taken' });
  let y = edge + height + Math.round(edge * 0.6); ctx.textBaseline = 'middle'; for (const x of rows) { ctx.font = x.font; ctx.fillStyle = x.color; ctx.fillText(x.text, edge, y + x.tall / 2); y += x.tall; }
  return true;
}
export const cardBlock = '<section class="card no-print" id="card" aria-label="마지막 날을 찍은 내 사진"><canvas role="img"></canvas><button type="button" class="btn" id="save-card">마지막 날이 찍힌 사진 저장하기</button><p class="start">사진은 이 기기 안에서만 그려요. 저장하지 않으면 남지 않아요.</p></section>';
const JPEG_QUALITY = 0.92;
/** 휴대폰에서는 공유 창으로 사진첩에 넣고, 공유 창이 없으면 내려받는다. */
export async function saveCard(canvas, name) {
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/jpeg', JPEG_QUALITY); }); const file = new File([blob], `${name}.jpg`, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'closed'; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved';
}
