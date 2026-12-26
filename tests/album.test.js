import { describe, expect, it } from './expect.js';
import { albumSummary, albumWall, MAX_PHOTOS, PARCEL_SAMPLES, readAlbum, SAMPLES, sampleWall, sortAlbum } from '../dist/js/album.js'; import { longDate, nextWorkingDay } from '../dist/js/core.js'; import { addDays } from '../dist/js/dates.js';
const TODAY = '2026-12-23'; const photo = (day) => ({ day, src: 'blob:x' });
describe('사진첩에서 끝나는 날 찾기', () => {
  it('끝나는 날이 가까운 사진부터 걸고 지난 사진은 뒤로 보낸다', () => {
    const { alive, past } = sortAlbum(['2025-05-01', '2023-11-01', '2023-12-23', '2024-01-10', '2020-01-01'].map(photo), TODAY);
    expect(alive.map((p) => p.day)).toEqual(["2023-12-23", "2024-01-10", "2025-05-01"]); expect(alive.map((p) => p.left).slice(0, 2)).toEqual([0, 18]); expect(alive[2].last).toBe("2028-05-01"); expect(past.map((p) => p.day)).toEqual(["2023-11-01", "2020-01-01"]);
  });
  it('날짜 없는 사진과 아직 오지 않은 날짜는 빼고 몇 장인지 알린다', () => { const a = sortAlbum([photo(null), photo('2027-01-01'), photo('2024-01-10')], TODAY); expect(a.noDay).toBe(2); expect(albumSummary(a)).toBe('날짜가 있는 사진 1장 중 <b>1장</b>이 한 달 안에 끝나요. 날짜가 없는 사진 2장은 뺐어요.'); });
  it('날짜가 하나도 없으면 직접 고르는 길을 알려 준다', () => expect(albumSummary(sortAlbum([photo(null)], TODAY))).toBe('날짜가 남아 있는 사진이 없어요. 아래에서 날짜를 직접 골라 주세요.'));
  it('오늘 밤 끝나는 사진을 가장 먼저 말한다', () => expect(albumSummary(sortAlbum([photo('2023-12-23'), photo('2024-01-10')], TODAY)).includes('<b>1장</b>이 오늘 밤 끝나요')).toBe(true));
  it('무슨 일인지 고르면 그 일의 기한으로 다시 걸고, 글에도 그 기한을 적는다', () => { const item = { name: '산재 불승인', days: 90 }; const album = sortAlbum([{ day: '2026-11-20' }, { day: '2026-08-01' }], '2026-12-25', item); expect([album.alive.map((p) => p.last), album.past.length]).toEqual([['2027-02-18'], 1]); expect(albumWall(album, item).includes('90일 기한이면')).toBe(true); expect(albumSummary({ ...album, alive: [] }, item)).toBe('날짜가 있는 사진 1장 중 모두 90일이 지났어요.'); });
  it('남은 날은 사진 장수로 읽히지 않게 며칠인지와 언제까지인지로 적는다', () => {
    const wall = albumWall(sortAlbum([photo('2023-12-23'), photo('2024-01-10'), photo('2020-01-01')], TODAY)); const leaves = [...wall.matchAll(/<b>([^<]+)<\/b><small>([^<]+)<\/small>/g)].map((m) => [m[1], m[2]]);
    expect(leaves).toEqual([['오늘 밤', '26.12.23까지'], ['18일', '27.01.10까지'], ['지났어요', '23.01.02']]);
  });
  it('한 장이 망가져도 나머지를 읽고, 고른 순서를 지키고, 500장까지만 읽는다', async () => {
    let reading = 0; let most = 0; const read = async (f) => { reading += 1; most = Math.max(most, reading); await new Promise((d) => setTimeout(d, 0)); reading -= 1; if (f.name === '1') throw new Error('망가진 사진'); return { day: '2024-01-10', from: 'photo' }; };
    const got = await readAlbum(Array.from({ length: MAX_PHOTOS + 20 }, (_, i) => ({ name: String(i) })), read);
    expect(got.length).toBe(MAX_PHOTOS); expect(got[1].day).toBe(null); expect(got[2].file.name).toBe('2'); expect(most <= 8).toBe(true);
  });
  it('택배는 이레짜리 기한에 맞는 그림을 따로 걸고, 아직 오지 않은 날에 찍은 사진을 걸지 않는다', () => { expect(PARCEL_SAMPLES.every((s) => s.ago <= 7 && s.label && s.art.startsWith('<svg'))).toBe(true); expect(PARCEL_SAMPLES.filter((s) => s.ago < 0).length).toBe(1); });
  it('예시 그림에도 날짜와 설명이 붙는다', () => { const wall = albumWall(sortAlbum(SAMPLES.map((s) => ({ ...s, day: '2024-01-10' })), TODAY)); expect(wall.match(/<li>/g).length).toBe(SAMPLES.length); expect(wall.includes('2024년 1월 10일에 찍은 사진, 급여 명세서. 3년 기한이면 마지막 날은 2027년 1월 10일')).toBe(true); });
  it('사진을 고르기 전의 벽도 여는 날에 맞춘다: 첫 장은 언제 열든 제목의 밤에 끝나는 3년 전 오늘의 사고 사진이다', () => { for (let i = 0; i < 400; i += 1) { const day = addDays(TODAY, i); const [first] = sampleWall(day).match(/aria-label="[^"]+"/); expect([day, first]).toEqual([day, `aria-label="${longDate(`${Number(day.slice(0, 4)) - 3}${day.slice(4)}`)}에 찍은 사진, 찌그러진 범퍼. 3년 기한이면 마지막 날은 ${longDate(nextWorkingDay(day))}"`]); } });
});
