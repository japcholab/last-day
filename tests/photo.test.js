import { describe, expect, it } from './expect.js';
import { exifDay, nameDay, readPhotoDay } from '../dist/js/photo.js';
/** 찍은 날이 적힌 JPEG 머리말을 만든다. little: 바이트 순서(휴대폰마다 다르다). */
function jpeg(date, { little = true, tag = 0x9003 } = {}) {
  const inSub = tag === 0x9003; const tiff = new DataView(new ArrayBuffer(90)); const u16 = (o, n) => tiff.setUint16(o, n, little); const u32 = (o, n) => tiff.setUint32(o, n, little);
  tiff.setUint16(0, little ? 0x4949 : 0x4d4d); u16(2, 42); u32(4, 8); u16(8, 1);
  const entry = (o, t, type, count, value) => { u16(o, t); u16(o + 2, type); u32(o + 4, count); u32(o + 8, value); };
  if (inSub) { entry(10, 0x8769, 4, 1, 30); u16(30, 1); entry(32, tag, 2, 20, 60); } else entry(10, tag, 2, 20, 60);
  [...`${date} 14:22:33`].forEach((c, i) => tiff.setUint8(60 + i, c.charCodeAt(0)));
  const head = new DataView(new ArrayBuffer(20)); head.setUint16(0, 0xffd8); head.setUint16(2, 0xffe0); head.setUint16(4, 4); head.setUint16(8, 0xffe1); head.setUint16(10, 98); head.setUint32(12, 0x45786966);
  const bytes = new Uint8Array(8 + 10 + 90 + 4); bytes.set(new Uint8Array(head.buffer, 0, 18), 0); bytes.set(new Uint8Array(tiff.buffer), 18); bytes.set([0xff, 0xda, 0, 2], 108);
  return bytes.buffer;
}
const file = (buffer, name) => Object.assign(new Blob([buffer]), { name });
describe('사진에서 찍은 날 읽기', () => {
  it('바이트 순서가 달라도 찍은 날을 읽는다', () => { expect(exifDay(jpeg('2023:12:23'))).toBe('2023-12-23'); expect(exifDay(jpeg('2024:02:29', { little: false }))).toBe('2024-02-29'); });
  it('찍은 날이 없고 바뀐 날만 있으면 그날을 쓴다', () => expect(exifDay(jpeg('2024:05:17', { tag: 0x0132 }))).toBe('2024-05-17'));
  it('없는 날짜, 잘린 사진, JPEG가 아닌 파일은 날짜가 없는 것으로 본다', () => { expect(exifDay(jpeg('2023:13:45'))).toBe(null); expect(exifDay(jpeg('0000:00:00'))).toBe(null); expect(exifDay(jpeg('2023:12:23').slice(0, 40))).toBe(null); expect(exifDay(new Uint8Array([137, 80, 78, 71, 1, 2]).buffer)).toBe(null); expect(exifDay(new ArrayBuffer(0))).toBe(null); });
  it('화면 캡처와 카카오톡 사진은 파일 이름의 날짜를 읽는다', () => { expect(nameDay('Screenshot_20231223-101500.jpg')).toBe('2023-12-23'); expect(nameDay('KakaoTalk_20240117_091522.jpg')).toBe('2024-01-17'); expect(nameDay('2024-05-17 사고.png')).toBe('2024-05-17'); });
  it('날짜가 아닌 긴 숫자는 읽지 않는다', () => { expect(nameDay('1000012345.jpg')).toBe(null); expect(nameDay('1703290000000.jpg')).toBe(null); expect(nameDay('IMG_4821.HEIC')).toBe(null); expect(nameDay('20231345.jpg')).toBe(null); });
  it('사진에 적힌 날을 파일 이름보다 먼저 믿는다', async () => { expect(await readPhotoDay(file(jpeg('2023:12:23'), '20240101.jpg'))).toEqual({ day: '2023-12-23', from: 'photo' }); expect(await readPhotoDay(file(new ArrayBuffer(8), '20240101.png'))).toEqual({ day: '2024-01-01', from: 'name' }); expect(await readPhotoDay(file(new ArrayBuffer(8), 'a.png'))).toBe(null); });
});
