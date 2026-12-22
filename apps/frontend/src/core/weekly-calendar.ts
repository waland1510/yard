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

/** "21 to 27 December", naming both months when the week has two. */
export function weekDates(week: number): string {
  const [from, to] = [dateOfCase(mondayOf(week)), dateOfCase(mondayOf(week + 1) - 1)];
  const month = (date: Date) => date.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  const start = month(from) === month(to) ? '' : ` ${month(from)}`;
  return `${from.getUTCDate()}${start} to ${to.getUTCDate()} ${month(to)}`;
}
