/** Chart pieces for the overview page. Each returns HTML; colours come from CSS roles. */
import { esc } from './common.js';
import { t, num, pct, label } from './i18n.js';
import { MAP_PATHS, MAP_CENTERS, MAP_VIEWBOX } from './map-tr.js';

/** Horizontal bars. rows: [{ name, n, href?, attrs?, on? }] */
export function bars(rows, total) {
  if (!rows.length) return `<p class="muted">${esc(t('noData'))}</p>`;
  const max = Math.max(...rows.map((r) => r.n));
  return `<ul class="bars">${rows.map((r) => {
    const tag = r.href ? 'a' : r.attrs ? 'button' : 'div';
    const attrs = r.href ? `href="${esc(r.href)}"` : r.attrs ? `type="button" ${r.attrs}` : '';
    return `<li><${tag} ${attrs} class="bar${r.on === false ? ' dim' : ''}" data-tip="${esc(`${num(r.n)} ${t('studies')}|${r.name}|${pct(r.n, total)}`)}">
      <span class="bar-name">${esc(r.name)}</span><span class="bar-track"><span class="bar-fill" style="width:${(100 * r.n) / max}%"></span><span class="bar-n">${num(r.n)}</span></span></${tag}></li>`;
  }).join('')}</ul>`;
}

/** Ring for at most four parts, always with a legend that carries names and numbers. */
export function donut(rows, centerLabel) {
  const total = rows.reduce((n, r) => n + r.n, 0);
  if (!total) return `<p class="muted">${esc(t('noData'))}</p>`;
  const R = 70, C = 2 * Math.PI * R, shown = rows.filter((r) => r.n), gap = shown.length > 1 ? 3 : 0;
  let at = 0;
  const arcs = shown.map((r) => {
    const len = (r.n / total) * C;
    const a = `<circle r="${R}" class="s${r.slot}" stroke-dasharray="${Math.max(len - gap, 1.5)} ${C}" stroke-dashoffset="${-at}" data-tip="${esc(`${num(r.n)} ${t('studies')}|${r.name}|${pct(r.n, total)}`)}"/>`;
    at += len;
    return a;
  }).join('');
  return `<div class="donut"><svg viewBox="-90 -90 180 180" role="img" aria-label="${esc(rows.map((r) => `${r.name}: ${r.n}`).join(', '))}">
    <g transform="rotate(-90)">${arcs}</g><text y="4" class="donut-n">${num(total)}</text><text y="24" class="donut-l">${esc(centerLabel)}</text></svg>
    <ul class="legend">${rows.map((r) => {
      const inner = `<i class="sw s${r.slot}"></i><span>${esc(r.name)}</span><b>${num(r.n)}</b><em>${pct(r.n, total)}</em>`;
      return `<li>${r.href ? `<a href="${esc(r.href)}">${inner}</a>` : `<span class="li">${inner}</span>`}</li>`;
    }).join('')}</ul></div>`;
}

/** Clean axis ticks: 0 and up to four round steps. */
export function ticks(max) {
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw || 1));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw && Number.isInteger(s)) || 10 * p);
  const out = [];
  for (let v = 0; v < max + step; v += step) out.push(v);
  return out;
}

/** Columns per year; years from `provisionalFrom` on are drawn lighter. */
export function columns(year, first, last, provisionalFrom) {
  const ys = [];
  for (let y = first; y <= last; y++) ys.push([y, year[y] || 0]);
  const tk = ticks(Math.max(1, ...ys.map((y) => y[1]))), top = tk[tk.length - 1];
  const peak = ys.reduce((a, b) => (b[1] > a[1] ? b : a));
  return `<div class="cols"><div class="cols-axis" aria-hidden="true">${tk.map((v) => `<span style="bottom:${(100 * v) / top}%"><b>${num(v)}</b></span>`).join('')}</div>
    <div class="cols-plot">${ys.map(([y, n]) => `<div class="col" tabindex="0" data-tip="${esc(`${num(n)} ${t('studies')}|${y}${y >= provisionalFrom ? `|${t('provisional')}` : ''}`)}">
      <span class="col-area">${y === peak[0] || y === last ? `<span class="col-n" style="bottom:${(100 * n) / top}%">${num(n)}</span>` : ''}<span class="col-fill${y >= provisionalFrom ? ' prov' : ''}" style="height:${(100 * n) / top}%"></span></span>
      <span class="col-y"><span class="full">${y}</span><span class="short">’${String(y).slice(2)}</span></span></div>`).join('')}</div></div>
    <ul class="legend row"><li><span class="li"><i class="sw seq"></i><span>${esc(t('settled'))}</span></span></li><li><span class="li"><i class="sw prov"></i><span>${esc(t('provisional'))}</span></span></li></ul>`;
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
    const p = `<path d="${MAP_PATHS[c]}" class="q${shade(n)}" data-tip="${esc(`${num(n)} ${t('studies')}|${name}`)}"/>`;
    return n ? `<a href="${esc(href(c))}" aria-label="${esc(`${name}: ${n} ${t('studies')}`)}">${p}</a>` : p;
  }).join('');
  const range = (i) => { const hi = i + 1 < cls.length ? cls[i + 1] - 1 : null; return hi === null ? (cls[i] === max ? num(cls[i]) : `${num(cls[i])}+`) : hi === cls[i] ? num(hi) : `${num(cls[i])}–${num(hi)}`; };
  return `<svg class="map" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(t('cMap'))}">${paths}<g class="map-labels" aria-hidden="true">${labels.join('')}</g></svg>
    <ul class="legend row"><li><span class="li"><i class="sw q0"></i><span>0</span></span></li>${cls.map((_, i) => `<li><span class="li"><i class="sw q${i + 1 + 5 - cls.length}"></i><span>${range(i)}</span></span></li>`).join('')}</ul>`;
}

/** Table view of any chart. */
export function dataTable(head, rows, total) {
  return `<div class="tbl-scroll"><table class="data"><thead><tr><th>${esc(head)}</th><th class="n">${esc(t('study'))}</th>${total ? `<th class="n">${esc(t('share'))}</th>` : ''}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="n">${num(r.n)}</td>${total ? `<td class="n">${pct(r.n, total)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
