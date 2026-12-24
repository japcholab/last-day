/** 큰 글자가 종이 폭을 넘지 않게 글자 폭을 어림해 CSS에 넘긴다. '3개월'은 '3년'보다 작게 적힌다. */
export const ems = (text) => [...text].reduce((sum, c) => sum + (/\d/.test(c) ? 0.58 : c === ' ' ? 0.25 : 0.9), 0).toFixed(2);
