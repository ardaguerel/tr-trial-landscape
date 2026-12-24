// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, parseKeywords, matchKeywords } from '../src/core/text.js';
import { resolveProvince } from '../src/core/provinces.js';
import { areasFromMesh } from '../src/core/areas.js';
import { transformStudy, turkeyStatus, isGenericSite, hasPersonalNumber, newStats, KKTC } from '../src/core/transform.js';
import { buildSummary, phaseLabel } from '../src/core/summary.js';
import { ageInDays, staleDays } from '../src/core/age.js';
import { addMonth } from '../scripts/month-log.mjs';

test('fold: Turkish letters, case and encoding damage', () => {
  assert.equal(fold('MERKEZİ Şişli'), 'merkezi sisli');
  assert.equal(fold('Merkezı  Şişli-Hastanesi'), 'merkezi sisli hastanesi');
  assert.equal(fold('Ýstanbul'), 'istanbul');        // Windows-1254 read as Latin-1
  assert.equal(fold('Ä°zmir'), 'izmir');             // UTF-8 read as Latin-1
  assert.equal(fold('Elâzığ'), 'elazig');
});

test('keyword filter: alternatives, all words, exclusion, whole words', () => {
  const m = (text, input) => matchKeywords(fold(text), parseKeywords(input));
  assert.deepEqual(parseKeywords('Üniversite, Şehir -Diş'),
    { any: [[{ t: 'universite', w: false }], [{ t: 'sehir', w: false }]], none: [{ t: 'dis', w: false }] });
  assert.ok(m('Örnek ŞEHİR Hastanesi', 'Üniversite, Şehir -Diş'));
  assert.ok(!m('Örnek Şehir Diş Hastanesi', 'Üniversite, Şehir -Diş'));
  assert.ok(!m('Example Clinic', 'Üniversite, Şehir -Diş'));
  // words without a comma must all occur, in any order
  assert.ok(m('Hospital of Example, North Campus', 'example north'));
  assert.ok(!m('Example Hospital South', 'example north'));
  // quotes: whole words only
  assert.ok(m('Kocaeli Hospital', 'koç'));
  assert.ok(!m('Kocaeli Hospital', '"koç"'));
  assert.ok(m('KOÇ Hospital', '"koç"'));
  assert.ok(m('Örnek Şehir Hastanesi', '"şehir hastanesi"'));
  assert.ok(m('COVID-19 trial', 'covid-19'), 'a hyphen inside a word does not exclude');
  assert.ok(m('anything', ''));
  assert.ok(m('anything', ' , "" - '));
});

test('province: exact names, districts, postal codes', () => {
  assert.equal(resolveProvince('Istanbul', '').name, 'İstanbul');
  assert.equal(resolveProvince('Pendik / Istanbul', '').name, 'İstanbul');
  assert.equal(resolveProvince('Çankaya', '').name, 'Ankara');
  assert.equal(resolveProvince('Merkez', '06100').name, 'Ankara');
  assert.equal(resolveProvince('Merkez', '06100').via, 'zip');
  assert.equal(resolveProvince('Tokat Province', '').name, 'Tokat');
});

test('province: typos and damaged characters', () => {
  for (const [city, want] of [['?zmir', 'İzmir'], ['Instanbul', 'İstanbul'], ['Istnabul', 'İstanbul'],
    ['Edrine', 'Edirne'], ['Lzmir', 'İzmir'], ['S?hhiye, Ankara', 'Ankara'], ['Bingoel', 'Bingöl'], ['Oanakkale', 'Çanakkale']]) {
    assert.equal(resolveProvince(city, '').name, want, city);
  }
});

test('province: ambiguous or meaningless text stays unresolved', () => {
  for (const city of ['Yenişehir', 'Merkez', 'Center', 'Multiple Locations', 'Turkey', 'Cordaleo']) {
    assert.equal(resolveProvince(city, '').code, null, city);
  }
});

test('province: city name wins over a conflicting postal code', () => {
  const r = resolveProvince('Istanbul', '06100');
  assert.equal(r.name, 'İstanbul');
  assert.ok(r.conflict);
});

test('therapeutic areas from MeSH terms', () => {
  assert.deepEqual(areasFromMesh(['Carcinoma, Non-Small-Cell Lung', 'Lung Neoplasms', 'Neoplasms', 'Respiratory Tract Diseases']).sort(), ['ONC', 'RESP']);
  assert.deepEqual(areasFromMesh(['Pain', 'Pathological Conditions, Signs and Symptoms']), ['OTHER']);
  assert.deepEqual(areasFromMesh(['Neoplasms', 'Pathological Conditions, Signs and Symptoms']), ['ONC']);
  assert.deepEqual(areasFromMesh([]), ['NA']);
});

test('generic site names', () => {
  for (const f of ['Investigational Site', 'Research Site', 'Novartis Investigative Site', 'Site 0132', 'Local Institution - 0042', 'Pfizer Investigational Site', '',
    'Investigational Site Number : 000001', 'Investigator Site 12', 'Research Site 10-2', 'Example Clinical Trial Site 9', '12',
    'For additional information regarding investigative sites for this trial, contact 1-800-000 or speak with your personal physician.']) {
    assert.ok(isGenericSite(f), f);
  }
  for (const f of ['Example City Hospital', 'Example University Faculty of Medicine', 'Example University Research Hospital ( Site 0132)',
    'Example University Medical School Hospital-Investigational Site Number : 5', 'Örnek Eğitim ve Araştırma Hastanesi', 'Example University Clinical Research Center']) {
    assert.equal(isGenericSite(f), false, f);
  }
});

const RAW = {
  protocolSection: {
    identificationModule: { nctId: 'NCT00000001', orgStudyIdInfo: { id: 'EX-001' }, briefTitle: 'A Study of Drug X', acronym: 'X-1' },
    statusModule: { overallStatus: 'RECRUITING', startDateStruct: { date: '2025-03-15' }, studyFirstPostDateStruct: { date: '2025-01-10' }, lastUpdatePostDateStruct: { date: '2026-11-02' } },
    sponsorCollaboratorsModule: { leadSponsor: { name: 'Example Pharma', class: 'INDUSTRY' } },
    conditionsModule: { conditions: ['Gastric Cancer'] },
    designModule: { studyType: 'INTERVENTIONAL', phases: ['PHASE3'], enrollmentInfo: { count: 500, type: 'ESTIMATED' } },
    armsInterventionsModule: { interventions: [{ type: 'DRUG', name: 'Drug X' }, { type: 'DRUG', name: 'Drug X' }, { type: 'BIOLOGICAL', name: 'Antibody Y' }] },
    contactsLocationsModule: {
      locations: [
        { facility: 'Example City Hospital', city: 'Ankara', zip: '06520', country: 'Turkey (Türkiye)', status: 'RECRUITING', geoPoint: { lat: 39.91987, lon: 32.85427 },
          contacts: [{ name: 'Dr. Someone', phone: '+90 312 000 00 00', email: 'x@example.com' }] },
        { facility: 'Investigational Site', city: 'Pendik', country: 'Turkey (Türkiye)' },
        { facility: 'Near East University Hospital', city: 'Lefkosa', country: 'Turkey (Türkiye)' },
        { facility: 'Hospital in Spain', city: 'Madrid', country: 'Spain' }
      ]
    }
  },
  derivedSection: { conditionBrowseModule: { meshes: [{ term: 'Stomach Neoplasms' }], ancestors: [{ term: 'Neoplasms' }, { term: 'Digestive System Diseases' }] } },
  hasResults: false
};

test('transform: keeps Turkish sites only and drops contacts', () => {
  const stats = newStats();
  const s = transformStudy(RAW, stats);
  assert.equal(s.id, 'NCT00000001');
  assert.equal(s.L.length, 3);
  assert.ok(!JSON.stringify(s).includes('example.com'));
  assert.ok(!JSON.stringify(s).includes('Someone'));
  assert.ok(!JSON.stringify(s).includes('Madrid'));
  assert.deepEqual(s.L.map((l) => l.p), [6, 34, KKTC]);
  assert.equal(s.L[1].x, 1);
  assert.equal(s.L[0].g, undefined);
  assert.equal(s.fp, '2025-01-10');
  assert.equal(s.o, 'EX-001');
  assert.deepEqual(s.in, ['Drug X', 'Antibody Y']);
  assert.deepEqual(s.iv, ['DRUG', 'BIOLOGICAL']);
  assert.deepEqual(s.ph, ['3']);
  assert.equal(s.sd, '2025-03');
  assert.equal(s.ne, 1);
  assert.deepEqual(s.ta.sort(), ['GI', 'ONC']);
  assert.equal(s.ts, 'RECRUITING');
  assert.equal(stats.sites, 3);
});

test('personal numbers typed into other fields are removed', () => {
  // 10000000146 is the well-known synthetic number that passes the ID checksum.
  for (const v of ['10000000146', '10000000146.', 'Study10000000146', '05320000000', '5320000000', '+90 532 000 00 00',
    'someone@example.org']) assert.equal(hasPersonalNumber(v), true, v);
  for (const v of ['10000000147', 'D7409C00001', '8951-CL-0305', 'MK-1084-001', '2012-KAEK-15/1234', 'B512345-6789',
    'E-53264895-10-12345678', '205.452.90001 Boehringer Ingelheim Investigational Site',
    '532.123.4561 Example Universitesi Tip Fakultesi', '', undefined]) assert.equal(hasPersonalNumber(v), false, String(v));
  const raw = structuredClone(RAW);
  raw.protocolSection.identificationModule.orgStudyIdInfo.id = '10000000146';
  const stats = newStats();
  assert.equal('o' in transformStudy(raw, stats), false);
  assert.equal(stats.removed, 1);
});

test('transform: study without Turkish sites is skipped', () => {
  const raw = structuredClone(RAW);
  raw.protocolSection.contactsLocationsModule.locations = [{ facility: 'X', city: 'Paris', country: 'France' }];
  assert.equal(transformStudy(raw, newStats()), null);
});

test('status in Türkiye follows the Turkish sites, not the global status', () => {
  assert.equal(turkeyStatus([{ s: 'COMPLETED' }, { s: 'RECRUITING' }], 'ACTIVE_NOT_RECRUITING'), 'RECRUITING');
  // recruiting worldwide, but the Turkish sites have stopped or withdrawn (seen in real data)
  assert.equal(turkeyStatus([{ s: 'ACTIVE_NOT_RECRUITING' }, { s: 'WITHDRAWN' }], 'RECRUITING'), 'ACTIVE_NOT_RECRUITING');
  assert.equal(turkeyStatus([{ s: 'WITHDRAWN' }, { s: 'WITHDRAWN' }], 'RECRUITING'), 'WITHDRAWN');
  assert.equal(turkeyStatus([{ s: 'COMPLETED' }, { s: 'WITHDRAWN' }], 'RECRUITING'), 'COMPLETED');
  // ended worldwide: stale site statuses are ignored
  assert.equal(turkeyStatus([{ s: 'RECRUITING' }], 'COMPLETED'), 'COMPLETED');
  assert.equal(turkeyStatus([{ s: 'RECRUITING' }], 'UNKNOWN'), 'UNKNOWN');
  // no site statuses: fall back to the overall status
  assert.equal(turkeyStatus([{}], 'ACTIVE_NOT_RECRUITING'), 'ACTIVE_NOT_RECRUITING');
});

test('phase labels', () => {
  assert.equal(phaseLabel({ ty: 'I', ph: ['1', '2'] }), '1/2');
  assert.equal(phaseLabel({ ty: 'I', ph: ['0'] }), '1');
  assert.equal(phaseLabel({ ty: 'O', ph: [] }), 'NA');
  assert.equal(phaseLabel({ ty: 'I', ph: ['NA'] }), 'NA');
});

test('summary: commercial scope and counts', () => {
  const a = transformStudy(RAW, newStats());
  const b = { ...a, id: 'NCT00000002', sc: 'OTHER', st: 'COMPLETED', ts: 'COMPLETED' };
  const c = { ...a, id: 'NCT00000003', sc: 'OTHER', st: 'RECRUITING', ts: 'WITHDRAWN' };  // active abroad only
  const sum = buildSummary([a, b, c], '2026-12-21');
  assert.equal(sum.scopes.commercial.overall.k.studies, 1);
  assert.equal(sum.scopes.all.overall.k.studies, 3);
  assert.equal(sum.scopes.all.overall.k.active, 1);
  assert.equal(sum.scopes.commercial.overall.k.provinces, 2); // Ankara, İstanbul; KKTC not counted
  assert.equal(sum.scopes.commercial.byArea.ONC.k.studies, 1);
  assert.equal(sum.scopes.all.overall.year[2025], 3);
});

test('data age: warns only above the limit', () => {
  const at = (iso) => new Date(iso);
  assert.equal(ageInDays('2026-12-23', at('2026-12-24T00:30:00Z')), 1);
  assert.equal(staleDays('2026-12-23', 3, at('2026-12-26T23:59:00Z')), 0);
  assert.equal(staleDays('2026-12-23', 3, at('2026-12-27T00:01:00Z')), 4);
  assert.equal(ageInDays('2026-12-23', at('2026-12-22T22:00:00Z')), 0, 'a visitor clock behind the server');
  assert.equal(staleDays(undefined, 3), 0);
});

test('monthly log: one line per month', () => {
  const k = (studies, active, recruitingTR) => ({ overall: { k: { studies, active, recruitingTR } } });
  const sum = (generated) => ({ generated, scopes: { all: k(100, 50, 20), commercial: k(30, 10, 4) } });
  const first = addMonth('', sum('2026-12-24'));
  assert.equal(first, 'date,studies,active,recruiting,commercial_studies,commercial_active,commercial_recruiting\n2026-12-24,100,50,20,30,10,4\n');
  assert.equal(addMonth(first, sum('2026-12-31')), null);
  assert.equal(addMonth(first.replaceAll('\n', '\r\n'), sum('2027-01-01')), `${first}2027-01-01,100,50,20,30,10,4\n`);
});
