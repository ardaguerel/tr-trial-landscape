/**
 * What changed between two nightly snapshots. The job keeps a rolling log
 * (data/changes.json); the analysis page shows it together with newly registered studies.
 *
 * Event: { d: date noticed, id: NCT number, k: kind, a: before, b: after }
 *   tr      an already registered study gained its first Turkish site
 *   status  the status in Türkiye changed (a → b)
 *   sites   the number of Turkish sites grew (a → b)
 *   gone    the study no longer lists a Turkish site
 * Newly registered studies are not logged: their first-posted date already says so.
 */

/** Raise this when the status or site rules change, so rule changes are not logged as news. */
export const RULES = 1;
export const KEEP_DAYS = 60;

export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffSnapshots(before, after, today) {
  const old = new Map(before.map((s) => [s.id, s]));
  const recent = addDays(today, -7);
  const events = [];
  for (const s of after) {
    const o = old.get(s.id);
    old.delete(s.id);
    if (!o) {
      if (s.fp && s.fp < recent) events.push({ d: today, id: s.id, k: 'tr', b: s.L.length });
      continue;
    }
    if (o.ts !== s.ts) events.push({ d: today, id: s.id, k: 'status', a: o.ts, b: s.ts });
    if (s.L.length > o.L.length) events.push({ d: today, id: s.id, k: 'sites', a: o.L.length, b: s.L.length });
  }
  for (const o of old.values()) events.push({ d: today, id: o.id, k: 'gone', a: o.ts, t: o.t, sc: o.sc, sp: o.sp });
  return events;
}

/**
 * Adds events to the log, drops old ones and joins several runs of one day into one event.
 * @param {{since:string, events:object[]}|null} log null starts a new log
 */
export function updateLog(log, events, today) {
  const cutoff = addDays(today, -KEEP_DAYS);
  const byKey = new Map();
  for (const e of [...(log?.events || []), ...events]) {
    if (e.d < cutoff) continue;
    const key = `${e.d} ${e.id} ${e.k}`;
    const first = byKey.get(key);
    byKey.set(key, first ? { ...e, a: first.a } : e);
  }
  const kept = [...byKey.values()].filter((e) => e.a === undefined || e.a !== e.b);
  const since = log?.since || today;
  return { since: since < cutoff ? cutoff : since, through: today, events: kept };
}

/** Newly registered studies and logged events of the last `days` days, newest first. */
export function recentChanges(studies, log, today, days) {
  const from = addDays(today, 1 - days);
  const byId = new Map(studies.map((s) => [s.id, s]));
  const out = [];
  for (const s of studies) if (s.fp && s.fp >= from) out.push({ d: s.fp, id: s.id, k: 'new', s });
  for (const e of log?.events || []) if (e.d >= from) out.push({ ...e, s: byId.get(e.id) || null });
  return out.sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : x.id < y.id ? 1 : -1));
}
