/** Overview page: draws data/summary.json. */
import { $, esc, loadJson, showDataDate, setupLanguage, setupTooltip } from './common.js';
import { t, num, pct, date, label, getLang } from './i18n.js';
import { bars, split, steps, columns, map, dataTable } from './charts.js';
import { orderValues } from '../core/query.js';
import { AREAS } from '../core/areas.js';
import { PROVINCE_ROWS, AREA_ROWS, SPONSOR_ROWS } from '../settings.js';

let data = null;
const url = new URLSearchParams(location.search);
const state = { scope: url.get('kapsam') === 'tumu' ? 'all' : 'commercial', area: url.get('alan') || '', tables: new Set() };
const PROVINCES = 81;
// Colour slots of css/style.css. Neighbours in the bar stay distinguishable for colour-blind readers.
const COM = 1, NON_COM = 2;
const STATUS_SLOT = { RECRUITING: 3, NOT_YET_RECRUITING: 4, ENROLLING_BY_INVITATION: 5, ACTIVE_NOT_RECRUITING: 6 };
const PHASES = ['1', '1/2', '2', '2/3', '3', '4'];

/** Link to the analysis page with the current selection plus one more filter. */
function toolLink(extra, { active = true } = {}) {
  const p = new URLSearchParams();
  if (state.scope === 'all') p.set('kapsam', 'tumu');
  if (state.area) p.set('alan', state.area);
  if (active) p.set('durum', 'aktif');
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  return `analiz.html?${p}`;
}

function card(id, title, sub, chart, table, cls = '') {
  const isTable = state.tables.has(id);
  return `<section class="card ${cls}"><div class="card-h"><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>
    <button type="button" class="ghost" data-table="${id}" aria-pressed="${isTable}">${esc(t(isTable ? 'chart' : 'table'))}</button></div>${isTable ? table() : chart()}</section>`;
}

function render() {
  document.title = t('site');
  document.querySelector('meta[name="description"]').content = t('metaShow');
  if (!data) return;
  const scope = data.scopes[state.scope];
  if (state.area && !scope.byArea[state.area]) state.area = '';
  const d = state.area ? scope.byArea[state.area] : scope.overall;
  const total = d.k.active;
  showDataDate(data.generated);
  for (const b of document.querySelectorAll('[data-scope]')) b.setAttribute('aria-pressed', String(b.dataset.scope === state.scope));
  $('area').innerHTML = `<option value="">${esc(t('allAreas'))}</option>` + AREAS.filter((a) => scope.byArea[a.code])
    .map((a) => `<option value="${a.code}"${a.code === state.area ? ' selected' : ''}>${esc(a[getLang()])}</option>`).join('');

  const rowsOf = (dim, obj, param) => {
    const m = new Map(Object.entries(obj));
    return orderValues(dim, m).map((v) => ({ v, name: label(dim, v), n: m.get(v), href: param ? toolLink({ [param]: v }) : undefined }));
  };
  const prov = rowsOf('prov', d.provStudies, 'il').filter((r) => +r.v > 0 && +r.v < 99).map((r) => ({ ...r, attrs: `data-prov="${r.v}"` }));
  const phase = rowsOf('phase', d.phase, 'faz');
  const status = rowsOf('status', d.status, 'durum').map((r) => ({ ...r, slot: STATUS_SLOT[r.v] }));
  const steps6 = PHASES.map((v, i) => ({ v, name: label('phase', v), n: d.phase[v] || 0, step: i + 1, href: toolLink({ faz: v }) }));
  const withPhase = steps6.reduce((n, p) => n + p.n, 0);
  const area = rowsOf('area', scope.overall.area).map((r) => ({ ...r, attrs: `data-area="${r.v}" aria-pressed="${r.v === state.area}"`, on: !state.area || r.v === state.area }));
  // Every commercial name in a top list of all studies is also in the commercial top list, which is at least as deep.
  const comView = state.area ? data.scopes.commercial.byArea[state.area] : data.scopes.commercial.overall;
  const commercial = new Set((comView?.sponsor || []).map(([name]) => name));
  const sponsors = d.sponsor.slice(0, SPONSOR_ROWS).map(([name, n]) => ({ name, n, slot: commercial.has(name) ? COM : NON_COM, href: toolLink({ destekleyici: name }) }));
  const comYear = comView?.year || {};
  const years = Object.entries(d.year).map(([y, n]) => ({ name: y, n, com: comYear[y] || 0, other: n - (comYear[y] || 0) })).reverse();
  const yearSeries = state.scope === 'all'
    ? [{ name: t('com'), slot: COM, year: comYear }, { name: t('other'), slot: NON_COM, year: Object.fromEntries(years.map((y) => [y.name, y.other])) }]
    : [{ name: t('com'), slot: COM, year: d.year }];
  const cls = (state.area ? data.scopes.all.byArea[state.area] : data.scopes.all.overall)?.sponsorClass || {};
  const allActive = Object.values(cls).reduce((a, b) => a + b, 0);
  const klass = [{ name: t('com'), n: cls.INDUSTRY || 0, slot: COM }, { name: t('other'), n: allActive - (cls.INDUSTRY || 0), slot: NON_COM }];

  const tile = (k, n, sub, href, share) => `<a class="tile" href="${esc(href)}"><span class="tile-l">${esc(t(k))}</span><span class="tile-n">${num(n)}</span>${share === undefined ? '' : `<span class="meter" aria-hidden="true"><i style="width:${100 * share}%"></i></span>`}<span class="tile-s">${esc(sub)}</span></a>`;
  $('tiles').innerHTML = `<section class="hero"><a class="hero-n" href="${esc(toolLink({}))}"><span>${esc(t('kActive'))}</span><b>${num(total)}</b></a>${split(status)}</section>
    <div class="tiles">${
    tile('kRecruit', d.k.recruitingTR, t('ofActive', { p: pct(d.k.recruitingTR, total) }), toolLink({ durum: 'RECRUITING' }), total ? d.k.recruitingTR / total : 0) +
    tile('kProv', d.k.provinces, t('ofProv', { p: pct(d.k.provinces, PROVINCES), n: PROVINCES }), toolLink({ sekme: 'capraz', satir: 'prov', sutun: 'status' }), d.k.provinces / PROVINCES) +
    tile('kSponsor', d.k.sponsors, t('kSponsorSub'), toolLink({ sekme: 'capraz', satir: 'sponsor', sutun: 'phase' })) +
    (d.k.newWeek === undefined ? '' : tile('kWeek', d.k.newWeek, t('kWeekSub', { d: date(data.weekStart) }), toolLink({ sekme: 'yeni' }, { active: false })))}</div>`;

  $('charts').innerHTML =
    card('map', t('cMap'), t('cMapSub'), () => map(d.provStudies, (c) => toolLink({ il: c })) + `<p class="note">${esc(t('mapHint'))}${d.provStudies[99] ? ` ${esc(t('kktcNote'))}` : ''}</p>`, () => dataTable(t('prov'), prov, total), 'w8') +
    card('prov', t('cTopProv'), t('cPhaseSub'), () => bars(prov.slice(0, PROVINCE_ROWS), total, 'geo'), () => dataTable(t('prov'), prov, total), 'w4') +
    card('phase', t('cPhase'), t(state.tables.has('phase') ? 'cPhaseSub' : 'cPhaseShort'), () => steps(steps6, withPhase) + (d.phase.NA ? `<p class="note"><a href="${esc(toolLink({ faz: 'NA' }))}">${esc(t('noPhase', { n: num(d.phase.NA) }))}</a> ${esc(t('noPhaseWhy'))}</p>` : ''), () => dataTable(t('phase'), phase, total), 'w5') +
    card('year', t('cYear'), t('cYearSub'), () => columns(yearSeries, data.firstYear, data.lastYear, data.provisionalFrom),
      () => dataTable(t('year'), years, 0, state.scope === 'all' ? [{ head: t('com'), key: 'com' }, { head: t('other'), key: 'other' }] : []), 'w7') +
    card('area', t('cArea'), t('cAreaSub', { n: AREA_ROWS }), () => bars(area.filter((r, i) => i < AREA_ROWS || r.v === state.area), scope.overall.k.active, 'topic'), () => dataTable(t('area'), area, scope.overall.k.active), 'w6') +
    card('sponsor', t('cSponsor'), t('cSponsorSub'), () => `<div class="class-split"><h3>${esc(t('cClass'))}</h3><p>${esc(t('cClassSub'))}</p>${split(klass)}</div>${bars(sponsors, total)}`,
      () => dataTable(t('scope'), klass, allActive) + dataTable(t('sponsor'), d.sponsor.map(([name, n]) => ({ name, n })), total), 'w6');

  const p = new URLSearchParams();
  if (state.scope === 'all') p.set('kapsam', 'tumu');
  if (state.area) p.set('alan', state.area);
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
}

function keepFocus(selector, change) {
  change();
  render();
  document.querySelector(selector)?.focus({ preventScroll: true });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.scope) keepFocus(`[data-scope="${b.dataset.scope}"]`, () => { state.scope = b.dataset.scope; });
  else if (b.dataset.area) keepFocus(`[data-area="${b.dataset.area}"]`, () => { state.area = state.area === b.dataset.area ? '' : b.dataset.area; });
  else if (b.dataset.table) keepFocus(`[data-table="${b.dataset.table}"]`, () => { const s = state.tables; if (!s.delete(b.dataset.table)) s.add(b.dataset.table); });
});
// Pointing at a province in the list lights it up on the map, and the other way round.
function markProvince(e) {
  const code = e.target.closest?.('[data-prov]')?.dataset.prov;
  for (const el of document.querySelectorAll('[data-prov]')) el.classList.toggle('lit', el.dataset.prov === code);
}
for (const type of ['pointerover', 'focusin', 'focusout']) $('charts').addEventListener(type, markProvince);
$('charts').addEventListener('pointerleave', markProvince);
$('area').addEventListener('change', (e) => { state.area = e.target.value; render(); });

setupTooltip();
setupLanguage(render);
render();
loadJson('summary.json').then((j) => { data = j; $('loading').hidden = true; $('content').hidden = false; render(); })
  .catch((err) => { console.error(err); $('loading').textContent = t('loadError'); $('loading').removeAttribute('data-t'); });
