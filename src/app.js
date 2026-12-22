import { CASES } from './cases.js';
import { LENGTHS } from './hand-count.js';
import { findDeadlineTalk, findExactDeadline, longDate, solve, weekdayName } from './core.js';
import { addDays, isDayKey, todayKey } from './dates.js';
import { MEASURED } from './measured.js';
import { adviceText, answerBlock, daySheet, gapLine, lawBlock, leftText, monthly, sheet, sourceText, staleText, stepsBlock, thickness, tornText } from './view.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement.dataset.root;
const KEY = 'last-day:mine';
const TEAR_MS = 460;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = todayKey();
let item = CASES.find((c) => c.id === document.body.dataset.case) || CASES[0];
let base = item.example;
let isExample = true;
let mode = document.body.dataset.mode; // 'day': 그날 끝나는 기한, 'mine': 내 일의 마지막 날
let day = today;

const store = {
  read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter((x) => CASES.some((c) => c.id === x.id) && isDayKey(x.base)); } catch { return []; } },
  write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { say('이 브라우저에는 저장할 수 없어요. 달력에 넣어 두세요.'); return false; } },
};
const mineOf = () => store.read().find((x) => x.id === item.id && x.base === base);

let toastTimer;
function say(text) { const t = $('#toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200); }

function draw(tear) {
  const r = solve(item, base, today); const mine = mode === 'mine';
  const next = mine ? { key: r.last, html: sheet(item, r) } : { key: `day-${day}`, html: daySheet(day, today) };
  const pad = $('#pad');
  const old = pad.querySelector('.sheet:not(.torn)');
  if (old && old.dataset.key !== next.key && tear && !still) {
    old.classList.add('torn'); setTimeout(() => old.remove(), TEAR_MS);
    pad.insertAdjacentHTML('afterbegin', next.html);
  } else if (old) old.outerHTML = next.html;
  document.body.classList.toggle('past', mine && r.left < 0);
  $('#result').hidden = !mine; $('#flip').hidden = mine; $('#legend').hidden = mine; $('#except').hidden = mine; $('#to-today').hidden = mine ? false : day === today;
  $('#stack').style.height = `${mine ? thickness(r.left) : 30}px`;
  $('#left').innerHTML = leftText(r);
  $('#unit').textContent = tornText(item, base, r);
  $('#gap').innerHTML = gapLine(item);
  $('#advice').innerHTML = adviceText(r);
  $('#date-text').textContent = longDate(base);
  $('#case-text').textContent = item.phrase;
  $('#start').textContent = isExample ? `예시 날짜예요. ${item.start}` : item.start;
  $('#monthly').innerHTML = monthly(item, base, today);
  $('#answer').innerHTML = answerBlock(item);
  $('#law').innerHTML = lawBlock(item);
  $('#steps').innerHTML = stepsBlock(item, mineOf()?.done);
  $('#tel').href = `tel:${item.tel[0]}`;
  $('#tel').innerHTML = `<b>${item.tel[0]}</b> ${item.tel[1]}에 전화하기`;
  $('#keep').textContent = mineOf() ? '내 일에서 빼기' : '내 일에 걸어 두기';
  $('#cal').disabled = r.left < 0;
}

function drawMine() {
  const list = store.read(); const box = $('#mine'); box.hidden = !list.length;
  $('#mine-list').innerHTML = list.map((x, i) => {
    const c = CASES.find((k) => k.id === x.id); const r = solve(c, x.base, today); const torn = x.seen - r.left;
    return `<li><button type="button" data-open="${i}"><span class="mini">${Number(r.last.slice(8))}</span><span><b>${c.name}</b>${r.left < 0 ? '마지막 날이 지났어요' : `${r.left}장 남았어요`}${torn > 0 ? ` · 지난번보다 ${torn}장 줄었어요` : ''}</span><span class="done">${c.steps.length}단계 중 ${(x.done || []).length}</span></button></li>`;
  }).join('');
  $('#mine-count').textContent = list.length ? `내 일 ${list.length}` : '';
}
function touchSeen() { const l = store.read(); if (l.length) store.write(l.map((x) => ({ ...x, seen: solve(CASES.find((c) => c.id === x.id), x.base, today).left }))); }

function goMine() { mode = 'mine'; draw(true); $('.wall').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); }
$('#find').addEventListener('click', goMine);
$('#tear').addEventListener('click', () => { day = addDays(day, 1); draw(true); });
$('#to-today').addEventListener('click', () => { mode = 'day'; day = today; draw(true); });

$('#date').addEventListener('change', (e) => {
  if (!isDayKey(e.target.value)) return;
  if (e.target.value > today) { e.target.value = base; say('아직 오지 않은 날이에요. 일이 일어난 날을 골라 주세요.'); return; }
  base = e.target.value; isExample = false; goMine();
});
$('#case').addEventListener('change', (e) => { item = CASES.find((c) => c.id === e.target.value); if (isExample) { base = item.example; $('#date').value = base; } goMine(); });

const icsDate = (k) => k.replaceAll('-', '');
$('#cal').addEventListener('click', () => {
  const r = solve(item, base, today);
  const alarms = [90, 30, 7].filter((n) => n < r.leftWork).map((n) => `BEGIN:VALARM\r\nTRIGGER:-P${n}D\r\nACTION:DISPLAY\r\nDESCRIPTION:${item.name} 마지막 날까지 ${n}일\r\nEND:VALARM`);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//last-day//KO', 'BEGIN:VEVENT', `UID:${item.id}-${base}@last-day`, `DTSTAMP:${icsDate(today)}T000000Z`,
    `DTSTART;VALUE=DATE:${icsDate(r.work)}`, `DTEND;VALUE=DATE:${icsDate(addDays(r.work, 1))}`, `SUMMARY:${item.name} 마지막 평일`,
    `DESCRIPTION:법으로 정해진 마지막 날은 ${longDate(r.last)} ${weekdayName(r.last)}. ${item.law}`, ...alarms, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `마지막날-${item.id}.ics` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  say(`${longDate(r.work)}을 달력 파일로 만들었어요. 열면 알림까지 들어가요.`);
});
$('#keep').addEventListener('click', () => {
  const list = store.read(); const has = mineOf();
  const next = has ? list.filter((x) => !(x.id === item.id && x.base === base)) : [...list, { id: item.id, base, seen: solve(item, base, today).left, done: [] }];
  if (store.write(next)) { say(has ? '내 일에서 뺐어요.' : '걸어 뒀어요. 다시 오면 몇 장 줄었는지 보여 드려요.'); draw(); drawMine(); }
});
$('#steps').addEventListener('change', () => {
  const done = [...document.querySelectorAll('[data-step]:checked')].map((x) => Number(x.dataset.step)); const list = store.read(); const i = list.findIndex((x) => x.id === item.id && x.base === base);
  if (i < 0) list.push({ id: item.id, base, seen: solve(item, base, today).left, done }); else list[i].done = done;
  if (store.write(list)) { drawMine(); $('#keep').textContent = '내 일에서 빼기'; }
});
$('#mine').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (!b) return; const x = store.read()[Number(b.dataset.open)]; item = CASES.find((c) => c.id === x.id); base = x.base; isExample = false; $('#case').value = item.id; $('#date').value = base; goMine(); });
$('#paper').addEventListener('click', () => window.print());

$('#check').addEventListener('click', () => {
  const text = $('#paste').value.trim(); const out = $('#paste-out');
  if (text.length < 20) { out.innerHTML = '<p>AI에게 받은 답을 통째로 붙여 넣어 주세요.</p>'; return; }
  const exact = findExactDeadline(text, LENGTHS[item.slug]); const vague = !exact.length && findDeadlineTalk(text).length > 0; const r = solve(item, base, today);
  const line = `${item.name}(${longDate(base)})의 마지막 날은 ${longDate(r.last)}이다(${item.law}).`;
  const head = exact.length ? `<b>기한이 있어요.</b> 내 날짜로 세면 ${longDate(r.last)}이에요.` : vague ? '<b>기한이 있다고만 했어요.</b> 언제까지인지는 없으니 이 한 줄을 끼워 두세요.' : '<b>이 답에는 마지막 날이 없어요.</b> 이 한 줄을 끼워 두세요.';
  out.innerHTML = `<p>${head}</p><blockquote></blockquote>${exact.length ? '' : '<button type="button" class="line" id="copy">이 한 줄 복사하기</button>'}`;
  out.querySelector('blockquote').textContent = exact.length ? exact[0] : line;
  $('#copy')?.addEventListener('click', async (e) => { try { await navigator.clipboard.writeText(line); e.target.textContent = '복사했어요'; } catch { say('복사하지 못했어요. 글자를 길게 눌러 복사해 주세요.'); } });
});
window.addEventListener('offline', () => say('인터넷이 끊겼어요. 날짜 계산과 내 일은 그대로 쓸 수 있어요.'));

const saved = store.read();
$('#date').max = today; $('#date').value = base; $('#case').value = item.id;
const SLOW_MS = 1500;
function showSource(text) { $('#stale').textContent = text; $('#stale').hidden = !text; }
/** 매일 새벽 작업이 남긴 확인 결과를 읽어, 늦거나 실패했으면 화면에 그대로 적는다. */
async function checkSource() {
  showSource(staleText(today)); if (MEASURED.source !== 'api') return;
  const slow = setTimeout(() => showSource(sourceText.slow), SLOW_MS);
  try { const res = await fetch(`${root}data/status.json`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!res.ok) throw new Error(String(res.status)); const s = await res.json(); clearTimeout(slow); showSource(sourceText.status(s) || staleText(today)); } catch { clearTimeout(slow); showSource(sourceText.failed); }
}
checkSource();
draw(false); drawMine(); if (saved.length) touchSeen();
