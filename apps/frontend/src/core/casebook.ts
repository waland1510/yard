import { dailyCase, dateOfCase, PRACTICE_FROM, RAIDS } from './daily-case';
import { getNode } from './map-data';

export interface DailyRecord {
  /** The last ranked case raided, and the raids made on it so far. */
  caseNumber: number;
  raids: number[];
  played: number;
  caught: number;
  streak: number;
  bestStreak: number;
  lastCaught: number;
  /** Cases caught on the first raid, the second, and so on. */
  spread: number[];
}

export interface FiledCase {
  caught: boolean;
  /** Null when only the result is known, as for a streak that began before cases were filed. */
  raids: readonly number[] | null;
  /** Closed after its own day, so no part of a streak. */
  late: boolean;
}

export interface Casebook {
  files: Readonly<Record<number, FiledCase>>;
  /** Up to this case, a day with no file may still have been played. */
  unfiledTo: number;
}

/** Launch day allowed this many. */
const MOST_RAIDS = 5;

/** Something we saved once, with nothing about it to be trusted. */
type Saved<T> = { [K in keyof T]?: unknown };
const fields = <T>(value: unknown): Saved<T> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Saved<T>) : {};
const count = (value: unknown) => (typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0);
const isStop = (value: unknown): value is number => typeof value === 'number' && value > 0 && !!getNode(value);
const isDay = (number: number) => Number.isInteger(number) && number >= 1 && number < PRACTICE_FROM;

export function readRecord(saved: unknown): DailyRecord {
  const from = fields<DailyRecord>(saved);
  const spread = Array.isArray(from.spread) ? from.spread : [];
  return {
    caseNumber: count(from.caseNumber),
    raids: Array.isArray(from.raids) ? from.raids.filter(isStop) : [],
    played: count(from.played),
    caught: count(from.caught),
    streak: count(from.streak),
    bestStreak: count(from.bestStreak),
    lastCaught: count(from.lastCaught),
    spread: Array.from({ length: RAIDS }, (_, i) => count(spread[i])),
  };
}

function readFile(saved: unknown): FiledCase | null {
  const { caught, raids, late } = fields<FiledCase>(saved);
  if (typeof caught !== 'boolean') return null;
  const whole =
    Array.isArray(raids) && raids.every(isStop) && raids.length >= (caught ? 1 : RAIDS) && raids.length <= MOST_RAIDS;
  return { caught, raids: whole ? raids : null, late: late === true };
}

/** What the running totals prove about single days: the case in hand, and every day of the last streak. */
function provenBy(record: DailyRecord, savedRecord: unknown): Record<number, FiledCase> {
  const { caseNumber, raids, streak, lastCaught } = record;
  const files: Record<number, FiledCase> = {};
  if (!isDay(caseNumber)) return files;
  if (isDay(lastCaught) && lastCaught <= caseNumber) {
    for (let day = Math.max(1, lastCaught - Math.max(1, streak) + 1); day <= lastCaught; day++) {
      files[day] = { caught: true, raids: null, late: false };
    }
  }
  const { spread } = fields<DailyRecord>(savedRecord);
  const allowed = Array.isArray(spread) && spread.length > RAIDS ? MOST_RAIDS : RAIDS;
  const caught = raids.includes(dailyCase(caseNumber).hideout);
  if (caught || raids.length >= allowed) files[caseNumber] = { caught, raids, late: false };
  return files;
}

export function readCasebook(saved: unknown, savedRecord: unknown): Casebook {
  const record = readRecord(savedRecord);
  const book = fields<Casebook>(saved);
  const entries = Object.entries(fields<Record<string, unknown>>(book.files));
  const lastDay = isDay(record.caseNumber) ? record.caseNumber - 1 : 0;
  let unfiledTo = typeof book.unfiledTo === 'number' && book.files ? count(book.unfiledTo) : lastDay;
  const files = provenBy(record, savedRecord);
  for (const [key, value] of entries) {
    const number = Number(key);
    if (!isDay(number)) continue;
    const file = readFile(value);
    if (file && (file.raids || !files[number])) files[number] = file;
    else if (!files[number]) unfiledTo = Math.max(unfiledTo, number);
  }
  return { files, unfiledTo };
}

export interface CasebookTotals {
  played: number;
  solved: number;
  streak: number;
  bestStreak: number;
  spread: readonly number[];
  /** How many of the played cases were closed after their day. */
  late: number;
}

export function totalsOf({
  played,
  caught,
  streak,
  bestStreak,
  spread,
  files,
}: DailyRecord & Casebook): CasebookTotals {
  const all = Object.values(files);
  const late = all.filter((file) => file.late);
  const onTheDay = all.filter((file) => !file.late);
  const solved = (cases: readonly FiledCase[]) => cases.filter((file) => file.caught).length;
  const solvedOn = (cases: readonly FiledCase[], raid: number) =>
    cases.filter((file) => file.caught && file.raids?.length === raid).length;
  return {
    // The files can know more than the running totals only when those were damaged.
    played: Math.max(played, onTheDay.length) + late.length,
    solved: Math.max(caught, solved(onTheDay)) + solved(late),
    streak,
    bestStreak,
    spread: spread.map((times, i) => Math.max(times, solvedOn(onTheDay, i + 1)) + solvedOn(late, i + 1)),
    late: late.length,
  };
}

/** Results counted in the totals whose days were never written down. */
export function unfiledCount({ played, files }: DailyRecord & Casebook): number {
  return Math.max(0, played - Object.values(files).filter((file) => !file.late).length);
}

export type Stamp = 'caught' | 'escaped' | 'unsolved' | 'unfiled' | 'open';

export interface CasePage {
  number: number;
  stamp: Stamp;
  /** Raids it took to catch him, when that is on file. */
  raids: number | null;
  /** On the same streak as the day before, and the day after. */
  tiedToOlder: boolean;
  tiedToNewer: boolean;
}

export interface CaseMonth {
  month: string;
  pages: CasePage[];
}

/** Every case up to today, newest first. */
export function casebookMonths(today: number, book: DailyRecord & Casebook): CaseMonth[] {
  const { files, unfiledTo } = book;
  const missing = unfiledCount(book) > 0;
  const onStreak = (number: number) => files[number]?.caught === true && !files[number].late;
  const blank = (number: number): Stamp => {
    if (number === today) return 'open';
    return missing && number <= unfiledTo ? 'unfiled' : 'unsolved';
  };
  const months: CaseMonth[] = [];
  for (let number = today; number >= 1; number--) {
    const file = files[number];
    const month = dateOfCase(number).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    if (months.at(-1)?.month !== month) months.push({ month, pages: [] });
    months.at(-1)?.pages.push({
      number,
      stamp: file ? (file.caught ? 'caught' : 'escaped') : blank(number),
      raids: file?.caught ? (file.raids?.length ?? null) : null,
      tiedToOlder: onStreak(number) && onStreak(number - 1),
      tiedToNewer: onStreak(number) && onStreak(number + 1),
    });
  }
  return months;
}
