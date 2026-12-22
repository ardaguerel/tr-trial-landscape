/**
 * Filtering, counting and cross-tabulation for the analysis page. No DOM, so it is tested in Node.
 *
 * Site-level filters (site-name keywords, province) apply to one and the same site:
 * "university" + Ankara finds studies with a university site in Ankara, not studies with a
 * university site somewhere and any other site in Ankara.
 */
import { fold, parseKeywords, matchKeywords, isEmptyKeywords } from './text.js';
import { ACTIVE } from './transform.js';
import { phaseLabel } from './summary.js';

export const LIST_KEYS = ['area', 'phase', 'status', 'type', 'iv', 'prov', 'sponsor'];

export function emptyQuery() {
  return { scope: 'com', site: '', text: '', area: [], phase: [], status: [], type: [], iv: [], prov: [], sponsor: [],
    y1: null, y2: null, n1: null, n2: null };
}

const siteText = new WeakMap(), studyText = new WeakMap();
export function foldedSite(l) {
  let t = siteText.get(l);
  if (t === undefined) siteText.set(l, t = fold(l.f));
  return t;
}
function foldedStudy(s) {
  let t = studyText.get(s);
  if (t === undefined) studyText.set(s, t = fold([s.id, s.o, s.a, s.t, s.sp, ...s.cn, ...(s.in || [])].join(' | ')));
  return t;
}

/** Values a study has for a list filter or a cross-table dimension. */
export const VALUES = {
  area: (s) => s.ta,
  phase: (s) => [phaseLabel(s)],
  status: (s) => [s.ts],
  type: (s) => [s.ty],
  iv: (s) => s.iv,
  sponsor: (s) => [s.sp],
  prov: (s, hits) => [...new Set(hits.map((l) => l.p))],
  year: (s) => [s.sd ? s.sd.slice(0, 4) : '']
};

/**
 * @returns {{s: object, hits: object[]}[]} matching studies with the Turkish sites that match
 */
export function runQuery(studies, q) {
  const siteKw = parseKeywords(q.site), textKw = parseKeywords(q.text);
  const useSite = !isEmptyKeywords(siteKw), useText = !isEmptyKeywords(textKw);
  const sets = {};
  for (const k of LIST_KEYS) if (q[k].length) sets[k] = new Set(q[k].map(String));
  const studyKeys = Object.keys(sets).filter((k) => k !== 'prov');
  const out = [];
  for (const s of studies) {
    if (q.scope === 'com' && s.sc !== 'INDUSTRY') continue;
    if (q.scope === 'other' && s.sc === 'INDUSTRY') continue;
    if (q.y1 || q.y2) {
      const y = s.sd ? +s.sd.slice(0, 4) : null;
      if (!y || (q.y1 && y < q.y1) || (q.y2 && y > q.y2)) continue;
    }
    if (q.n1 != null || q.n2 != null) {
      if (s.n == null || (q.n1 != null && s.n < q.n1) || (q.n2 != null && s.n > q.n2)) continue;
    }
    if (studyKeys.some((k) => !VALUES[k](s).some((v) => sets[k].has(String(v))))) continue;
    if (useText && !matchKeywords(foldedStudy(s), textKw)) continue;
    let hits = s.L;
    if (sets.prov) hits = hits.filter((l) => sets.prov.has(String(l.p)));
    if (useSite) hits = hits.filter((l) => matchKeywords(foldedSite(l), siteKw));
    if (!hits.length) continue;
    out.push({ s, hits });
  }
  return out;
}

/** Number of studies per value of one list filter, with all other filters applied. */
export function facet(studies, q, key) {
  const counts = new Map();
  for (const r of runQuery(studies, { ...q, [key]: [] })) {
    for (const v of VALUES[key](r.s, r.hits)) counts.set(v, (counts.get(v) || 0) + 1);
  }
  return counts;
}

export function totals(results) {
  const provinces = new Set(), sponsors = new Set();
  let sites = 0, generic = 0, recruiting = 0;
  for (const { s, hits } of results) {
    sponsors.add(s.sp);
    if (s.ts === 'RECRUITING') recruiting++;
    for (const l of hits) { sites++; if (l.x) generic++; if (l.p > 0 && l.p < 99) provinces.add(l.p); }
  }
  return { studies: results.length, recruiting, sites, generic, sponsors: sponsors.size, provinces: provinces.size };
}

/** Sites with the generic name problem that the site-name keyword cannot see. */
export function hiddenGenericSites(studies, q) {
  return totals(runQuery(studies, { ...q, site: '' })).generic;
}

const PHASE_ORDER = ['1', '1/2', '2', '2/3', '3', '4', 'NA'];
const STATUS_ORDER = ['RECRUITING', 'NOT_YET_RECRUITING', 'ENROLLING_BY_INVITATION', 'ACTIVE_NOT_RECRUITING', 'SUSPENDED',
  'COMPLETED', 'TERMINATED', 'WITHDRAWN', 'UNKNOWN'];

/** Natural order for phases, statuses and years; most frequent first for everything else. */
export function orderValues(dim, counts) {
  const keys = [...counts.keys()];
  const rank = (list) => (a, b) => (list.indexOf(a) + 1 || 99) - (list.indexOf(b) + 1 || 99) || counts.get(b) - counts.get(a);
  if (dim === 'phase') return keys.sort(rank(PHASE_ORDER));
  if (dim === 'status') return keys.sort(rank(STATUS_ORDER));
  if (dim === 'year') return keys.sort((a, b) => (a === '') - (b === '') || b - a);
  return keys.sort((a, b) => counts.get(b) - counts.get(a) || String(a).localeCompare(String(b)));
}

/**
 * Studies per pair of values. A study with several values (areas, provinces) counts once in
 * each, so rows can add up to more than the total; `total` is the number of distinct studies.
 */
export function crossTab(results, rowDim, colDim) {
  const rowN = new Map(), colN = new Map(), cells = new Map();
  for (const { s, hits } of results) {
    const rs = VALUES[rowDim](s, hits), cs = VALUES[colDim](s, hits);
    for (const r of rs) rowN.set(r, (rowN.get(r) || 0) + 1);
    for (const c of cs) colN.set(c, (colN.get(c) || 0) + 1);
    for (const r of rs) {
      let row = cells.get(r);
      if (!row) cells.set(r, row = new Map());
      for (const c of cs) row.set(c, (row.get(c) || 0) + 1);
    }
  }
  return { rows: orderValues(rowDim, rowN), cols: orderValues(colDim, colN), rowN, colN, total: results.length,
    get: (r, c) => cells.get(r)?.get(c) || 0 };
}

/** Matching sites grouped by name and province. Generic names are counted but not listed. */
export function siteList(results) {
  const map = new Map();
  let generic = 0;
  for (const { s, hits } of results) {
    for (const l of hits) {
      if (l.x) { generic++; continue; }
      const key = `${foldedSite(l)}|${l.p}`;
      let e = map.get(key);
      if (!e) map.set(key, e = { name: l.f, p: l.p, ids: new Set(), active: new Set(), recruiting: new Set() });
      e.ids.add(s.id);
      // A site counts as active or recruiting only while the study itself is active in Türkiye.
      if (ACTIVE.has(s.ts)) {
        const st = l.s || s.ts;
        if (ACTIVE.has(st)) e.active.add(s.id);
        if (st === 'RECRUITING') e.recruiting.add(s.id);
      }
    }
  }
  const rows = [...map.values()].map((e) => ({ name: e.name, p: e.p, studies: e.ids.size, active: e.active.size, recruiting: e.recruiting.size }));
  rows.sort((a, b) => b.studies - a.studies || b.active - a.active || a.name.localeCompare(b.name));
  return { rows, generic };
}

// ---------- shareable address ----------
const SCOPES = { com: 'ticari', other: 'diger', all: 'tumu' };
const LIST_PARAMS = { area: 'alan', phase: 'faz', status: 'durum', type: 'tur', iv: 'mudahale', prov: 'il' };

/** True when exactly the active statuses are selected; the page and the address then say "active". */
export function isAllActive(list) { return list.length === ACTIVE.size && list.every((s) => ACTIVE.has(s)); }

export function toParams(q) {
  const p = new URLSearchParams();
  if (q.scope !== 'com') p.set('kapsam', SCOPES[q.scope]);
  if (q.site.trim()) p.set('kelime', q.site.trim());
  if (q.text.trim()) p.set('ara', q.text.trim());
  for (const [k, name] of Object.entries(LIST_PARAMS)) if (q[k].length) p.set(name, k === 'status' && isAllActive(q.status) ? 'aktif' : q[k].join(','));
  for (const v of q.sponsor) p.append('destekleyici', v);
  if (q.y1 || q.y2) p.set('yil', `${q.y1 || ''}-${q.y2 || ''}`);
  if (q.n1 != null || q.n2 != null) p.set('hasta', `${q.n1 ?? ''}-${q.n2 ?? ''}`);
  return p;
}

/** Reads the address. `durum=aktif` stands for all active statuses. */
export function fromParams(p) {
  const q = emptyQuery();
  q.scope = Object.keys(SCOPES).find((k) => SCOPES[k] === p.get('kapsam')) || 'com';
  q.site = p.get('kelime') || '';
  q.text = p.get('ara') || '';
  for (const [k, name] of Object.entries(LIST_PARAMS)) q[k] = (p.get(name) || '').split(',').filter(Boolean);
  q.status = [...new Set(q.status.flatMap((s) => (s === 'aktif' ? [...ACTIVE] : [s])))];
  q.sponsor = p.getAll('destekleyici');
  const range = (v) => (/^(\d*)-(\d*)$/.exec(v || '') || []).slice(1).map((x) => (x ? +x : null));
  [q.y1 = null, q.y2 = null] = range(p.get('yil'));
  [q.n1 = null, q.n2 = null] = range(p.get('hasta'));
  return q;
}
