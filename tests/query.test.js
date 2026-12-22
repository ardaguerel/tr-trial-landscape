import test from 'node:test';
import assert from 'node:assert/strict';
import { runQuery, facet, crossTab, siteList, totals, hiddenGenericSites, emptyQuery, toParams, fromParams } from '../src/core/query.js';
import { diffSnapshots, updateLog, recentChanges, addDays, KEEP_DAYS } from '../src/core/changes.js';
import { buildSummary } from '../src/core/summary.js';

const study = (id, o = {}) => ({ id, t: `Study ${id}`, ty: 'I', ph: ['3'], st: 'RECRUITING', ts: 'RECRUITING', sc: 'INDUSTRY', sp: 'Example Pharma',
  iv: ['DRUG'], cn: ['Asthma'], ta: ['RESP'], sd: '2025-03', fp: '2025-01-10', n: 100, L: [{ f: 'Example University Hospital', c: 'Ankara', p: 6 }], ...o });

const A = study('NCT1');
const B = study('NCT2', { sp: 'Örnek İlaç', ph: ['1', '2'], ta: ['ONC', 'RESP'], in: ['Exampleumab'], o: 'EX-77', n: 500, sd: '2022-06', ts: 'COMPLETED', st: 'COMPLETED',
  L: [{ f: 'EXAMPLE UNIVERSITY HOSPITAL', c: 'Ankara', p: 6 }, { f: 'City Hospital', c: 'Istanbul', p: 34 }, { f: 'Research Site', c: 'Izmir', p: 35, x: 1 }] });
const C = study('NCT3', { sc: 'OTHER', sp: 'Example University', ph: ['NA'], n: null, sd: null, L: [{ f: 'Example University', c: 'Istanbul', p: 34 }] });
const ALL = [A, B, C];
const q = (o) => ({ ...emptyQuery(), scope: 'all', ...o });
const ids = (r) => r.map((x) => x.s.id);

test('scope, lists and ranges', () => {
  assert.deepEqual(ids(runQuery(ALL, emptyQuery())), ['NCT1', 'NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ scope: 'other' }))), ['NCT3']);
  assert.deepEqual(ids(runQuery(ALL, q({ phase: ['1/2'] }))), ['NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ area: ['ONC', 'RESP'] }))), ['NCT1', 'NCT2', 'NCT3']);
  assert.deepEqual(ids(runQuery(ALL, q({ y1: 2023 }))), ['NCT1'], 'no start date: left out of a year range');
  assert.deepEqual(ids(runQuery(ALL, q({ n1: 0 }))), ['NCT1', 'NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ n2: 100 }))), ['NCT1']);
});

test('site keyword and province must hold for the same site', () => {
  assert.deepEqual(ids(runQuery(ALL, q({ site: 'university', prov: ['6'] }))), ['NCT1', 'NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ site: 'university', prov: ['34'] }))), ['NCT3']);
  const [r] = runQuery([B], q({ site: 'city' }));
  assert.deepEqual(r.hits.map((l) => l.p), [34]);
});

test('text search covers intervention, protocol number, sponsor and condition, not site names', () => {
  assert.deepEqual(ids(runQuery(ALL, q({ text: 'exampleumab' }))), ['NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ text: 'ex-77' }))), ['NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ text: 'ORNEK ilac' }))), ['NCT2']);
  assert.deepEqual(ids(runQuery(ALL, q({ text: 'city hospital' }))), []);
});

test('facet ignores its own filter and keeps the others', () => {
  const f = facet(ALL, q({ phase: ['3'], scope: 'com' }), 'phase');
  assert.deepEqual([...f.entries()].sort(), [['1/2', 1], ['3', 1]]);
});

test('cross table counts studies once per value and keeps the distinct total', () => {
  const x = crossTab(runQuery(ALL, q({})), 'area', 'phase');
  assert.deepEqual(x.cols, ['1/2', '3', 'NA']);
  assert.equal(x.rows[0], 'RESP');
  assert.equal(x.rowN.get('RESP'), 3);
  assert.equal(x.get('ONC', '1/2'), 1);
  assert.equal(x.get('ONC', '3'), 0);
  assert.equal(x.total, 3);
});

test('site list joins spellings, separates provinces and leaves out generic names', () => {
  const { rows, generic } = siteList(runQuery(ALL, q({})));
  assert.equal(generic, 1);
  assert.deepEqual(rows[0], { name: 'Example University Hospital', p: 6, studies: 2, active: 1, recruiting: 1 });
  assert.equal(rows.length, 3);
  assert.equal(totals(runQuery(ALL, q({}))).generic, 1);
  assert.equal(hiddenGenericSites(ALL, q({ site: 'university' })), 1);
});

test('address round trip', () => {
  const x = q({ scope: 'other', site: '"koç", şehir -diş', text: 'a & b', phase: ['1/2', '3'], prov: ['6', '34'], sponsor: ['A, Inc.', 'B'], y1: 2020, n2: 0 });
  assert.deepEqual(fromParams(new URLSearchParams(toParams(x).toString())), x);
  assert.deepEqual(fromParams(new URLSearchParams('')), emptyQuery());
  assert.equal(fromParams(new URLSearchParams('durum=aktif')).status.length, 4);
  assert.equal(toParams(fromParams(new URLSearchParams('durum=aktif'))).get('durum'), 'aktif');
  assert.deepEqual(fromParams(new URLSearchParams('yil=x&hasta=5&kapsam=zz')), emptyQuery());
});

test('changes: status, new sites, first Turkish site, gone', () => {
  const after = [
    { ...A, ts: 'COMPLETED' },
    { ...B, L: [...B.L, { f: 'New Hospital', p: 1 }] },
    study('NCT4', { fp: '2024-05-01' }),                 // registered long ago, first Turkish site now
    study('NCT5', { fp: '2026-12-21' })                  // newly registered: not logged
  ];
  const ev = diffSnapshots(ALL, after, '2026-12-22');
  assert.deepEqual(ev.map((e) => [e.id, e.k, e.a, e.b]), [
    ['NCT1', 'status', 'RECRUITING', 'COMPLETED'], ['NCT2', 'sites', 3, 4], ['NCT4', 'tr', undefined, 1], ['NCT3', 'gone', 'RECRUITING', undefined]]);
  const log = updateLog(null, ev, '2026-12-22');
  assert.equal(log.since, '2026-12-22');
  const rec = recentChanges(after, log, '2026-12-22', 7);
  assert.equal(rec.length, 5);
  assert.ok(rec.some((e) => e.k === 'new' && e.id === 'NCT5'));
  assert.equal(rec.find((e) => e.k === 'gone').s, null);
});

test('change log: several runs a day join up, reversals vanish, old events expire', () => {
  const d = '2026-12-22';
  let log = updateLog(null, [{ d, id: 'X', k: 'status', a: 'NOT_YET_RECRUITING', b: 'RECRUITING' }], d);
  log = updateLog(log, [{ d, id: 'X', k: 'status', a: 'RECRUITING', b: 'COMPLETED' }], d);
  assert.deepEqual(log.events, [{ d, id: 'X', k: 'status', a: 'NOT_YET_RECRUITING', b: 'COMPLETED' }]);
  log = updateLog(log, [{ d, id: 'X', k: 'status', a: 'COMPLETED', b: 'NOT_YET_RECRUITING' }], d);
  assert.equal(log.events.length, 0);
  log = updateLog(updateLog(null, [{ d, id: 'Y', k: 'tr', b: 1 }], d), [], addDays(d, KEEP_DAYS + 1));
  assert.equal(log.events.length, 0);
  assert.equal(log.since, addDays(d, 1));
});

test('summary counts studies first posted in the last seven days', () => {
  const s = buildSummary([A, study('N1', { fp: '2026-12-16' }), study('N2', { fp: '2026-12-15' })], '2026-12-22');
  assert.equal(s.weekStart, '2026-12-16');
  assert.equal(s.scopes.commercial.overall.k.newWeek, 1);
  assert.equal(s.scopes.commercial.byArea.RESP.k.newWeek, 1);
});

test('CSV and Excel files', async () => {
  const { toCsv, toXlsx } = await import('../src/ui/export.js');
  assert.equal(toCsv([['A', 'B'], ['x;"y"', 5], ['=1+1', null]]), '\uFEFFA;B\r\n"x;""y""";5\r\n\'=1+1;\r\n');
  const blob = await toXlsx([{ name: 'A/B', rows: [['Ş', 'n'], ['<&>\u0001', 1]] }, { name: 'A:B', rows: [['x']] }]);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 4)], [0x50, 0x4B, 3, 4]);
  assert.ok(bytes.length > 1000);
});
