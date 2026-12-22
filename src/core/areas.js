/**
 * Therapeutic areas from MeSH. ClinicalTrials.gov's API returns, for each study, the MeSH
 * terms of its conditions and all their ancestors. A study belongs to an area when the
 * area's top-level MeSH heading appears among those terms. A study can be in several areas.
 */

export const AREAS = [
  { code: 'ONC', tr: 'Onkoloji', en: 'Oncology', mesh: ['Neoplasms'] },
  { code: 'CARD', tr: 'Kardiyovasküler', en: 'Cardiovascular', mesh: ['Cardiovascular Diseases'] },
  { code: 'NEURO', tr: 'Nöroloji', en: 'Neurology', mesh: ['Nervous System Diseases'] },
  { code: 'PSY', tr: 'Psikiyatri', en: 'Psychiatry', mesh: ['Mental Disorders'] },
  { code: 'RESP', tr: 'Solunum', en: 'Respiratory', mesh: ['Respiratory Tract Diseases'] },
  { code: 'GI', tr: 'Gastroenteroloji', en: 'Gastroenterology', mesh: ['Digestive System Diseases'] },
  { code: 'ENDO', tr: 'Endokrin ve metabolizma', en: 'Endocrine & metabolic', mesh: ['Endocrine System Diseases', 'Nutritional and Metabolic Diseases'] },
  { code: 'INF', tr: 'Enfeksiyon', en: 'Infectious diseases', mesh: ['Infections'] },
  { code: 'IMM', tr: 'İmmünoloji', en: 'Immunology', mesh: ['Immune System Diseases'] },
  { code: 'HEM', tr: 'Hematoloji', en: 'Haematology', mesh: ['Hemic and Lymphatic Diseases'] },
  { code: 'MSK', tr: 'Kas-iskelet', en: 'Musculoskeletal', mesh: ['Musculoskeletal Diseases'] },
  { code: 'DERM', tr: 'Dermatoloji', en: 'Dermatology', mesh: ['Skin and Connective Tissue Diseases'] },
  { code: 'URO', tr: 'Üroloji ve nefroloji', en: 'Urology & nephrology', mesh: ['Urogenital Diseases', 'Male Urogenital Diseases'] },
  { code: 'OBGYN', tr: 'Kadın hastalıkları ve gebelik', en: 'Obstetrics & gynaecology', mesh: ['Female Urogenital Diseases and Pregnancy Complications'] },
  { code: 'EYE', tr: 'Göz', en: 'Ophthalmology', mesh: ['Eye Diseases'] },
  { code: 'ENT', tr: 'Kulak burun boğaz', en: 'ENT', mesh: ['Otorhinolaryngologic Diseases'] },
  { code: 'DENT', tr: 'Ağız ve diş', en: 'Oral & dental', mesh: ['Stomatognathic Diseases'] },
  { code: 'CONG', tr: 'Konjenital ve genetik', en: 'Congenital & genetic', mesh: ['Congenital, Hereditary, and Neonatal Diseases and Abnormalities'] },
  { code: 'INJ', tr: 'Yaralanma ve travma', en: 'Injuries & trauma', mesh: ['Wounds and Injuries'] },
  { code: 'OTHER', tr: 'Belirti ve diğer', en: 'Symptoms & other', mesh: ['Pathological Conditions, Signs and Symptoms', 'Chemically-Induced Disorders', 'Disorders of Environmental Origin', 'Occupational Diseases'] },
  { code: 'NA', tr: 'Sınıflanmamış', en: 'Unclassified', mesh: [] }
];

const LOOKUP = new Map();
for (const a of AREAS) for (const m of a.mesh) LOOKUP.set(m, a.code);

/**
 * @param {string[]} terms MeSH condition terms plus ancestor terms
 * @returns {string[]} area codes; 'OTHER' only when nothing more specific matched; 'NA' when no MeSH at all
 */
export function areasFromMesh(terms) {
  if (!terms || !terms.length) return ['NA'];
  const set = new Set();
  for (const t of terms) { const c = LOOKUP.get(t); if (c) set.add(c); }
  if (set.size > 1) set.delete('OTHER');
  return set.size ? [...set] : ['OTHER'];
}

export const AREA_BY_CODE = Object.fromEntries(AREAS.map((a) => [a.code, a]));
