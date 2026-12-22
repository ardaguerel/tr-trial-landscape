/** Overview page: draws data/summary.json. */
import { $, esc, loadJson, setupLanguage, setupTooltip } from './common.js';
import { t, num, date, label, getLang } from './i18n.js';
import { bars, donut, columns, map, dataTable } from './charts.js';
import { orderValues } from '../core/query.js';
import { AREAS } from '../core/areas.js';

let data = null;
const url = new URLSearchParams(location.search);
const state = { scope: url.get('kapsam') === 'tumu' ? 'all' : 'commercial', area: url.get('alan') || '', tables: new Set() };
const TOP = 12;
// Slots follow the drawing order, so neighbours on the ring stay distinguishable for colour-blind readers.
const STATUS_SLOT = { RECRUITING: 1, NOT_YET_RECRUITING: 2, ENROLLING_BY_INVITATION: 3, ACTIVE_NOT_RECRUITING: 4 };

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
  $('snapshot').textContent = t('snapshot', { d: date(data.generated) });
  for (const b of document.querySelectorAll('[data-scope]')) b.setAttribute('aria-pressed', String(b.dataset.scope === state.scope));
  $('area').innerHTML = `<option value="">${esc(t('allAreas'))}</option>` + AREAS.filter((a) => scope.byArea[a.code])
    .map((a) => `<option value="${a.code}"${a.code === state.area ? ' selected' : ''}>${esc(a[getLang()])}</option>`).join('');

  const tile = (k, n, sub, href, cls = '') => `<a class="tile ${cls}" href="${esc(href)}"><span class="tile-l">${esc(t(k))}</span><span class="tile-n">${num(n)}</span><span class="tile-s">${esc(sub)}</span></a>`;
  $('tiles').innerHTML =
    tile('kActive', total, t('kActiveSub'), toolLink({}), 'hero') +
    tile('kRecruit', d.k.recruitingTR, t('kRecruitSub'), toolLink({ durum: 'RECRUITING' })) +
    tile('kSponsor', d.k.sponsors, t('kSponsorSub'), toolLink({ sekme: 'capraz', satir: 'sponsor', sutun: 'phase' })) +
    tile('kProv', d.k.provinces, t('kProvSub'), toolLink({ sekme: 'capraz', satir: 'prov', sutun: 'status' })) +
    (d.k.newWeek === undefined ? '' : tile('kWeek', d.k.newWeek, t('kWeekSub', { d: date(data.weekStart) }), toolLink({ sekme: 'yeni' }, { active: false })));

  const rowsOf = (dim, obj, param) => {
    const m = new Map(Object.entries(obj));
    return orderValues(dim, m).map((v) => ({ v, name: label(dim, v), n: m.get(v), href: param ? toolLink({ [param]: v }) : undefined }));
  };
  const prov = rowsOf('prov', d.provStudies, 'il').filter((r) => +r.v > 0 && +r.v < 99);
  const phase = rowsOf('phase', d.phase, 'faz');
  const status = rowsOf('status', d.status, 'durum').map((r) => ({ ...r, slot: STATUS_SLOT[r.v] }));
  const area = rowsOf('area', scope.overall.area).map((r) => ({ ...r, attrs: `data-area="${r.v}" aria-pressed="${r.v === state.area}"`, on: !state.area || r.v === state.area }));
  const sponsors = d.sponsor.slice(0, TOP).map(([name, n]) => ({ name, n, href: toolLink({ destekleyici: name }) }));
  const years = Object.entries(d.year).map(([y, n]) => ({ name: y, n })).reverse();
  const cls = (state.area ? data.scopes.all.byArea[state.area] : data.scopes.all.overall)?.sponsorClass || {};
  const allActive = Object.values(cls).reduce((a, b) => a + b, 0);
  const klass = [{ name: t('com'), n: cls.INDUSTRY || 0, slot: 1 }, { name: t('other'), n: allActive - (cls.INDUSTRY || 0), slot: 2 }];

  $('charts').innerHTML =
    card('map', t('cMap'), t('cMapSub'), () => map(d.provStudies, (c) => toolLink({ il: c })) + `<p class="note">${esc(t('mapHint'))}${d.provStudies[99] ? ` ${esc(t('kktcNote'))}` : ''}</p>`, () => dataTable(t('prov'), prov, total), 'w8') +
    card('prov', t('cTopProv'), t('cPhaseSub'), () => bars(prov.slice(0, 10), total), () => dataTable(t('prov'), prov, total), 'w4') +
    card('phase', t('cPhase'), t('cPhaseSub'), () => bars(phase, total), () => dataTable(t('phase'), phase, total), 'w4') +
    card('status', t('cStatus'), t('cStatusSub'), () => donut(status, t('studies')), () => dataTable(t('status'), status, total), 'w4') +
    card('class', t('cClass'), t('cClassSub'), () => donut(klass, t('studies')), () => dataTable(t('scope'), klass, allActive), 'w4') +
    card('area', t('cArea'), t('cAreaSub', { n: TOP }), () => bars(area.filter((r, i) => i < TOP || r.v === state.area), scope.overall.k.active), () => dataTable(t('area'), area, scope.overall.k.active), 'w6') +
    card('sponsor', t('cSponsor'), t('cSponsorSub'), () => bars(sponsors, total), () => dataTable(t('sponsor'), d.sponsor.map(([name, n]) => ({ name, n })), total), 'w6') +
    card('year', t('cYear'), t('cYearSub'), () => columns(d.year, data.firstYear, data.lastYear, data.provisionalFrom), () => dataTable(t('year'), years), 'w12');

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
$('area').addEventListener('change', (e) => { state.area = e.target.value; render(); });

setupTooltip();
setupLanguage(render);
render();
loadJson('summary.json').then((j) => { data = j; $('loading').hidden = true; $('content').hidden = false; render(); })
  .catch((err) => { console.error(err); $('loading').textContent = t('loadError'); $('loading').removeAttribute('data-t'); });
