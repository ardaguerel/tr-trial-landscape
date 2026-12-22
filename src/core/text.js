/**
 * Text helpers shared by the data job and both pages.
 * fold() makes Turkish and English spellings comparable:
 * "MERKEZİ Şişli", "Merkezı Sisli" and "merkezi sisli" all fold to "merkezi sisli".
 */

const MAP = {
  'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'I': 'i', 'İ': 'i', 'ö': 'o', 'Ö': 'o',
  'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u', 'â': 'a', 'Â': 'a', 'î': 'i', 'Î': 'i', 'û': 'u', 'Û': 'u',
  // Turkish text saved in the wrong code page (Windows-1254 read as Latin-1): "Ýstanbul", "Þiþli"
  'ý': 'i', 'Ý': 'i', 'þ': 's', 'Þ': 's', 'ð': 'g', 'Ð': 'g'
};

// UTF-8 Turkish letters read as Latin-1/Windows-1252 ("Ä°zmir", "ÅžiÅŸli")
const MOJIBAKE = [
  ['Ä°', 'I'], ['Ä±', 'i'], ['ÅŸ', 's'], ['Åž', 'S'], ['ÄŸ', 'g'], ['Äž', 'G'], ['Ã§', 'c'], ['Ã‡', 'C'],
  ['Ã¶', 'o'], ['Ã–', 'O'], ['Ã¼', 'u'], ['Ãœ', 'U'], ['Â¿', '?']
];

/** Repairs common encoding damage before folding. */
export function repair(s) {
  let out = String(s);
  if (/[ÃÄÅÂ]/.test(out)) for (const [bad, good] of MOJIBAKE) out = out.split(bad).join(good);
  return out;
}

export function fold(s) {
  if (s == null) return '';
  let out = '';
  for (const ch of repair(s)) out += MAP[ch] ?? ch;
  return out
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip remaining accents (é, à, ...)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Parses a keyword filter such as "Üniversite, Şehir -Diş".
 * Commas or spaces separate terms; a leading "-" excludes. Quoted phrases stay together.
 * Returns { include: [folded], exclude: [folded] }.
 */
export function parseKeywords(input) {
  const include = [], exclude = [];
  const re = /(-?)"([^"]+)"|(-?)([^\s,"]+)/g;
  let m;
  while ((m = re.exec(String(input || ''))) !== null) {
    const neg = (m[1] || m[3]) === '-';
    const term = fold(m[2] || m[4]);
    if (!term) continue;
    (neg ? exclude : include).push(term);
  }
  return { include, exclude };
}

/** True if any include term occurs in the folded text and no exclude term does. */
export function matchKeywords(foldedText, kw) {
  if (kw.exclude.some((t) => foldedText.includes(t))) return false;
  if (!kw.include.length) return true;
  return kw.include.some((t) => foldedText.includes(t));
}
