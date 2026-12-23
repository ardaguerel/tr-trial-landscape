#!/usr/bin/env node
/**
 * Nightly data job. Downloads every ClinicalTrials.gov study with a site in Turkey,
 * converts it with src/core/transform.js and writes:
 *   data/studies.json   all studies, Turkish sites only, no contact details (analysis page)
 *   data/industry.json  the industry-sponsored ones only: a small file the analysis page opens first
 *   data/changes.json   rolling log of what changed since the previous snapshots
 *   data/summary.json   pre-computed aggregates (showcase page)
 *   data/meta.json      snapshot date, counts, data-quality figures
 *
 * Usage: node scripts/fetch.mjs [--out data] [--limit N] [--previous URL]
 *   --previous  address of the live site; its data is compared with the new snapshot
 * Needs Node 20+ (built-in fetch). No dependencies.
 */
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { API_FIELDS, API_QUERY, transformStudy, newStats } from '../src/core/transform.js';
import { buildSummary } from '../src/core/summary.js';
import { diffSnapshots, updateLog, RULES } from '../src/core/changes.js';

const BASE = 'https://clinicaltrials.gov/api/v2/studies';
const PAGE_SIZE = 1000;
const PAUSE_MS = 500;          // between pages: the API asks for human-like request rates
const MAX_RETRIES = 6;

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const OUT = opt('--out', 'data');
const LIMIT = Number(opt('--limit', 0)) || Infinity;
const PREVIOUS = opt('--previous', '');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, optional = false) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': 'tr-trial-landscape (github.com/ardaguerel/tr-trial-landscape)' } });
      if (res.ok) return await res.json(); // a cut-off download fails here and is retried
    } catch (err) {
      if (attempt >= MAX_RETRIES) throw err;
      await sleep(1000 * 2 ** attempt + Math.random() * 500);
      continue;
    }
    if (optional && res.status === 404) return null;
    if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 1000 * 2 ** attempt + Math.random() * 500;
      console.warn(`HTTP ${res.status}, retrying in ${Math.round(wait)} ms`);
      await sleep(wait);
      continue;
    }
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
}

/**
 * A file of the last published snapshot: from the live site if --previous is given, else from
 * the output folder. Null when it does not exist yet. Any other failure stops the job, so a
 * network problem cannot silently erase the change log; the published site stays as it is.
 */
async function previous(name) {
  if (PREVIOUS) {
    const url = new URL(`data/${name}`, PREVIOUS.endsWith('/') ? PREVIOUS : `${PREVIOUS}/`);
    url.searchParams.set('t', Date.now()); // skip the CDN cache
    return getJson(url, true);
  }
  try {
    return JSON.parse(await readFile(join(OUT, name), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function main() {
  const stats = newStats();
  const studies = [];
  let token = null, pages = 0, raw = 0;
  do {
    const params = new URLSearchParams({ 'query.term': API_QUERY, pageSize: String(PAGE_SIZE), fields: API_FIELDS.join(','), countTotal: 'true' });
    if (token) params.set('pageToken', token);
    const page = await getJson(`${BASE}?${params}`);
    pages++;
    for (const s of page.studies || []) {
      raw++;
      const t = transformStudy(s, stats);
      if (t) studies.push(t);
      if (raw >= LIMIT) break;
    }
    console.log(`page ${pages}: ${raw}/${page.totalCount ?? '?'} studies`);
    token = raw >= LIMIT ? null : page.nextPageToken;
    if (token) await sleep(PAUSE_MS);
  } while (token);

  stats.studies = studies.length;
  studies.sort((a, b) => a.id.localeCompare(b.id));
  const today = new Date().toISOString().slice(0, 10);

  // Sanity check: refuse to publish a much smaller snapshot than the last one (API hiccup).
  const prev = await previous('studies.json');
  if (LIMIT === Infinity && prev && studies.length < prev.studies.length * 0.9) {
    throw new Error(`Only ${studies.length} studies vs ${prev.studies.length} last time; keeping the old snapshot.`);
  }

  // A partial run, or a snapshot made with other rules, is not comparable: log nothing.
  const comparable = prev && LIMIT === Infinity && (prev.rules ?? 1) === RULES;
  const events = comparable ? diffSnapshots(prev.studies, studies, today) : [];
  const log = updateLog(await previous('changes.json'), events, today);

  const unresolved = Object.entries(stats.unresolved).sort((a, b) => b[1] - a[1]);
  const meta = {
    generated: today,
    source: 'ClinicalTrials.gov API v2',
    query: API_QUERY,
    studies: studies.length,
    industry: studies.filter((s) => s.sc === 'INDUSTRY').length,
    sites: stats.sites,
    genericSites: studies.reduce((n, s) => n + s.L.filter((l) => l.x).length, 0),
    provinceResolvedVia: stats.via,
    provinceConflicts: stats.conflicts,
    personalRemoved: stats.removed,
    unresolvedSites: unresolved.reduce((n, [, c]) => n + c, 0),
    unresolvedCities: unresolved.slice(0, 50),
    changesSince: log.since,
    changesToday: events.length
  };

  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, 'studies.json'), JSON.stringify({ generated: today, rules: RULES, studies }));
  await writeFile(join(OUT, 'industry.json'), JSON.stringify({ generated: today, studies: studies.filter((s) => s.sc === 'INDUSTRY') }));
  await writeFile(join(OUT, 'changes.json'), JSON.stringify(log));
  await writeFile(join(OUT, 'summary.json'), JSON.stringify(buildSummary(studies, today)));
  await writeFile(join(OUT, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  console.log(`Wrote ${studies.length} studies (${meta.industry} industry), ${stats.sites} Turkish sites; ` +
    `${meta.unresolvedSites} sites without a province; ${events.length} changes.`);
}

main().catch((err) => { console.error(err.message || err); process.exit(1); });
