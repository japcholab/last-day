// 검사와 README 그림에 쓸 예시 사진 한 장. 첫 화면의 찌그러진 범퍼 그림을 사진 크기로 그리고, 찍은 날은 파일 이름에 적는다.
// 화면 캡처로 만들면 창을 여럿 띄운 동안 가끔 실패해서, 쪽 안의 캔버스로 그린다.
import { SAMPLES } from '../dist/js/album.js';
export async function samplePhoto(browser) {
  const svg = SAMPLES[0].art.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"').replace('viewBox="0 0 100 100"', 'viewBox="0 12 100 75"');
  const page = await browser.newPage(); const jpeg = await page.evaluate(async (source) => {
    const image = new Image(); image.src = `data:image/svg+xml,${encodeURIComponent(source)}`; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 900 }); const ctx = canvas.getContext('2d'); ctx.fillStyle = '#cfd3cf'; ctx.fillRect(0, 0, 1200, 900); ctx.drawImage(image, 0, 0); return canvas.toDataURL('image/jpeg', 0.9);
  }, svg); await page.close();
  return { name: 'IMG_20240125_101010.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpeg.split(',')[1], 'base64') };
}
