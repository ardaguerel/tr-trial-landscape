/**
 * Turns ClinicalTrials.gov API v2 study records into the compact records both pages use.
 * - Keeps only sites in Turkey (Northern Cyprus sites listed under Turkey are kept but marked).
 * - Drops every contact field (names, phones, e-mails): personal data, not needed.
 * - Adds province, therapeutic area, site status in Turkey and a generic-site-name flag.
 */
import { resolveProvince } from './provinces.js';
import { areasFromMesh } from './areas.js';
import { fold } from './text.js';

/** Fields requested from the API (piece names). Contacts are deliberately not requested. */
export const API_FIELDS = [
  'NCTId', 'BriefTitle', 'Acronym', 'OverallStatus', 'StartDate', 'PrimaryCompletionDate',
  'StudyFirstPostDate', 'LastUpdatePostDate', 'LeadSponsorName', 'LeadSponsorClass', 'Condition',
  'StudyType', 'Phase', 'EnrollmentCount', 'EnrollmentType', 'InterventionType',
  'ConditionMeshTerm', 'ConditionAncestorTerm', 'LocationFacility', 'LocationCity', 'LocationZip',
  'LocationCountry', 'LocationStatus', 'LocationGeoPoint', 'HasResults'
];

/** Query selecting every study with at least one site in Turkey. */
export const API_QUERY = 'AREA[LocationCountry]Turkey';

export const ACTIVE = new Set(['RECRUITING', 'ACTIVE_NOT_RECRUITING', 'NOT_YET_RECRUITING', 'ENROLLING_BY_INVITATION']);

/** Province code used for Northern Cyprus sites that the registry lists under Turkey. */
export const KKTC = 99;
// Unambiguous Northern Cyprus names. "Güzelyurt", "İskele" and "Lapta" are also common
// neighbourhood names in Turkey, so they count only when they are the whole city field.
const KKTC_WORDS = ['lefkose', 'lefkosa', 'nicosia', 'girne', 'kyrenia', 'magosa', 'gazimagusa', 'famagusta',
  'near east university', 'yakin dogu', 'eastern mediterranean university', 'dogu akdeniz universitesi'];
const KKTC_CITY_ONLY = new Set(['guzelyurt', 'iskele', 'lapta', 'morphou']);

/** True for a site in Northern Cyprus that the registry lists under Turkey. */
export function isKKTC(city, facility, zip) {
  const c = fold(city), f = fold(facility);
  if (KKTC_CITY_ONLY.has(c)) return true;
  // "Mersin 10" is the postal routing for Northern Cyprus, not the province of Mersin.
  if (/^mersin 10\b/.test(c) || /mersin 10/.test(fold(zip))) return true;
  return KKTC_WORDS.some((w) => c.includes(w) || f.includes(w));
}

/**
 * Site names that hide the hospital ("Investigational Site", "Research Site 12", sponsor
 * names). A heuristic: used only to warn that keyword search cannot find these sites.
 */
const GENERIC = /\b(investigat\w*|research|study|clinical|trial)\s+(site|center|centre|facility|location)\b|^site\b|local institution|^(novartis|pfizer|roche|astrazeneca|bayer|sanofi|merck|msd|lilly|gsk|glaxosmithkline|janssen|amgen|abbvie|boehringer|takeda|novo nordisk|bristol|gilead|astellas|daiichi|beigene|beone|biontech)\b/i;
const SITE_NUMBER = /\(?\s*\bsite\s*(no|#|number)?\s*[:.]?\s*\d+\s*\)?/gi;

export function isGenericSite(facility) {
  // "Example University Hospital (Site 0132)" names the hospital; "Site 0132" alone does not.
  const rest = String(facility || '').replace(SITE_NUMBER, ' ').replace(/[\s\-–,.:#]+/g, ' ').trim();
  return !rest || GENERIC.test(rest) || /^\d+$/.test(rest);
}

function ym(struct) {
  const d = struct?.date;
  return d ? d.slice(0, 7) : null;
}

const PHASE = { EARLY_PHASE1: '0', PHASE1: '1', PHASE2: '2', PHASE3: '3', PHASE4: '4', NA: 'NA' };

// When Turkish sites carry their own statuses, the most "alive" one decides.
const SITE_PRIORITY = ['RECRUITING', 'NOT_YET_RECRUITING', 'ENROLLING_BY_INVITATION', 'ACTIVE_NOT_RECRUITING',
  'SUSPENDED', 'COMPLETED', 'TERMINATED', 'WITHDRAWN'];

/**
 * Status of the study in Türkiye, from the Turkish sites' own statuses. A study recruiting
 * elsewhere whose Turkish sites are all withdrawn is WITHDRAWN here. Only when no Turkish
 * site has a status does the overall status apply. A study that is no longer active
 * worldwide is not active in Türkiye either.
 */
export function turkeyStatus(locs, overall) {
  // A study that has ended (or is UNKNOWN) worldwide has ended here too; its site
  // statuses are often left stale by the sponsor.
  if (overall && !ACTIVE.has(overall)) return overall;
  const set = new Set(locs.map((l) => l.s).filter(Boolean));
  for (const st of SITE_PRIORITY) if (set.has(st)) return st;
  return overall || 'UNKNOWN';
}

/** @returns compact study or null when it has no site in Turkey */
export function transformStudy(raw, stats) {
  const ps = raw.protocolSection || {};
  const id = ps.identificationModule || {};
  const st = ps.statusModule || {};
  const sp = ps.sponsorCollaboratorsModule?.leadSponsor || {};
  const de = ps.designModule || {};
  const cb = raw.derivedSection?.conditionBrowseModule || {};

  const L = [];
  for (const l of ps.contactsLocationsModule?.locations || []) {
    if (!String(l.country || '').startsWith('Turkey')) continue;
    const p = isKKTC(l.city, l.facility, l.zip)
      ? { code: KKTC, via: 'kktc', conflict: false }
      : resolveProvince(l.city, l.zip);
    if (stats) {
      stats.sites++;
      stats.via[p.via || 'none'] = (stats.via[p.via || 'none'] || 0) + 1;
      if (p.conflict) stats.conflicts++;
      if (!p.code) stats.unresolved[l.city || '∅'] = (stats.unresolved[l.city || '∅'] || 0) + 1;
    }
    const site = { f: l.facility || '', c: l.city || '', p: p.code || 0 };
    if (l.status) site.s = l.status;
    if (l.geoPoint && Number.isFinite(l.geoPoint.lat)) site.g = [+l.geoPoint.lat.toFixed(2), +l.geoPoint.lon.toFixed(2)];
    if (isGenericSite(l.facility)) site.x = 1;
    L.push(site);
  }
  if (!L.length) return null;

  const mesh = [...(cb.meshes || []), ...(cb.ancestors || [])].map((m) => m.term);
  const iv = [...new Set((ps.armsInterventionsModule?.interventions || []).map((i) => i.type).filter(Boolean))];
  const out = {
    id: id.nctId,
    t: id.briefTitle || '',
    ty: de.studyType === 'INTERVENTIONAL' ? 'I' : de.studyType === 'OBSERVATIONAL' ? 'O' : 'E',
    ph: (de.phases || []).map((p) => PHASE[p] || p),
    st: st.overallStatus || 'UNKNOWN',
    ts: null,
    sc: sp.class || 'UNKNOWN',
    sp: sp.name || '',
    iv,
    cn: ps.conditionsModule?.conditions || [],
    ta: areasFromMesh(mesh),
    sd: ym(st.startDateStruct),
    pc: ym(st.primaryCompletionDateStruct),
    fp: ym(st.studyFirstPostDateStruct),
    lu: st.lastUpdatePostDateStruct?.date || null,
    n: de.enrollmentInfo?.count ?? null,
    L
  };
  if (id.acronym) out.a = id.acronym;
  if (de.enrollmentInfo?.type === 'ESTIMATED') out.ne = 1;
  if (raw.hasResults) out.r = 1;
  out.ts = turkeyStatus(L, out.st);
  return out;
}

export function newStats() {
  return { studies: 0, sites: 0, conflicts: 0, via: {}, unresolved: {} };
}
