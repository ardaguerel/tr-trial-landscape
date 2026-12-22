/**
 * Pre-computed aggregates for the showcase page, so it loads a small file instead of
 * every study. Two scopes: commercial (industry-sponsored) and all studies; each with an
 * overall view and one view per therapeutic area.
 */
import { ACTIVE, KKTC } from './transform.js';
import { AREAS } from './areas.js';
import { addDays } from './changes.js';

function inc(obj, key, by = 1) { obj[key] = (obj[key] || 0) + by; }

function top(obj, n) {
  return Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n);
}

/** Phase label used for grouping: "1", "1/2", "2", "2/3", "3", "4", "NA" (observational or not given). */
export function phaseLabel(s) {
  if (s.ty !== 'I' || !s.ph.length || (s.ph.length === 1 && s.ph[0] === 'NA')) return 'NA';
  return s.ph.filter((p) => p !== 'NA').map((p) => (p === '0' ? '1' : p)).filter((v, i, a) => a.indexOf(v) === i).join('/');
}

function aggregate(studies, firstYear, lastYear, weekStart) {
  // Active in Türkiye: judged by the Turkish sites' status, not the global one.
  const active = studies.filter((s) => ACTIVE.has(s.ts));
  const k = {
    studies: studies.length,
    active: active.length,
    newWeek: studies.filter((s) => s.fp && s.fp >= weekStart).length, // first posted in the last 7 days
    recruitingTR: active.filter((s) => s.ts === 'RECRUITING').length,
    sponsors: new Set(active.map((s) => s.sp)).size,
    provinces: new Set(active.flatMap((s) => s.L.map((l) => l.p)).filter((p) => p && p !== KKTC)).size,
    sites: active.reduce((n, s) => n + s.L.length, 0),
    genericSites: active.reduce((n, s) => n + s.L.filter((l) => l.x).length, 0)
  };
  const phase = {}, status = {}, sponsor = {}, area = {}, provStudies = {}, provSites = {}, year = {}, cls = {};
  for (const s of active) {
    inc(phase, phaseLabel(s));
    inc(status, s.ts);
    inc(sponsor, s.sp);
    inc(cls, s.sc);
    for (const a of s.ta) inc(area, a);
    const provs = new Set();
    for (const l of s.L) { if (l.p) { inc(provSites, l.p); provs.add(l.p); } }
    for (const p of provs) inc(provStudies, p);
  }
  // Start-year trend covers all studies (not only active) so it shows the pipeline over time.
  for (const s of studies) {
    const y = s.sd ? +s.sd.slice(0, 4) : null;
    if (y && y >= firstYear && y <= lastYear) inc(year, y);
  }
  return { k, phase, status, sponsor: top(sponsor, 20), sponsorClass: cls, area, provStudies, provSites, year };
}

/**
 * @param {object[]} studies compact studies from transform.js
 * @param {string} today ISO date of the snapshot
 */
export function buildSummary(studies, today) {
  const lastYear = +today.slice(0, 4);
  const firstYear = lastYear - 15;
  const scopes = { commercial: studies.filter((s) => s.sc === 'INDUSTRY'), all: studies };
  const weekStart = addDays(today, -6);
  const out = { generated: today, weekStart, firstYear, lastYear, provisionalFrom: lastYear - 1, scopes: {} };
  for (const [name, list] of Object.entries(scopes)) {
    const byArea = {};
    for (const a of AREAS) {
      const sub = list.filter((s) => s.ta.includes(a.code));
      if (sub.length) byArea[a.code] = aggregate(sub, firstYear, lastYear, weekStart);
    }
    out.scopes[name] = { overall: aggregate(list, firstYear, lastYear, weekStart), byArea };
  }
  return out;
}
