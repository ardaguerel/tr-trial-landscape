/** Chart pieces for the overview page. Each returns HTML; colours come from CSS roles. */
import { esc } from './common.js';
import { t, num, pct, label } from './i18n.js';
import { MAP_PATHS, MAP_CENTERS, MAP_VIEWBOX } from './map-tr.js';

/** Horizontal bars. rows: [{ name, n, href?, attrs?, on?, slot? }]; `tone` names the colour of the chart. */
export function bars(rows, total, tone = '') {
  if (!rows.length) return `<p class="muted">${esc(t('noData'))}</p>`;
  const max = Math.max(...rows.map((r) => r.n));
  return `<ul class="bars ${tone}">${rows.map((r) => {
    const tag = r.href ? 'a' : r.attrs ? 'button' : 'div';
    const attrs = r.href ? `href="${esc(r.href)}"${r.attrs ? ` ${r.attrs}` : ''}` : r.attrs ? `type="button" ${r.attrs}` : '';
    return `<li><${tag} ${attrs} class="bar${r.on === false ? ' dim' : ''}" data-tip="${esc(`${num(r.n)} ${t('studies')}|${r.name}|${pct(r.n, total)}`)}">
      <span class="bar-name">${esc(r.name)}</span><span class="bar-track"><span class="bar-fill${r.slot ? ` s${r.slot}` : ''}" style="width:${(100 * r.n) / max}%"></span><span class="bar-n">${num(r.n)}</span></span></${tag}></li>`;
  }).join('')}</ul>`;
}

/** One whole split into a few parts: a bar, with a legend that carries names, numbers and shares. */
export function split(rows) {
  const total = rows.reduce((n, r) => n + r.n, 0);
  if (!total) return `<p class="muted">${esc(t('noData'))}</p>`;
  return `<div class="split-bar" aria-hidden="true">${rows.filter((r) => r.n).map((r) => `<i class="s${r.slot}" style="flex-grow:${r.n}" data-tip="${esc(`${num(r.n)} ${t('studies')}|${r.name}|${pct(r.n, total)}`)}"></i>`).join('')}</div>
    <ul class="legend">${rows.map((r) => {
      const inner = `<i class="sw s${r.slot}"></i><span>${esc(r.name)}</span><b>${num(r.n)}</b><em>${pct(r.n, total)}</em>`;
      return `<li>${r.href ? `<a href="${esc(r.href)}">${inner}</a>` : `<span class="li">${inner}</span>`}</li>`;
    }).join('')}</ul>`;
}

/** Columns for ordered steps (phases), light to dark. Every column carries its value, so there is no axis. */
export function steps(rows, total) {
  if (!rows.some((r) => r.n)) return `<p class="muted">${esc(t('noData'))}</p>`;
  const max = Math.max(...rows.map((r) => r.n));
  return `<div class="steps">${rows.map((r) => `<a class="step" href="${esc(r.href)}" aria-label="${esc(`${r.name}: ${r.n} ${t('studies')}`)}" data-tip="${esc(`${num(r.n)} ${t('studies')}|${r.name}|${pct(r.n, total)}`)}">
    <span class="step-area"><b>${num(r.n)}</b>${r.n ? `<i class="p${r.step}" style="height:${(100 * r.n) / max}%"></i>` : ''}</span><span class="step-l">${esc(r.name)}</span></a>`).join('')}</div>`;
}

/** Clean axis ticks: 0 and up to four round steps. */
export function ticks(max) {
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw || 1));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw && Number.isInteger(s)) || 10 * p);
  const out = [];
  for (let v = 0; v < max + step; v += step) out.push(v);
  return out;
}

/**
 * Stacked columns per year; years from `provisionalFrom` on are drawn lighter.
 * series: [{ name, slot, year: { 2024: n } }], the first one at the bottom.
 */
export function columns(series, first, last, provisionalFrom) {
  const ys = [];
  for (let y = first; y <= last; y++) {
    const parts = series.map((s) => ({ ...s, n: s.year[y] || 0 }));
    ys.push({ y, parts, n: parts.reduce((sum, p) => sum + p.n, 0), late: y >= provisionalFrom });
  }
  const tk = ticks(Math.max(1, ...ys.map((c) => c.n))), top = tk[tk.length - 1];
  const peak = ys.reduce((a, b) => (b.n > a.n ? b : a));
  const tip = (c) => [`${num(c.n)} ${t('studies')}`, c.y, ...(series.length > 1 ? c.parts.map((p) => `${p.name}: ${num(p.n)}`) : []), ...(c.late ? [t('provisional')] : [])].join('|');
  const key = (cls, name) => `<li><span class="li"><i class="sw ${cls}"></i><span>${esc(name)}</span></span></li>`;
  return `<div class="cols"><div class="cols-axis" aria-hidden="true">${tk.map((v) => `<span style="bottom:${(100 * v) / top}%"><b>${num(v)}</b></span>`).join('')}</div>
    <div class="cols-plot">${ys.map((c) => `<div class="col${c.late ? ' late' : ''}" tabindex="0" data-tip="${esc(tip(c))}">
      <span class="col-area">${c === peak || c.y === last ? `<span class="col-n${c !== peak && last - peak.y < 3 ? ' near' : ''}" style="bottom:${(100 * c.n) / top}%">${num(c.n)}</span>` : ''}<span class="col-stack" style="height:${(100 * c.n) / top}%">${c.parts.filter((p) => p.n).reverse().map((p) => `<i class="s${p.slot}" style="flex-grow:${p.n}"></i>`).join('')}</span></span>
      <span class="col-y"><span class="full">${c.y}</span><span class="short">’${String(c.y).slice(2)}</span></span></div>`).join('')}</div></div>
    <ul class="legend row">${series.length > 1 ? series.map((s) => key(`s${s.slot}`, s.name)).join('') : key(`s${series[0].slot}`, t('settled'))}${key(`late ${series.map((s) => `s${s.slot}`).pop()}`, t('provisional'))}</ul>`;
}

const NICE = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
/** Lower bounds of up to five classes on a roughly logarithmic scale, so that small provinces stay visible. */
export function mapClasses(max) {
  if (max <= 5) return Array.from({ length: max }, (_, i) => i + 1);
  const fit = NICE.filter((v) => v <= max * 0.75);
  const n = Math.min(5, fit.length);
  return [...new Set(Array.from({ length: n }, (_, i) => fit[Math.round((i * (fit.length - 1)) / (n - 1))]))];
}

export function map(counts, href) {
  const max = Math.max(0, ...Object.keys(MAP_PATHS).map((c) => counts[c] || 0));
  const cls = max ? mapClasses(max) : [];
  const shade = (n) => { let k = 0; cls.forEach((v, i) => { if (n >= v) k = i + 1; }); return k ? k + 5 - cls.length : 0; };
  const codes = Object.keys(MAP_PATHS);
  const [, , w, h] = MAP_VIEWBOX.split(' ').map(Number);
  // Name the five leading provinces where there is room.
  const placed = [], labels = [];
  for (const c of codes.filter((x) => counts[x]).sort((a, b) => counts[b] - counts[a]).slice(0, 8)) {
    const [x, y] = MAP_CENTERS[c], name = label('prov', c), half = name.length * 4.6;
    const bx = Math.max(half + 2, Math.min(w - half - 2, x));
    if (labels.length >= 5 || placed.some((p) => Math.abs(p.x - bx) < p.half + half + 4 && Math.abs(p.y - y) < 32)) continue;
    placed.push({ x: bx, y, half });
    labels.push(`<text x="${bx}" y="${y}">${esc(name)}<tspan x="${bx}" dy="15">${num(counts[c])}</tspan></text>`);
  }
  const paths = codes.map((c) => {
    const n = counts[c] || 0, name = label('prov', c);
    const p = `<path d="${MAP_PATHS[c]}" class="q${shade(n)}" data-prov="${c}" data-tip="${esc(`${num(n)} ${t('studies')}|${name}`)}"/>`;
    return n ? `<a href="${esc(href(c))}" aria-label="${esc(`${name}: ${n} ${t('studies')}`)}">${p}</a>` : p;
  }).join('');
  const range = (i) => { const hi = i + 1 < cls.length ? cls[i + 1] - 1 : null; return hi === null ? (cls[i] === max ? num(cls[i]) : `${num(cls[i])}+`) : hi === cls[i] ? num(hi) : `${num(cls[i])}–${num(hi)}`; };
  return `<svg class="map" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(t('cMap'))}"><g class="land">${paths}</g><g class="map-labels" aria-hidden="true">${labels.join('')}</g></svg>
    <ul class="scale"><li><i class="q0"></i>0</li>${cls.map((_, i) => `<li><i class="q${i + 1 + 5 - cls.length}"></i>${range(i)}</li>`).join('')}</ul>`;
}

/** Table view of any chart. `parts` adds columns: [{ head, key }]. */
export function dataTable(head, rows, total, parts = []) {
  return `<div class="tbl-scroll"><table class="data"><thead><tr><th>${esc(head)}</th><th class="n">${esc(t('study'))}</th>${parts.map((p) => `<th class="n">${esc(p.head)}</th>`).join('')}${total ? `<th class="n">${esc(t('share'))}</th>` : ''}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="n">${num(r.n)}</td>${parts.map((p) => `<td class="n">${num(r[p.key])}</td>`).join('')}${total ? `<td class="n">${pct(r.n, total)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
