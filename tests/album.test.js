import { describe, expect, it } from './expect.js';
import { albumSummary, albumWall, MAX_PHOTOS, readAlbum, SAMPLES, sortAlbum } from '../dist/js/album.js';
const TODAY = '2026-12-23'; const photo = (day) => ({ day, src: 'blob:x' });
describe('사진첩에서 끝나는 날 찾기', () => {
  it('끝나는 날이 가까운 사진부터 걸고 지난 사진은 뒤로 보낸다', () => {
    const { alive, past } = sortAlbum(['2025-05-01', '2023-11-01', '2023-12-23', '2024-01-10', '2020-01-01'].map(photo), TODAY);
    expect(alive.map((p) => p.day)).toEqual(["2023-12-23", "2024-01-10", "2025-05-01"]); expect(alive.map((p) => p.left).slice(0, 2)).toEqual([0, 18]); expect(alive[2].last).toBe("2028-05-01"); expect(past.map((p) => p.day)).toEqual(["2023-11-01", "2020-01-01"]);
  });
  it('날짜 없는 사진과 아직 오지 않은 날짜는 빼고 몇 장인지 알린다', () => { const a = sortAlbum([photo(null), photo('2027-01-01'), photo('2024-01-10')], TODAY); expect(a.noDay).toBe(2); expect(albumSummary(a)).toBe('날짜가 있는 사진 1장 중 <b>1장</b>이 한 달 안에 끝나요. 날짜가 없는 사진 2장은 뺐어요.'); });
  it('날짜가 하나도 없으면 직접 고르는 길을 알려 준다', () => expect(albumSummary(sortAlbum([photo(null)], TODAY))).toBe('날짜가 남아 있는 사진이 없어요. 아래에서 날짜를 직접 골라 주세요.'));
  it('오늘 밤 끝나는 사진을 가장 먼저 말한다', () => expect(albumSummary(sortAlbum([photo('2023-12-23'), photo('2024-01-10')], TODAY)).includes('<b>1장</b>이 오늘 밤 끝나요')).toBe(true));
  it('한 장이 망가져도 나머지를 읽고, 고른 순서를 지키고, 500장까지만 읽는다', async () => {
    let reading = 0; let most = 0; const read = async (f) => { reading += 1; most = Math.max(most, reading); await new Promise((d) => setTimeout(d, 0)); reading -= 1; if (f.name === '1') throw new Error('망가진 사진'); return { day: '2024-01-10', from: 'photo' }; };
    const got = await readAlbum(Array.from({ length: MAX_PHOTOS + 20 }, (_, i) => ({ name: String(i) })), read);
    expect(got.length).toBe(MAX_PHOTOS); expect(got[1].day).toBe(null); expect(got[2].file.name).toBe('2'); expect(most <= 8).toBe(true);
  });
  it('예시 그림에도 날짜와 설명이 붙는다', () => { const wall = albumWall(sortAlbum(SAMPLES.map((s) => ({ ...s, day: '2024-01-10' })), TODAY)); expect(wall.match(/<li>/g).length).toBe(SAMPLES.length); expect(wall.includes('2024년 1월 10일에 찍은 사진, 급여 명세서. 3년 기한이면 마지막 날은 2027년 1월 10일')).toBe(true); });
});
