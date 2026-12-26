// 사진첩에서 끝나는 날 찾기: 고른 사진마다 찍은 날을 읽고, 그날 일의 마지막 날이 가까운 순서로 벽에 건다.
// 사진은 기기 안에서 앞부분만 읽는다. 올리거나 저장하지 않는다.
import { comma, longDate, periodOf, solve } from './core.js';
import { addDays, dayKey, daysInMonth, parts, shiftMonth } from './dates.js';
import { readPhotoDay } from './photo.js';

export const THREE_YEARS = { name: '3년인 일', months: 36 }; // 무슨 일인지 고르기 전에는 3년으로 센다. 못 받은 월급, 교통사고, 의료사고, 권리금, 보험금이 모두 3년이다.
export const MAX_PHOTOS = 500; const AT_ONCE = 8; const SOON_DAYS = 30; const SHOWN = 60;

/** 사진 여러 장의 날짜를 한꺼번에 읽는다. 날짜가 없는 사진은 day가 null이다. */
export async function readAlbum(files, read = readPhotoDay) {
  const list = [...files].slice(0, MAX_PHOTOS); const found = new Array(list.length); let next = 0;
  const worker = async () => { while (next < list.length) { const i = next; next += 1; const day = await read(list[i]).catch(() => null); found[i] = { file: list[i], day: day?.day ?? null, from: day?.from }; } };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return found;
}
/** 끝나는 날이 가까운 사진부터. 지난 사진은 뒤로 보내고, 미래 날짜와 날짜 없는 사진은 따로 센다. */
export function sortAlbum(photos, today, item = THREE_YEARS) {
  const dated = photos.filter((p) => p.day && p.day <= today).map((p) => ({ ...p, ...solve(item, p.day, today) }));
  const alive = dated.filter((p) => p.left >= 0).sort((a, b) => a.left - b.left); const past = dated.filter((p) => p.left < 0).sort((a, b) => b.left - a.left);
  return { alive, past, soon: alive.filter((p) => p.left <= SOON_DAYS).length, tonight: alive.filter((p) => p.left === 0).length, noDay: photos.length - dated.length };
}
export function albumSummary({ alive, past, soon, tonight, noDay }, item = THREE_YEARS) {
  const all = alive.length + past.length; if (!all) return '날짜가 남아 있는 사진이 없어요. 아래에서 날짜를 직접 골라 주세요.';
  const near = tonight ? `<b>${tonight}장</b>이 오늘 밤 끝나요.` : soon ? `<b>${soon}장</b>이 한 달 안에 끝나요.` : alive.length ? `가장 가까운 사진이 <b>${comma(alive[0].left)}일</b> 남았어요.` : `모두 ${periodOf(item)}이 지났어요.`;
  return `날짜가 있는 사진 ${comma(all)}장 중 ${near}${noDay ? ` 날짜가 없는 사진 ${comma(noDay)}장은 뺐어요.` : ''}`;
}
/** 여기서 '장'은 사진을 세는 말이다. 남은 날까지 '18장'이라고 적으면 사진 장수로 읽히므로 날수와 끝나는 날을 적는다. */
const leaf = (p, period) => {
  const when = p.left < 0 ? '지났어요' : p.left === 0 ? '오늘 밤' : `${comma(p.left)}일`; const until = `${p.last.slice(2).replaceAll('-', '.')}${p.left < 0 ? '' : '까지'}`;
  return `<li><button type="button" class="leaf${p.left < 0 ? ' gone' : p.left <= SOON_DAYS ? ' near' : ''}" data-day="${p.day}" data-from="${p.from || ''}" aria-label="${longDate(p.day)}에 찍은 사진${p.label ? `, ${p.label}` : ''}. ${period} 기한이면 마지막 날은 ${longDate(p.last)}">${p.art || `<img src="${p.src}" alt="" loading="lazy">`}<b>${when}</b><small>${until}</small></button></li>`;
};
export const albumWall = ({ alive, past }, item = THREE_YEARS) => [...alive, ...past].slice(0, SHOWN).map((p) => leaf(p, periodOf(item))).join('');
/** 사진에는 날짜만 있고 무슨 일인지는 없다. 일을 고르면 그 기한으로 벽을 다시 건다. */
const labelOf = (item) => (item === THREE_YEARS ? item.name : `${item.name} ${periodOf(item)}`);
export const albumPick = (cases, item = THREE_YEARS) => `<p class="say dial" id="album-pick">무슨 일이었나요?<br><span class="pick"><span>${labelOf(item)}</span><select id="album-case" aria-label="사진을 찍은 날 무슨 일이 있었나요">${[THREE_YEARS, ...cases].map((c) => `<option value="${c.id || ''}"${c === item ? ' selected' : ''}>${labelOf(c)}</option>`).join('')}</select></span></p>`;

// 사진을 고르기 전에 보여 주는 예시 그림. 직접 그렸다. 첫 장은 첫 문장의 '3년 전 오늘 찍은 사고 사진'이라 오늘 밤 끝난다.
const art = (body, back) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${back}"/>${body}</svg>`;
const INK = '#17150f'; const PAPER = '#fdfdfb'; const RED = '#c4161c'; const BLUE = '#17469e';
export const SAMPLES = [
  { ago: 0, label: '찌그러진 범퍼', art: art(`<path d="M0 78h100v22H0z" fill="#6f6a5c"/><path d="M-4 40 18 38l12-16h48l26 20v34H-4z" fill="${BLUE}" stroke="${INK}" stroke-width="2"/><path d="M34 27h18v14H24z" fill="${PAPER}"/><path d="m104 50-20 6 8 7-14 5 9 8" fill="none" stroke="${PAPER}" stroke-width="3"/><circle cx="26" cy="78" r="11" fill="${INK}"/><circle cx="26" cy="78" r="4" fill="${PAPER}"/><circle cx="74" cy="78" r="11" fill="${INK}"/><circle cx="74" cy="78" r="4" fill="${PAPER}"/>`, '#cfd3cf') },
  { ago: 9, label: '급여 명세서', art: art(`<g transform="rotate(-5 50 50)"><path d="M24 14h52v74H24z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M31 25h24M31 38h38M31 47h38M31 56h38" stroke="${INK}" stroke-width="3"/><path d="M31 74h38" stroke="${RED}" stroke-width="6"/></g>`, '#b9b3a2') },
  { ago: 26, label: '문 닫은 가게', art: art(`<path d="M10 20h80v80H10z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M10 20h80v16H10z" fill="${RED}"/><path d="M16 46h68M16 55h68M16 64h68M16 73h68M16 82h68M16 91h68" stroke="#8d8879" stroke-width="4"/><path d="M34 52h32v24H34z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M40 60h20M40 68h13" stroke="${INK}" stroke-width="3"/>`, '#d8c9a0') },
  { ago: 164, label: '병원 팔찌', art: art(`<path d="M-4 70c30-26 74-34 110-16v26C70 62 30 70-4 98z" fill="#e2b48f"/><path d="M34 47c10-4 20-6 30-6l3 27c-10 0-19 2-28 6z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M41 54l18-4M43 62l12-3" stroke="${INK}" stroke-width="3"/>`, '#9fb3b0') },
  { ago: 402, label: '문자 화면', art: art(`<path d="M22 6h56v90H22z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><path d="M29 20h32v14H29zM29 58h27v12H29z" fill="#d9d6cb"/><path d="M41 39h30v14H41z" fill="#e9b52e"/><path d="M33 27h20M45 46h20M33 64h15" stroke="${INK}" stroke-width="2.5"/>`, '#8a8574') },
  { ago: -38, label: '진단서', art: art(`<path d="M20 12h60v78H20z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M34 24h32M28 38h44M28 47h44M28 56h44" stroke="${INK}" stroke-width="3"/><circle cx="64" cy="74" r="9" fill="none" stroke="${RED}" stroke-width="3"/><path d="M60 74h8M64 70v8" stroke="${RED}" stroke-width="2"/>`, '#a89f88') },
];
/** 택배는 이레 만에 끝나므로 그림을 따로 건다. ago가 7이면 오늘 받은 것이다. 지난 사진은 긴 연휴에도 지난 날이 되게 넉넉히 뒤로 둔다. */
export const PARCEL_SAMPLES = [
  { ago: 1, label: '택배 상자', art: art(`<path d="M12 40 50 28l38 12v42L50 94 12 82z" fill="#c79a5f" stroke="${INK}" stroke-width="2"/><path d="M12 40l38 12 38-12M50 52v42" fill="none" stroke="${INK}" stroke-width="2"/><path d="m31 34 38 12v12l-9-3-9 3V46L25 36z" fill="#e9d9b4"/><path d="M58 66l22-7v14l-22 7z" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/><path d="M62 69l14-4M62 74l9-3" stroke="${INK}" stroke-width="2"/>`, '#9fb3b0') },
  { ago: 5, label: '새 신발', art: art(`<path d="M8 66h84v26H8z" fill="${RED}" stroke="${INK}" stroke-width="2"/><path d="M5 58h90v10H5z" fill="#a81218" stroke="${INK}" stroke-width="2"/><path d="M16 56c0-14 6-22 14-26 5 8 14 12 26 14 14 2 24 4 26 12z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="m36 38-5 7M43 41l-5 7M50 43l-4 7" stroke="${INK}" stroke-width="2.5"/><path d="M36 74h28v10H36z" fill="${PAPER}"/>`, '#cfd3cf') },
  { ago: -14, label: '붙어 온 송장', art: art(`<g transform="rotate(4 50 50)"><path d="M14 18h72v64H14z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><path d="M14 34h72" stroke="${INK}" stroke-width="2"/><path d="M20 26h26" stroke="${INK}" stroke-width="4"/><path d="M20 42h38M20 50h30" stroke="${INK}" stroke-width="3"/><path d="M22 60v16M27 60v16M30 60v16M36 60v16M39 60v16M45 60v16M50 60v16M53 60v16M59 60v16M64 60v16M67 60v16M73 60v16M78 60v16" stroke="${INK}" stroke-width="2"/></g>`, '#c9a878') },
];
/** 그날 끝나려면 언제 찍은 사진이어야 하는지. */
const takenOn = (last, item) => { if (item.days) return addDays(last, -item.days); const [y, m, d] = parts(last); const t = shiftMonth(y, m, -item.months); return dayKey(t.year, t.month, Math.min(d, daysInMonth(t.year, t.month))); };
/** 사진을 고르기 전의 벽. 첫 화면은 3년으로 센 여섯 장, 일마다 여는 쪽은 그 일의 기한으로 센 세 장(곧 끝나는 두 장과 지난 한 장)이고, 가장 많이 찾는 월급의 명세서를 먼저 건다. */
export function sampleWall(today, item) {
  const [crash, payslip] = SAMPLES; const three = [{ ...payslip, ago: crash.ago }, { ...crash, ago: payslip.ago }, SAMPLES.at(-1)];
  const shown = item?.goods ? PARCEL_SAMPLES : item ? three : SAMPLES; const as = item || THREE_YEARS;
  return albumWall(sortAlbum(shown.map((s) => ({ ...s, day: takenOn(addDays(today, s.ago), as) })), today, as), as);
}
