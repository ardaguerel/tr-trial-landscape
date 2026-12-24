#!/usr/bin/env node
/**
 * Adds one line per calendar month to history/monthly.csv: the date and the main figures.
 * The nightly job commits the file, so it is a small long-term record, and the monthly commit
 * is the repository activity without which GitHub stops scheduled workflows after 60 days.
 *
 * Usage: node scripts/month-log.mjs <summary.json> <monthly.csv>
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const HEAD = 'date,studies,active,recruiting,commercial_studies,commercial_active,commercial_recruiting';

/** The file text with this month's line added, or null when the month is already there. */
export function addMonth(text, summary) {
  const lines = (text || HEAD).trim().split(/\r?\n/);
  const month = summary.generated.slice(0, 7);
  if (lines.some((l) => l.startsWith(month))) return null;
  const figures = ['all', 'commercial'].flatMap((s) => { const k = summary.scopes[s].overall.k; return [k.studies, k.active, k.recruitingTR]; });
  return `${[...lines, [summary.generated, ...figures].join(',')].join('\n')}\n`;
}

async function main([summaryFile, csvFile]) {
  const old = await readFile(csvFile, 'utf8').catch((err) => { if (err.code === 'ENOENT') return ''; throw err; });
  const text = addMonth(old, JSON.parse(await readFile(summaryFile, 'utf8')));
  if (text === null) return console.log('This month is already in the log.');
  await mkdir(dirname(csvFile), { recursive: true });
  await writeFile(csvFile, text);
  console.log('Added a line for this month.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((err) => { console.error(err.message || err); process.exit(1); });
}
