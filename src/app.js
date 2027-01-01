import { albumPick, albumSummary, albumWall, MAX_PHOTOS, readAlbum, sampleWall, sortAlbum, THREE_YEARS } from './album.js';
import { alarmsOf, calendarOf } from './calendar.js';
import { CASES, namesFor } from './cases.js';
import { byPeriod, exampleOf, longDate, solve } from './core.js';
import { addDays, isDayKey, todayKey } from './dates.js';
import { readPasted, slipOf } from './pasted.js';
import { GIVE_UP_MS, watchSource } from './source-status.js';
import { cardBlock, drawCard, saveCard } from './stamp.js';
import { cannotCopy, cannotDraw, cannotSave, futureDay, notPicked, offline, photoWithoutDay, shortPaste } from './states.js';
import { ownSheet, photoSheet, stripButtons, stripPhotos } from './strip.js';
import { enableSwipe, pagesBetween } from './tear.js';
import { albumTold, answerBlock, callBlock, callText, callTitle, clockText, dayLine, daySheet, homeTitle, lawBlock, missingText, notUsualText, PARTS, passingSheet, periodSheet, PICK_FIRM, resultBlock, sayLines, sheet, sourceText, staleText, startText, stepsBlock, thickness, yearEndText } from './view.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement.dataset.root;
const KEY = 'last-day:mine';
const TEAR_MS = 460; const NEXT_TEAR_MS = 70; // 한 장이 뜯기는 시간, 여러 장일 때 다음 장이 따라 뜯기는 간격
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let today = todayKey();
let item = CASES.find((c) => c.id === document.body.dataset.case) || CASES[0];
let base = exampleOf(item, today);
let isExample = true; // 날짜를 아직 고르지 않아 먼저 적어 둔 날이 보인다.
let isPicked = document.body.dataset.mode === 'mine'; // 무슨 일인지 골랐다. 일마다 여는 쪽은 처음부터 정해져 있다.
const isReady = () => isPicked && !isExample; // 둘 다 골라야 내 마지막 날을 센다. 그 전에는 먼저 적어 둔 날짜를 내 것처럼 보이지 않는다.
const missing = () => missingText(isPicked, !isExample);
const firmBy = (slug) => namesFor(item).find((n) => n.slug === slug);
let firm = firmBy(new URLSearchParams(location.search).get('firm')); // 추천받은 곳. AI가 이번 주에 댄 이름에서 고르고, 로펌 쪽(/firm/…)에서 넘어오면 골라 둔다.
let mode = document.body.dataset.mode; // 'day': 그날 끝나는 기한, 'mine': 내 일의 마지막 날
let day = document.body.dataset.day || today;
const isHome = mode === 'day' && !document.body.dataset.day; // 첫 화면. 제목이 오늘에 맞춰 바뀐다.
let peek = null; // 사진이 가리키는 장을 보고 있으면 { item, day }. 내 사진이면 무슨 일인지 몰라 item이 없다.
let photo = null; // 고른 사진 한 장 { file, day }. 마지막 날을 찍어 보여 준다. 새로 고치면 사라진다.
let isBorrowed = false; let kept = null; // 걸어 둔 사진에서 온 일이라, 아직 내가 고른 일이 아니다. kept: 사진을 누르기 전에 적혀 있던 일과 날짜.

const store = {
  read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter((x) => CASES.some((c) => c.id === x.id) && isDayKey(x.base)); } catch { return []; } },
  write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { say(cannotSave); return false; } },
};
const mineOf = () => store.read().find((x) => x.id === item.id && x.base === base);
const intro = $('.top > div'); const column = $('.finder').parentElement; // 내 일 목록이 놓일 칸, 결과가 놓일 칸

let toastTimer;
const toast = Object.assign(document.createElement('div'), { id: 'toast', role: 'status' }); document.body.append(toast);
function say(text) { const t = toast; t.textContent = text; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200); }

function draw(tear) {
  const r = solve(item, base, today); const mine = mode === 'mine';
  const ready = mine && isReady(); const next = ready ? { key: r.last, html: sheet(item, r), last: r.last } : mine ? { key: `period-${item.id}`, html: periodSheet(item) } : peek ? { key: `photo-${peek.item?.id || 'own'}-${peek.day}`, html: peek.item ? photoSheet(peek, today) : ownSheet(peek.day, today), last: solve(peek.item || THREE_YEARS, peek.day, today).last } : { key: `day-${day}`, html: daySheet(day, today, root) };
  const h1 = $('h1'); if (isHome && h1.innerHTML !== homeTitle(today)) h1.innerHTML = homeTitle(today);
  const pad = $('#pad');
  const old = pad.querySelector('.sheet:not(.torn)');
  if (old && old.dataset.key !== next.key && tear && !still) {
    pad.querySelectorAll('.torn').forEach((x) => x.remove()); const pages = next.last ? pagesBetween(today, next.last) : [];
    old.classList.add('torn'); pad.insertAdjacentHTML('afterbegin', next.html);
    old.insertAdjacentHTML('beforebegin', pages.map((d, i) => passingSheet(d, (i + 1) * NEXT_TEAR_MS)).reverse().join('')); // 뒤에 놓인 장이 위에 보이므로, 먼저 뜯길 날을 뒤에 둔다.
    const gone = [old, ...pad.querySelectorAll('.passing')]; setTimeout(() => gone.forEach((x) => x.remove()), TEAR_MS + pages.length * NEXT_TEAR_MS);
  } else if (old) old.outerHTML = next.html;
  document.body.classList.toggle('past', ready && r.left < 0); drawResult(ready, r);
  if (document.body.dataset.mode === 'day') {
    arrange(PARTS[isPicked ? 'mine' : 'day']); for (const id of ['flip', 'except', 'shortcuts', 'strip', 'hint']) $(`#${id}`).hidden = mine; for (const id of ['legend', 'send']) $(`#${id}`).hidden = mine || Boolean(peek);
    for (const name of AFTER_PICK) $(`[data-part="${name}"]`).hidden = !isPicked; $('#use-photo').hidden = !isBorrowed || !peek; $('#to-today').hidden = !mine && !peek && day === today;
    document.querySelectorAll('[data-shot]').forEach((x) => x.setAttribute('aria-pressed', String(!mine && isBorrowed && x.dataset.shot === peek?.item.id)));
  }
  hangCard(); drawClock(); $('#stack').style.height = `${ready ? thickness(r.left) : 30}px`;
  $('#date-text').textContent = longDate(base);
  $('#case-text').textContent = item.phrase;
  $('#start').textContent = isExample ? startText(item) : isPicked ? item.start : '다른 일이었다면 눌러 바꾸고, 맞으면 아래를 눌러 주세요.';
  const year = $('#year'); if (year) { year.innerHTML = yearEndText(today, isPicked ? item : undefined); year.hidden = !year.innerHTML; }
  document.querySelectorAll('[data-matter]').forEach((x) => { x.textContent = item.name; }); const sample = $('#sample'); if (sample) sample.hidden = isPicked; // 고르기 전에는 먼저 적어 둔 일의 이야기다.
  $('#answer').innerHTML = answerBlock(item);
  firm = firmBy(firm?.slug);
  $('#call-title').textContent = callTitle(item); $('#call').innerHTML = callBlock(item, base, r, firm, missing());
  $('#law').innerHTML = lawBlock(item);
  $('#steps').innerHTML = stepsBlock(item, mineOf()?.done);
  $('#tel').href = `tel:${item.tel[0]}`;
  $('#tel').innerHTML = `<b>${item.tel[0]}</b> ${item.tel[1]}에 전화하기`;
}
/** 무슨 일인지 고르기 전에는 남의 이야기로 읽히는 구역이라, 고른 뒤에 펼친다. 자바스크립트가 없으면 모두 보인다. */
const AFTER_PICK = ['answer', 'call', 'steps', 'law'];
/** 첫 화면에서 내 일을 고르면 전화할 말과 할 일을 결과 가까이 올리고, 오늘 장으로 돌아가면 되돌린다. */
function arrange(order) {
  const shown = [...document.querySelectorAll('[data-part]')]; if (shown.every((part, i) => part.dataset.part === order[i])) return;
  const end = shown.at(-1).nextElementSibling; for (const name of order.slice(1)) end.before($(`[data-part="${name}"]`)); // 맨 앞의 사진첩은 두 차례에서 자리가 같다.
}
/** 결과는 일을 고른 뒤에만 넣는다. 다시 그려도 누르던 단추에 초점이 남는다. */
function drawResult(mine, r) {
  const old = $('#result'); if (!mine) { old?.remove(); return; }
  const focused = document.activeElement?.id; const html = resultBlock(item, base, r, today, Boolean(mineOf()));
  if (old) old.innerHTML = html; else column.insertAdjacentHTML('afterbegin', `<section id="result">${html}</section>`);
  if (focused === 'keep') $('#keep').focus({ preventScroll: true });
}

function drawMine() {
  const list = store.read(); const box = $('#mine');
  if (!list.length) box?.remove(); else if (!box) intro.insertAdjacentHTML('beforeend', '<section id="mine" aria-label="내 일"><ul></ul></section>');
  if (list.length) $('#mine ul').innerHTML = list.map((x, i) => {
    const c = CASES.find((k) => k.id === x.id); const r = solve(c, x.base, today); const torn = x.seen - r.left;
    return `<li><button type="button" data-open="${i}"><span class="mini">${Number(r.last.slice(8))}</span><span><b>${c.name}</b>${r.left < 0 ? '마지막 날이 지났어요' : r.left ? `${r.left}장 남았어요` : '오늘이 마지막 날이에요'}${torn > 0 ? ` · 지난번보다 ${torn}장 줄었어요` : ''}</span><span class="done">${c.steps.length}단계 중 ${(x.done || []).length}</span></button></li>`;
  }).join('');
  $('#mine-count').textContent = `내 일 ${list.length}`; $('#mine-count').hidden = !list.length;
}
function touchSeen() { const l = store.read(); if (l.length) store.write(l.map((x) => ({ ...x, seen: solve(CASES.find((c) => c.id === x.id), x.base, today).left }))); }

/** 고른 사진에 찍은 날과 마지막 날을 찍는다. 날짜를 바꾸거나 오늘 장으로 돌아가면 치운다. */
let drawn = ''; // 지금 그려 둔 사진과 일. 같은 그림을 다시 그리지 않는다.
async function hangCard() {
  const isMine = photo && photo.day === base && (mode === 'mine' || (peek && !isBorrowed)); if (!isMine) { $('#card')?.remove(); drawn = ''; return; }
  const matter = mode === 'mine' ? item : THREE_YEARS; const key = `${photo.id}-${matter.id || ''}-${today}`; if (drawn === key) return; drawn = key;
  const r = solve(matter, base, today); const canvas = document.createElement('canvas'); const ok = await drawCard(canvas, photo.file, { item: matter, r, day: base }); if (drawn !== key) return; // 그리는 사이 다른 날짜를 골랐다.
  $('#card')?.remove(); if (!ok) { say(cannotDraw); return; }
  $('.wall').insertAdjacentHTML('afterend', cardBlock); $('#card canvas').replaceWith(canvas); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `${longDate(base)}에 찍은 내 사진에 마지막 날 ${longDate(r.last)}을 찍었어요.`);
  $('#save-card').addEventListener('click', async () => { if ((await saveCard(canvas, `마지막날-${r.last}`)) === 'saved') say('마지막 날이 찍힌 사진을 저장했어요.'); });
}
const goTo = (part) => part.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
/** 날짜와 일을 모두 골랐으면 내 마지막 날로 넘긴다. 하나라도 남았으면 고르는 자리에 머문다. */
function settle() { peek = null; isBorrowed = false; if (isReady()) { mode = 'mine'; toast.classList.remove('show'); } draw(true); if (isReady()) goTo($('.wall')); }
$('#find').addEventListener('click', () => { isPicked = true; isExample = false; settle(); }); // 적힌 문장이 맞다고 누른 것이다.
const tear = () => { const { last } = peek ? solve(peek.item || THREE_YEARS, peek.day, today) : {}; day = addDays(last > day ? last : day, 1); peek = null; draw(true); };
$('#tear')?.addEventListener('click', tear);
enableSwipe($('#pad'), () => mode === 'day', tear);

/** 오늘 장에는 그 일들이 끝나는 밤 12시까지 남은 시간을 적는다. 12시가 지나면 장이 저절로 뜯긴다. */
const CLOCK_MS = 10_000;
function drawClock() {
  const by = mode === 'day' && day === today && $('#pad .sheet:not(.torn) .by'); if (!by) return;
  if (!by.querySelector('.clock')) by.insertAdjacentHTML('beforeend', '<b class="clock"></b>');
  by.querySelector('.clock').textContent = clockText(by.closest('.sheet').dataset.until, new Date());
}
setInterval(() => {
  const now = todayKey(); if (now === today) { drawClock(); return; }
  const onToday = mode === 'day' && day === today; today = now; peek = null; giveBack(); $('#date').max = today; if (onToday) day = today;
  draw(true); drawMine(); hangSamples(); hangStrip(); if (onToday) say('밤 12시가 지나 한 장이 뜯겼어요.');
}, CLOCK_MS);

/** 그날 일이 있던 사람에게 그날 장을 보낸다. 날짜마다 주소가 따로 있다. */
$('#send')?.addEventListener('click', async () => {
  const known = await fetch(`${root}d/${day}/`, { method: 'HEAD' }).then((x) => x.ok, () => false);
  const url = new URL(known ? `${root}d/${day}/` : root, location.href).href; const text = dayLine(day);
  if (navigator.share) { try { await navigator.share({ title: '마지막 날', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); say('이 장의 글과 주소를 복사했어요. 붙여 넣어 보내세요.'); } catch { say(cannotCopy); }
});

/** 날짜가 기억나지 않으면 그날 찍은 사진이 알려 준다. 한 장이면 바로 세고, 여러 장이면 끝나는 순서로 벽에 건다. */
const usePhotoDay = (day, from, matter) => {
  giveBack(); if (matter) { item = matter; isPicked = true; $('#case').value = item.id; }
  base = day; isExample = false; $('#date').value = base; settle(); if (!isReady()) { mode = 'day'; peek = { day: base }; draw(true); goTo($('.wall')); }
  say(`${from === 'name' ? '파일 이름에 적힌 날은' : '사진을 찍은 날은'} ${longDate(base)}이에요.${isReady() ? '' : ' 무슨 일이었는지 골라 주세요.'}`);
};
/** 걸어 둔 사진을 누르면 그 일을 골라 보인다. 같은 사진을 또 누르면 오늘로 돌아간다. 내 날짜를 먼저 골라 두었으면 그 날짜로 센다. */
function lookAt(id) {
  if (isBorrowed && peek?.item.id === id) { backToToday(); return; }
  const before = { item, base, isExample, isPicked }; const shot = stripPhotos(today).find((x) => x.item.id === id); const hasMyDay = !isExample && !isPicked; item = shot.item; isPicked = true; $('#case').value = item.id;
  if (hasMyDay) { settle(); return; }
  if (!isBorrowed) kept = before; base = shot.day; isExample = true; isBorrowed = true; $('#date').value = base; mode = 'day'; peek = { item, day: base }; draw(true);
  if ($('#pad').getBoundingClientRect().bottom > innerHeight) goTo($('#strip')); // 화면이 짧으면 AI가 말했는지까지 보이게 올린다.
}
/** 걸어 둔 사진에서 온 일을 내가 고른 것으로 남기지 않고, 누르기 전에 적혀 있던 대로 되돌린다. */
function giveBack() { if (!isBorrowed) return; isBorrowed = false; ({ item, base, isExample, isPicked } = kept); if (isExample) base = exampleOf(item, today); $('#case').value = item.id; $('#date').value = base; }
function backToToday() { mode = 'day'; day = today; peek = null; giveBack(); draw(true); }
$('#strip')?.addEventListener('click', (e) => { const b = e.target.closest('[data-shot]'); if (b) lookAt(b.dataset.shot); });
$('#use-photo')?.addEventListener('click', () => goTo($('.finder')));
$('#pad').addEventListener('change', (e) => { if (e.target.id !== 'photo-case' || !e.target.value) return; item = CASES.find((c) => c.id === e.target.value); isPicked = true; $('#case').value = item.id; settle(); });
function hangStrip() { const strip = $('#strip'); if (!strip || strip.dataset.today === today) return; strip.querySelectorAll('li:has([data-shot])').forEach((x) => x.remove()); strip.insertAdjacentHTML('afterbegin', stripButtons(today)); strip.dataset.today = today; }
hangStrip();
let shots = []; let shotItem; // 벽에 건 사진과, 그 사진들이 무슨 일인지. 고르기 전에는 3년으로 센다.
/** 쪽을 만든 날이 지났으면 고르기 전의 벽도 오늘에 맞춰 다시 건다. 첫 장이 3년 전 오늘 찍은 사진이라 하루만 어긋나도 제목의 밤과 맞지 않는다. */
const samplesFor = document.body.dataset.mode === 'mine' ? item : undefined;
function hangSamples() { const wall = $('#album-wall'); if (shots.length || wall.dataset.today === today) return; wall.innerHTML = sampleWall(today, samplesFor); wall.dataset.today = today; }
hangSamples();
function hang() {
  const album = sortAlbum(shots, today, shotItem); $('#album-pick')?.remove(); $('#album-lead').innerHTML = albumSummary(album, shotItem); $('#album-lead').insertAdjacentHTML('afterend', albumPick(CASES, shotItem));
  $('#album-wall').innerHTML = albumWall(album, shotItem); const told = $('#album-told'); if (told) told.innerHTML = albumTold(shotItem); $('#album-note').textContent = shotItem ? `찍은 날부터 ${byPeriod(shotItem)} 셌어요.` : `찍은 날부터 3년으로 셌어요. ${notUsualText}`;
}
let taken = 0; const takePhoto = (p) => { taken += 1; photo = p?.file ? { id: taken, file: p.file, day: p.day } : null; };
$('#photo').addEventListener('change', async (e) => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  if (files.length > 1) $('#album-lead').textContent = `사진 ${Math.min(files.length, MAX_PHOTOS)}장의 날짜를 읽고 있어요.`;
  const photos = await readAlbum(files);
  if (files.length === 1) { const [p] = photos; if (!p.day) say(photoWithoutDay); else if (p.day > today) say(futureDay); else { takePhoto(p); usePhotoDay(p.day, p.from); } return; }
  shots.forEach((p) => URL.revokeObjectURL(p.src)); shots = photos.map((p) => (p.day ? { ...p, src: URL.createObjectURL(p.file) } : p));
  shotItem = isPicked && !isBorrowed ? item : undefined; hang(); goTo($('#album'));
});
$('#album').addEventListener('change', (e) => { if (e.target.id !== 'album-case') return; shotItem = CASES.find((c) => c.id === e.target.value); hang(); $('#album-case').focus({ preventScroll: true }); });
$('#album-wall').addEventListener('click', (e) => { const leaf = e.target.closest('[data-day]'); if (!leaf) return; const src = leaf.querySelector('img')?.src; takePhoto(src && shots.find((p) => p.src === src)); usePhotoDay(leaf.dataset.day, leaf.dataset.from, shotItem); });
$('#to-today')?.addEventListener('click', backToToday);

$('#date').addEventListener('change', (e) => {
  if (!isDayKey(e.target.value)) return;
  if (e.target.value > today) { e.target.value = base; say(futureDay); return; }
  base = e.target.value; isExample = false; settle();
});
$('#case').addEventListener('change', (e) => { item = CASES.find((c) => c.id === e.target.value); isPicked = true; if (isExample) { base = exampleOf(item, today); $('#date').value = base; } settle(); });

function makeCalendar() {
  const r = solve(item, base, today); const ics = calendarOf(item, base, r, today);
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `마지막날-${item.id}.ics` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  say(`${longDate(r.work)}을 달력 파일로 만들었어요. 열면 ${alarmsOf(r).length ? '알림까지' : '달력에'} 들어가요.`);
}
function toggleKeep() {
  const list = store.read(); const has = mineOf();
  const next = has ? list.filter((x) => !(x.id === item.id && x.base === base)) : [...list, { id: item.id, base, seen: solve(item, base, today).left, done: [] }];
  if (store.write(next)) { say(has ? '내 일에서 뺐어요.' : '걸어 뒀어요. 다시 오면 몇 장 줄었는지 보여 드려요.'); draw(); drawMine(); }
}
column.addEventListener('click', (e) => { if (e.target.id === 'cal') makeCalendar(); else if (e.target.id === 'keep') toggleKeep(); });
$('#call').addEventListener('click', async (e) => {
  if (e.target.id === 'to-date') goTo($('.finder')); if (e.target.id !== 'copy-call') return;
  try { await navigator.clipboard.writeText(sayLines(item, base, solve(item, base, today), firm).join(' ')); e.target.textContent = '복사했어요'; } catch { say(cannotCopy); }
});
$('#call').addEventListener('change', (e) => {
  if (e.target.id !== 'firm') return;
  firm = firmBy(e.target.value); $('#firm-text').textContent = firm?.name || PICK_FIRM; $('#call-text').innerHTML = callText(item, base, solve(item, base, today), firm, missing());
});
$('#steps').addEventListener('change', () => {
  if (!isReady()) { say(notPicked); return; }
  const done = [...document.querySelectorAll('[data-step]:checked')].map((x) => Number(x.dataset.step)); const list = store.read(); const i = list.findIndex((x) => x.id === item.id && x.base === base);
  if (i < 0) list.push({ id: item.id, base, seen: solve(item, base, today).left, done }); else list[i].done = done;
  if (store.write(list)) { drawMine(); const keep = $('#keep'); if (keep) keep.textContent = '내 일에서 빼기'; }
});
intro.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (!b) return; const x = store.read()[Number(b.dataset.open)]; item = CASES.find((c) => c.id === x.id); base = x.base; isPicked = true; isExample = false; $('#case').value = item.id; $('#date').value = base; settle(); });
$('#paper').addEventListener('click', () => window.print());

const SHORTEST_ANSWER = 20; let slip; let pasted; // 붙여 넣은 답을 읽은 결과와 그 글
const readSlip = (matter) => { slip = readPasted(pasted, { item: isPicked ? item : null, base: isExample ? null : base }, today, matter); $('#paste-out').innerHTML = slipOf(slip); };
$('#check').addEventListener('click', () => { pasted = $('#paste').value.trim(); if (pasted.length < SHORTEST_ANSWER) $('#paste-out').innerHTML = `<p>${shortPaste}</p>`; else readSlip(); });
$('#paste-out').addEventListener('change', (e) => { const matter = CASES.find((c) => c.id === e.target.value); if (matter) { readSlip(matter); $('#slip-case').focus({ preventScroll: true }); } });
/** 답이 추천한 곳을 누르거나 내 마지막 날 세기를 누르면, 답에서 읽은 일로 이어 간다. 먼저 고른 일이 따로 있으면 그 일의 날짜는 비우고, 날짜만 골라 두었으면 이어서 쓴다. */
$('#paste-out').addEventListener('click', async (e) => {
  if (e.target.id === 'copy') { try { await navigator.clipboard.writeText(slip.line); e.target.textContent = '복사했어요'; } catch { say(cannotCopy); } return; }
  const named = e.target.dataset.firm; if (!named && e.target.id !== 'count-mine') return;
  if (slip.item !== item) { isExample ||= isPicked; item = slip.item; if (isExample) base = exampleOf(item, today); $('#case').value = item.id; $('#date').value = base; }
  isPicked = true; isBorrowed = false; peek = null; firm = named ? firmBy(named) : firm; if (isReady()) mode = 'mine'; draw(true); goTo(!isReady() ? $('.finder') : named ? $('#call') : $('.wall'));
  if (!isReady()) say(firm ? `${firm.name}에 전화할 말을 준비했어요. 날짜를 골라 주세요.` : '날짜를 골라 주세요.');
});
window.addEventListener('offline', () => say(offline));

const saved = store.read();
$('#date').max = today; $('#date').value = base; $('#case').value = item.id;
/** 새 측정을 확인하는 동안의 안내. 할 말이 있을 때만 칸을 만든다. */
function showSource(text) { $('#stale')?.remove(); if (!text) return; ($('#legend') || $('.wall')).insertAdjacentHTML('afterend', '<p class="stale" id="stale"></p>'); $('#stale').textContent = text; }
const readStatus = () => fetch(`${root}data/status.json`, { cache: 'no-store', signal: AbortSignal.timeout(GIVE_UP_MS) });
watchSource({ read: readStatus, show: showSource, text: sourceText, stale: staleText(today) });
draw(false); drawMine(); if (saved.length) touchSeen(); if (firm) say(`${firm.name}에 전화할 말을 준비했어요. 날짜를 골라 주세요.`);
