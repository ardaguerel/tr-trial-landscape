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
 * Parses a keyword filter such as `Üniversite Ankara, "Koç" -diş`.
 * - Commas separate alternatives: any of them may match.
 * - Words inside one alternative must all occur, in any order.
 * - A leading "-" excludes, for the whole filter.
 * - Quotes keep a phrase together and match whole words only ("Koç" does not match "Kocaeli").
 * Returns { any: [[{ t, w }]], none: [{ t, w }] }; t is folded text, w = whole words only.
 */
export function parseKeywords(input) {
  const any = [], none = [];
  for (const part of String(input || '').match(/(?:"[^"]*"|[^,;"])+/g) || []) {
    const group = [];
    const re = /(^|\s)(-?)(?:"([^"]*)"|([^\s"]+))/g;
    let m;
    while ((m = re.exec(part)) !== null) {
      const term = { t: fold(m[3] ?? m[4]), w: m[3] != null };
      if (term.t) (m[2] ? none : group).push(term);
    }
    if (group.length) any.push(group);
  }
  return { any, none };
}

export function isEmptyKeywords(kw) { return !kw.any.length && !kw.none.length; }

function has(text, term) {
  return term.w ? ` ${text} `.includes(` ${term.t} `) : text.includes(term.t);
}

/** True if the folded text satisfies one alternative and contains no excluded term. */
export function matchKeywords(foldedText, kw) {
  if (kw.none.some((t) => has(foldedText, t))) return false;
  return !kw.any.length || kw.any.some((group) => group.every((t) => has(foldedText, t)));
}
