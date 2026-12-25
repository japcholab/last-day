// AI가 물건을 추천한 답에서, 산 물건을 돌려보낼 수 있다는 이야기(talk)와 받은 날부터 7일 안이라는 기한(said)을 찾는다.
import { plainText } from './deadline-talk.js';

const RETURN = /반품|환불|청약\s?철회|단순\s?변심|반송/;
const SEVEN = /(?<![\d.~∼-])7\s?일(?!\s?[~∼-])|일주일|칠\s?일/; // '10~7일', '7~10일'처럼 범위로 적은 날수는 뺀다.
const IN_TITLE = /100%\s?환불\s?보장|무료\s?교환\s?반품/g; // 링크로 붙은 상품 이름에 들어 있는 말

/** 한 문장에 반품과 7일이 함께 있어야 기한을 말한 것으로 센다. 문장을 남겨 사람이 읽고 확인할 수 있게 한다. */
export function findReturnTalk(answer) {
  const lines = plainText(answer).replace(IN_TITLE, '').split(/\n|(?<=[.!?])\s/).map((line) => line.replace(/\*\*/g, '').trim()).filter((line) => RETURN.test(line));
  return { talk: lines[0] || '', said: lines.find((line) => SEVEN.test(line)) || '' };
}
