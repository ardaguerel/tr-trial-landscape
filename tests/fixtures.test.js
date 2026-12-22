// Regression tests on synthetic records that follow the structure and quirks of ClinicalTrials.gov data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transformStudy, newStats, isKKTC, KKTC } from '../src/core/transform.js';

const raw = JSON.parse(readFileSync(new URL('./fixtures/studies.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(raw.map((r) => [r.protocolSection.identificationModule.nctId, transformStudy(r, newStats())]));

test('industry phase 1/2 study: Turkish sites only, named hospitals with site numbers', () => {
  const s = byId.NCT00000101;
  assert.equal(s.L.length, 2);
  assert.deepEqual(s.L.map((l) => l.p), [6, 34]);
  assert.ok(s.L.every((l) => !l.x), 'hospital names with "(Site 0132)" are not generic');
  assert.deepEqual(s.ph, ['1', '2']);
  assert.equal(s.ts, 'RECRUITING');
  assert.ok(s.ta.includes('ONC') && s.ta.includes('URO') && s.ta.includes('OBGYN'));
});

test('a Turkish "Güzelyurt" neighbourhood is not Northern Cyprus', () => {
  const s = byId.NCT00000102;
  assert.equal(s.L[0].p, 57); // Sinop
  assert.deepEqual(s.ta, ['NA']);
  assert.equal(isKKTC('Lefkosa', 'Near East University Hospital', ''), true);
  assert.equal(isKKTC('Güzelyurt', '', ''), true);
  assert.equal(isKKTC('Sinop', 'Güzelyurt Neighborhood, Sinop', '57900'), false);
  assert.equal(isKKTC('Mersin 10', '', ''), true);
  assert.equal(KKTC, 99);
});

test('district as city resolves to its province', () => {
  assert.equal(byId.NCT00000103.L[0].p, 6); // Çankaya → Ankara
  assert.deepEqual(byId.NCT00000103.ta, ['OTHER']);
});

test('completed industry study with generic "Research Site" names', () => {
  const s = byId.NCT00000104;
  assert.equal(s.L.length, 3);
  assert.ok(s.L.every((l) => l.x === 1));
  assert.deepEqual(s.L.map((l) => l.p), [6, 34, 35]);
  assert.equal(s.ts, 'COMPLETED');
  assert.equal(s.r, 1);
  assert.equal(s.sd, '2010-09');
});
