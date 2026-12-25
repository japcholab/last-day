// 달력 파일(ICS): 마지막 평일을 하루짜리 일정으로 만들고, 90일·30일·7일·하루 전 아침 9시에 알린다.
import { longDate, weekdayName } from './core.js';
import { addDays } from './dates.js';

const ALARMS = [90, 30, 7, 1];
const icsDate = (key) => key.replaceAll('-', '');
/** 하루짜리 일정은 그날 0시에 시작한다. n일 전 아침 9시는 시작하기 (n-1)일 15시간 전이다. */
const trigger = (n) => `-P${n > 1 ? `${n - 1}D` : ''}T15H`;
/** 내일이나 오늘 끝나는 일은 알릴 아침이 남아 있지 않다. */
export const alarmsOf = (r) => ALARMS.filter((n) => n < r.leftWork);

export function calendarOf(item, base, r, today) {
  const alarms = alarmsOf(r).map((n) => `BEGIN:VALARM\r\nTRIGGER:${trigger(n)}\r\nACTION:DISPLAY\r\nDESCRIPTION:${n > 1 ? `${item.name} 마지막 평일까지 ${n}일` : `내일이 ${item.name}의 마지막 평일이에요`}\r\nEND:VALARM`);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//last-day//KO', 'BEGIN:VEVENT', `UID:${item.id}-${base}@last-day`, `DTSTAMP:${icsDate(today)}T000000Z`,
    `DTSTART;VALUE=DATE:${icsDate(r.work)}`, `DTEND;VALUE=DATE:${icsDate(addDays(r.work, 1))}`, `SUMMARY:${item.name} 마지막 평일`,
    `DESCRIPTION:법으로 정해진 마지막 날은 ${longDate(r.last)} ${weekdayName(r.last)}. ${item.law}`, ...alarms, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
