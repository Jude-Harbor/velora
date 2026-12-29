export type SeasonalIcon = 'christmas';

/** Christmas season: 1 December through 31 December (local time). It ends the moment it's 1 January. */
export const CHRISTMAS_START = { month: 11, day: 1 }; // JS months are 0-based

/** Returns the seasonal icon for a date, or null for the regular icon. */
export function seasonalIconFor(date: Date = new Date()): SeasonalIcon | null {
  const afterStart = date.getMonth() > CHRISTMAS_START.month || (date.getMonth() === CHRISTMAS_START.month && date.getDate() >= CHRISTMAS_START.day);
  return afterStart ? 'christmas' : null;
}
