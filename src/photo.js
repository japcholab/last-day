// 그날 찍은 사진에서 날짜만 읽는다. 사진은 이 기기 안에서 앞부분만 읽고, 어디로도 보내지 않는다.
import { isDayKey } from './dates.js';

const HEAD_BYTES = 256 * 1024; // 찍은 날(EXIF)은 JPEG 맨 앞에 있다.
const JPEG = 0xffd8; const APP1 = 0xffe1; const SCAN = 0xffda;
const EXIF_POINTER = 0x8769; const TAKEN = 0x9003; const CHANGED = 0x0132;
const ASCII_DATE = /^(\d{4}):(\d{2}):(\d{2})/;

/** JPEG 바이트에서 찍은 날을 찾는다. 없으면 null. */
export function exifDay(buffer) {
  const v = new DataView(buffer);
  if (v.byteLength < 4 || v.getUint16(0) !== JPEG) return null;
  try {
    for (let at = 2; at + 4 < v.byteLength && v.getUint16(at) !== SCAN; at += 2 + v.getUint16(at + 2)) {
      if (v.getUint16(at) === APP1 && v.getUint32(at + 4) === 0x45786966) return tiffDay(v, at + 10);
    }
  } catch { /* 잘린 사진이면 날짜가 없는 것으로 본다. */ }
  return null;
}
function tiffDay(v, base) {
  const little = v.getUint16(base) === 0x4949;
  const u16 = (o) => v.getUint16(base + o, little); const u32 = (o) => v.getUint32(base + o, little);
  const entries = (o) => new Map(Array.from({ length: u16(o) }, (_, i) => { const e = o + 2 + i * 12; return [u16(e), { size: u32(e + 4), value: u32(e + 8) }]; }));
  const text = (e) => e && Array.from({ length: Math.min(e.size, 20) }, (_, i) => String.fromCharCode(v.getUint8(base + e.value + i))).join('');
  const main = entries(u32(4)); const pointer = main.get(EXIF_POINTER);
  const found = text(pointer && entries(pointer.value).get(TAKEN)) || text(main.get(CHANGED)); const m = found?.match(ASCII_DATE);
  const day = m && `${m[1]}-${m[2]}-${m[3]}`;
  return isDayKey(day) ? day : null;
}

/** 화면 캡처와 카카오톡 사진은 찍은 날이 지워지지만 이름에 날짜가 남는다. 예: Screenshot_20231223-101500.jpg */
export function nameDay(name) {
  const m = name.match(/(?<!\d)(20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?!\d)/);
  const day = m && `${m[1]}-${m[2]}-${m[3]}`;
  return isDayKey(day) ? day : null;
}

/** @returns {{ day: string, from: 'photo' | 'name' } | null} */
export async function readPhotoDay(file) {
  const taken = exifDay(await file.slice(0, HEAD_BYTES).arrayBuffer());
  if (taken) return { day: taken, from: 'photo' };
  const named = nameDay(file.name || '');
  return named ? { day: named, from: 'name' } : null;
}
