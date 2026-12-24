/** How old the published data is. */

/** Whole days between the snapshot date and now (UTC dates, like the nightly job); never negative. */
export function ageInDays(generated, now = new Date()) {
  const days = (Date.parse(now.toISOString().slice(0, 10)) - Date.parse(generated)) / 86400000;
  return Number.isFinite(days) ? Math.max(0, Math.round(days)) : 0;
}

/** The age when it is above the limit, otherwise 0. */
export function staleDays(generated, limit, now = new Date()) {
  const age = ageInDays(generated, now);
  return age > limit ? age : 0;
}
