import { wording } from '../i18n/wording';
import { caseNumberOn, dateOfCase } from './daily-case';

const DAYS = 7;

const mondayOf = (week: number) => (week - 1) * DAYS + 1;

/** The daily's first case came out on a Monday, so weeks turn over at the same local midnight as its cases. */
export function weekOn(date: Date): number {
  return Math.max(1, Math.floor((caseNumberOn(date) - 1) / DAYS) + 1);
}

/** Today included, so it's 7 on a Monday and 1 on a Sunday. */
export function daysLeft(date: Date): number {
  return mondayOf(weekOn(date) + 1) - caseNumberOn(date);
}

export const weekDates = (week: number): string =>
  wording().orders.dates(dateOfCase(mondayOf(week)), dateOfCase(mondayOf(week + 1) - 1));
