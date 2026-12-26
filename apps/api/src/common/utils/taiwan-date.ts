const TAIWAN_OFFSET_MS = 8 * 60 * 60 * 1000;

/**
 * Today's calendar date in Taiwan, as the UTC midnight Prisma uses for
 * `@db.Date` columns. The server runs in UTC, so its own "today" is still
 * yesterday until 08:00 Taiwan time.
 */
export function taiwanToday(): Date {
  const today = new Date(Date.now() + TAIWAN_OFFSET_MS);
  today.setUTCHours(0, 0, 0, 0);
  return today;
}
