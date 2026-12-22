#!/usr/bin/env node
/**
 * Nightly data job. Downloads every ClinicalTrials.gov study with a site in Turkey,
 * converts it with src/core/transform.js and writes:
 *   data/studies.json   all studies, Turkish sites only, no contact details (analysis page)
 *   data/summary.json   pre-computed aggregates (showcase page)
 *   data/meta.json      snapshot date, counts, data-quality figures
 *
 * Usage: node scripts/fetch.mjs [--out data] [--limit N] [--previous URL]
 *   --previous  address of the live site; its data/meta.json is used for the size check
 * Needs Node 20+ (built-in fetch). No dependencies.
 */
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { API_FIELDS, API_QUERY, transformStudy, newStats } from '../src/core/transform.js';
import { buildSummary } from '../src/core/summary.js';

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

async function getJson(url) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': 'tr-trial-landscape (github.com/ardaguerel/tr-trial-landscape)' } });
    } catch (err) {
      if (attempt >= MAX_RETRIES) throw err;
      await sleep(1000 * 2 ** attempt + Math.random() * 500);
      continue;
    }
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 1000 * 2 ** attempt + Math.random() * 500;
      console.warn(`HTTP ${res.status}, retrying in ${Math.round(wait)} ms`);
      await sleep(wait);
      continue;
    }
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
}

/** Last published meta.json: from the live site if --previous is given, else from the output folder. */
async function previousMeta() {
  try {
    if (PREVIOUS) {
      const res = await fetch(new URL('data/meta.json', PREVIOUS.endsWith('/') ? PREVIOUS : PREVIOUS + '/'));
      return res.ok ? res.json() : null;
    }
    return JSON.parse(await readFile(join(OUT, 'meta.json'), 'utf8'));
  } catch {
    return null; // first run, or the site is not up yet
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
  const prev = await previousMeta();
  if (LIMIT === Infinity && prev?.studies && studies.length < prev.studies * 0.9) {
    throw new Error(`Only ${studies.length} studies vs ${prev.studies} last time; keeping the old snapshot.`);
  }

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
    unresolvedSites: unresolved.reduce((n, [, c]) => n + c, 0),
    unresolvedCities: unresolved.slice(0, 50)
  };

  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, 'studies.json'), JSON.stringify({ generated: today, studies }));
  await writeFile(join(OUT, 'summary.json'), JSON.stringify(buildSummary(studies, today)));
  await writeFile(join(OUT, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  console.log(`Wrote ${studies.length} studies (${meta.industry} industry), ${stats.sites} Turkish sites; ` +
    `${meta.unresolvedSites} sites without a province.`);
}

main().catch((err) => { console.error(err.message || err); process.exit(1); });
