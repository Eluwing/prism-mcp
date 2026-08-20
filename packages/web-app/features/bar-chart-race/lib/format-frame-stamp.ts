/**
 * Frame timestamps are free-form strings, so only the calendar-date shape gets
 * shortened for the header display (`2026-07-21` -> `07·21`). Anything else is
 * shown as sent.
 */
const CALENDAR_DATE = /^\d{4}-(\d{2})-(\d{2})$/;
const DATE_SEPARATOR = "·";

export const formatFrameStamp = (timestamp: string): string => {
  const match = CALENDAR_DATE.exec(timestamp);

  return match ? `${match[1]}${DATE_SEPARATOR}${match[2]}` : timestamp;
};
