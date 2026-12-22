/**
 * Turkey's 81 provinces (il) with their plate codes, which are also the first two
 * digits of every Turkish postal code. Used to put each site in a province even when
 * the registry's "city" field holds a district ("Pendik", "Çankaya") or a misspelling.
 */
import { fold } from './text.js';

export const PROVINCES = [
  [1, 'Adana'], [2, 'Adıyaman'], [3, 'Afyonkarahisar'], [4, 'Ağrı'], [5, 'Amasya'], [6, 'Ankara'],
  [7, 'Antalya'], [8, 'Artvin'], [9, 'Aydın'], [10, 'Balıkesir'], [11, 'Bilecik'], [12, 'Bingöl'],
  [13, 'Bitlis'], [14, 'Bolu'], [15, 'Burdur'], [16, 'Bursa'], [17, 'Çanakkale'], [18, 'Çankırı'],
  [19, 'Çorum'], [20, 'Denizli'], [21, 'Diyarbakır'], [22, 'Edirne'], [23, 'Elazığ'], [24, 'Erzincan'],
  [25, 'Erzurum'], [26, 'Eskişehir'], [27, 'Gaziantep'], [28, 'Giresun'], [29, 'Gümüşhane'], [30, 'Hakkari'],
  [31, 'Hatay'], [32, 'Isparta'], [33, 'Mersin'], [34, 'İstanbul'], [35, 'İzmir'], [36, 'Kars'],
  [37, 'Kastamonu'], [38, 'Kayseri'], [39, 'Kırklareli'], [40, 'Kırşehir'], [41, 'Kocaeli'], [42, 'Konya'],
  [43, 'Kütahya'], [44, 'Malatya'], [45, 'Manisa'], [46, 'Kahramanmaraş'], [47, 'Mardin'], [48, 'Muğla'],
  [49, 'Muş'], [50, 'Nevşehir'], [51, 'Niğde'], [52, 'Ordu'], [53, 'Rize'], [54, 'Sakarya'],
  [55, 'Samsun'], [56, 'Siirt'], [57, 'Sinop'], [58, 'Sivas'], [59, 'Tekirdağ'], [60, 'Tokat'],
  [61, 'Trabzon'], [62, 'Tunceli'], [63, 'Şanlıurfa'], [64, 'Uşak'], [65, 'Van'], [66, 'Yozgat'],
  [67, 'Zonguldak'], [68, 'Aksaray'], [69, 'Bayburt'], [70, 'Karaman'], [71, 'Kırıkkale'], [72, 'Batman'],
  [73, 'Şırnak'], [74, 'Bartın'], [75, 'Ardahan'], [76, 'Iğdır'], [77, 'Yalova'], [78, 'Karabük'],
  [79, 'Kilis'], [80, 'Osmaniye'], [81, 'Düzce']
].map(([code, name]) => ({ code, name }));

const BY_CODE = new Map(PROVINCES.map((p) => [p.code, p]));
const BY_NAME = new Map(PROVINCES.map((p) => [fold(p.name), p]));

/** Alternative spellings and former names seen in registry data, folded. */
const ALIASES = {
  'icel': 33, 'k maras': 46, 'maras': 46, 'kahraman maras': 46, 'urfa': 63, 'sanli urfa': 63,
  'afyon': 3, 'antakya': 31, 'izmit': 41, 'adapazari': 54, 'kocaeli izmit': 41,
  'constantinople': 34, 'stamboul': 34, 'istambul': 34, 'smyrna': 35, 'angora': 6,
  'eskisehir': 26, 'diyarbakir': 21, 'gazi antep': 27, 'antep': 27, 'elazig': 23,
  'trakya': 22, 'erciyes': 38, 'ege': 35, 'gazi': 6, 'firat': 23, 'umuttepe': 41, 'inciralti': 35,
  'kinikli': 20, 'meselik': 26, 'palandoken': 25, 'hacettepe': 6, 'd bakir': 21, 's urfa': 63
};

/**
 * Districts (ilçe) that appear as "city" in registry records, folded → plate code.
 * Extend this table when the data job reports unmatched city values.
 */
export const DISTRICTS = {
  // İstanbul
  'adalar': 34, 'arnavutkoy': 34, 'atasehir': 34, 'avcilar': 34, 'bagcilar': 34, 'bahcelievler': 34,
  'bakirkoy': 34, 'basaksehir': 34, 'bayrampasa': 34, 'besiktas': 34, 'beykoz': 34, 'beylikduzu': 34,
  'beyoglu': 34, 'buyukcekmece': 34, 'catalca': 34, 'cekmekoy': 34, 'esenler': 34, 'esenyurt': 34,
  'eyup': 34, 'eyupsultan': 34, 'fatih': 34, 'gaziosmanpasa': 34, 'gungoren': 34, 'kadikoy': 34,
  'kagithane': 34, 'kartal': 34, 'kucukcekmece': 34, 'maltepe': 34, 'pendik': 34, 'sancaktepe': 34,
  'sariyer': 34, 'silivri': 34, 'sultanbeyli': 34, 'sultangazi': 34, 'sile': 34, 'sisli': 34,
  'tuzla': 34, 'umraniye': 34, 'uskudar': 34, 'zeytinburnu': 34, 'capa': 34, 'cerrahpasa': 34,
  'haydarpasa': 34, 'goztepe': 34, 'mecidiyekoy': 34, 'levent': 34, 'maslak': 34, 'kozyatagi': 34,
  'altunizade': 34, 'florya': 34, 'halkali': 34, 'kavacik': 34, 'erenkoy': 34, 'kurtkoy': 34, 'topkapi': 34,
  // Ankara
  'altindag': 6, 'cankaya': 6, 'etimesgut': 6, 'golbasi': 6, 'kecioren': 6, 'mamak': 6, 'pursaklar': 6,
  'sincan': 6, 'yenimahalle': 6, 'etlik': 6, 'besevler': 6, 'sihhiye': 6, 'cebeci': 6, 'bilkent': 6,
  'demetevler': 6, 'diskapi': 6, 'ulus': 6, 'balgat': 6, 'cayyolu': 6,
  // İzmir
  'balcova': 35, 'bayrakli': 35, 'bornova': 35, 'buca': 35, 'cigli': 35, 'gaziemir': 35, 'karabaglar': 35,
  'karsiyaka': 35, 'konak': 35, 'narlidere': 35, 'menemen': 35, 'torbali': 35,
  // Others
  'nilufer': 16, 'osmangazi': 16, 'yildirim': 16, 'gorukle': 16,
  'konyaalti': 7, 'muratpasa': 7, 'kepez': 7, 'alanya': 7, 'manavgat': 7,
  'seyhan': 1, 'cukurova': 1, 'yuregir': 1, 'saricam': 1, 'balcali': 1,
  'selcuklu': 42, 'meram': 42, 'karatay': 42, 'melikgazi': 38, 'kocasinan': 38, 'talas': 38,
  'atakum': 55, 'ilkadim': 55, 'kurupelit': 55, 'sahinbey': 27, 'sehitkamil': 27,
  'tepebasi': 26, 'odunpazari': 26, 'mezitli': 33, 'toroslar': 33,
  'pamukkale': 20, 'merkezefendi': 20, 'ortahisar': 61, 'kanuni': 61, 'gebze': 41, 'derince': 41,
  'serdivan': 54, 'adapazari merkez': 54, 'battalgazi': 44, 'yesilyurt': 44, 
  'cerkezkoy': 59, 'corlu': 59, 'suleymanpasa': 59, 'iskenderun': 31, 'dortyol': 31, 'tarsus': 33,
  'kizilay': 6, 'efeler': 9, 'yunusemre': 45, 'sehzadeler': 45, 'kayapinar': 21, 'baglar': 21, 'sur': 21,
  'koseköy': 41, 'kosekoy': 41, 'dinar': 3, 'bandirma': 10, 'fethiye': 48, 'mentese': 48, 'altinordu': 52,
  'yakutiye': 25, 'kazimkarabekir': 70, 'simav': 43, 'tavsanli': 43, 'erbaa': 60, 'kelkit': 29,
  'samanpazari': 6, 'yahsihan': 71, 'akyurt': 6, 'dilovasi': 41, 'okmeydani': 34, 'kumluca': 7, 'afsin': 46,
  'catalzeytin': 37, 'pazarcik': 46, 'kusadasi': 9, 'kavaklidere': 6, 'turgutlu': 45, 'akcaabat': 61,
  'midyat': 47, 'sarikaya': 66, 'kurttepe': 1, 'kurukopru': 1, 'seyrantepe': 34, 'safranbolu': 78,
  'develi': 38, 'tesvikiye': 34, 'tevikiye': 34, 'uluborlu': 32, 'bostanci': 34, 'cesme': 35, 'canik': 55,
  'elbistan': 46, 'ceyhan': 1, 'bozuyuk': 11, 'anamur': 33, 'bafra': 55, 'buharkent': 9, 'celtikci': 15,
  'cine': 9, 'didim': 9, 'havran': 10, 'havsa': 22, 'kagizman': 36, 'karasu': 54, 'kargi': 19, 'keles': 16,
  'kurtun': 29, 'resadiye': 60, 'turkoglu': 46, 'yesilkoy': 34, 'yuksekova': 30, 'tosya': 37,
  'vezirkopru': 55, 'caglayancerit': 46, 'dikimevi': 6, 'akyokus': 42, 'soke': 9, 'turkeli': 57,
  'yatagan': 48, 'kozlu': 67, 'darica': 41, 'ipekyolu': 65, 'cevizli': 34, 'yalvac': 32, 'guneysu': 53,
  'cubuk': 6, 'susehri': 58, 'selcuk': 35, 'akdagmadeni': 66, 'kocamustafapasa': 34, 'samatya': 34,
  'besni': 2, 'fatsa': 52, 'cukurambar': 6, 'haliliye': 63, 'karakopru': 63, 'kulu': 42, 'gemlik': 16,
  'mudanya': 16, 'nazilli': 9, 'ayvacik': 17, 'yomra': 61, 'sefakoy': 34, 'zuhuratbaba': 34, 'mut': 33,
  'haseki': 34, 'aksehir': 42, 'ercis': 65, 'golhisar': 15, 'kinik': 35, 'balya': 10, 'altinoluk': 10,
  'alsancak': 35, 'yerkoy': 66, 'dosemealti': 7, 'aksaray istanbul': 34, 'bakirkoy istanbul': 34,
  'emek ankara': 6
};

const DISTRICT_MAP = new Map(Object.entries(DISTRICTS));

export function provinceByCode(code) { return BY_CODE.get(code) || null; }

/** Exact lookup of one folded word or phrase: province, alias, then district. */
function exact(f) {
  if (BY_NAME.has(f)) return BY_NAME.get(f);
  if (ALIASES[f]) return BY_CODE.get(ALIASES[f]);
  if (DISTRICT_MAP.has(f)) return BY_CODE.get(DISTRICT_MAP.get(f));
  return null;
}

// Typo-tolerant matching. "q" marks a character lost to encoding damage ("?zmir" → "qzmir")
// and matches any letter at no cost; Turkish has no letter q, so it cannot occur naturally.
const CANDIDATES = [
  ...[...BY_NAME.entries()].map(([k, p]) => [k, p.code]),
  ...Object.entries(ALIASES),
  ...Object.entries(DISTRICTS)
].filter(([k]) => k.length >= 5 && !k.includes(' '));

function distance(a, b, max) {
  // Optimal string alignment distance: insert, delete, substitute, swap two neighbours.
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] || a[i - 1] === 'q' ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Closest province, alias or district within 1 edit (2 for words of 8+ letters); null if none or a tie. */
function fuzzy(word) {
  if (word.length < 5) return null;
  const max = word.length >= 8 ? 2 : 1;
  let best = null, bestD = max + 1, tie = false;
  for (const [k, code] of CANDIDATES) {
    const d = distance(word, k, max);
    if (d < bestD) { best = code; bestD = d; tie = false; }
    else if (d === bestD && code !== best) tie = true;
  }
  return best && !tie ? BY_CODE.get(best) : null;
}

const cache = new Map();

/** Province from free-text city: exact phrase, then each word exactly, then each word with typo tolerance. */
function fromCity(city) {
  const key = String(city || '');
  if (cache.has(key)) return cache.get(key);
  const f = fold(key.replace(/[?\uFFFD]/g, 'q'));
  let found = null;
  if (f) {
    found = exact(f);
    const words = f.split(' ').filter(Boolean);
    if (!found) for (const w of words) { const p = BY_NAME.get(w) || (ALIASES[w] && BY_CODE.get(ALIASES[w])); if (p) { found = p; break; } }
    if (!found) for (const w of words) { const p = DISTRICT_MAP.has(w) && BY_CODE.get(DISTRICT_MAP.get(w)); if (p) { found = p; break; } }
    if (!found) for (const w of words) { const p = fuzzy(w); if (p) { found = p; break; } }
  }
  cache.set(key, found);
  return found;
}

function fromZip(zip) {
  const z = String(zip || '').trim();
  if (!/^\d{5}$/.test(z)) return null;
  return BY_CODE.get(Number(z.slice(0, 2))) || null;
}

/**
 * Resolves a site's province. Order: city text that names a province exactly (most
 * deliberate), then postal code, then district, partial or typo-tolerant match.
 * Returns { code, name, via: 'city' | 'zip' | 'text' | null, conflict: bool }.
 */
export function resolveProvince(city, zip) {
  const f = fold(city);
  const direct = BY_NAME.get(f) || (ALIASES[f] ? BY_CODE.get(ALIASES[f]) : null);
  const z = fromZip(zip);
  if (direct) return { code: direct.code, name: direct.name, via: 'city', conflict: !!(z && z.code !== direct.code) };
  if (z) return { code: z.code, name: z.name, via: 'zip', conflict: false };
  const d = fromCity(city);
  if (d) return { code: d.code, name: d.name, via: 'text', conflict: false };
  return { code: null, name: null, via: null, conflict: false };
}
