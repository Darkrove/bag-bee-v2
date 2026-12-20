export const STORE_TIME_ZONE = "Asia/Kolkata";

const STORE_OFFSET_MINUTES = 5 * 60 + 30;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export function getStoreDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return `${values.year}-${values.month}-${values.day}`;
}

export function getStoreCalendarDate(date = new Date()): Date {
  const [year, month, day] = getStoreDateString(date).split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDaysToStoreDate(dateString: string, days: number): string {
  parseStoreDate(dateString);
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day) + days * DAY_IN_MILLISECONDS);

  return date.toISOString().slice(0, 10);
}

export function getStoreDateRange(
  fromString: string,
  toString: string,
): { from: Date; toExclusive: Date } {
  const from = parseStoreDate(fromString);
  const toExclusive = new Date(
    parseStoreDate(toString).getTime() + DAY_IN_MILLISECONDS,
  );

  if (from >= toExclusive) {
    throw new RangeError("The start date must be on or before the end date.");
  }

  return { from, toExclusive };
}

export function getStoreYearDateRange(date = new Date()): {
  from: string;
  to: string;
} {
  const year = getStoreDateString(date).slice(0, 4);
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

function parseStoreDate(dateString: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) {
    throw new RangeError("Dates must use the YYYY-MM-DD format.");
  }

  const [, yearString, monthString, dayString] = match;
  const year = Number(yearString);
  const month = Number(monthString);
  const day = Number(dayString);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  if (utcDate.toISOString().slice(0, 10) !== dateString) {
    throw new RangeError("Invalid calendar date.");
  }

  return new Date(utcDate.getTime() - STORE_OFFSET_MINUTES * 60_000);
}
