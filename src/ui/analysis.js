/** Analysis page: filters, tables and export on top of core/query.js. */
import { $, esc, loadJson, setupLanguage, setupTooltip } from './common.js';
import { t, num, pct, date, label } from './i18n.js';
import { bars } from './charts.js';
import { toCsv, toXlsx, download } from './export.js';
import { fold, parseKeywords, isEmptyKeywords } from '../core/text.js';
import { ACTIVE } from '../core/transform.js';
import { runQuery, facet, totals, hiddenGenericSites, crossTab, siteList, orderValues, emptyQuery, toParams, fromParams, isAllActive,
  VALUES, LIST_KEYS } from '../core/query.js';
import { recentChanges } from '../core/changes.js';

const PAGE = 50, CROSS_ROWS = 30, CROSS_COLS = 12, FACET_MAX = 60;
const TABS = { calismalar: 'tabList', merkezler: 'tabSites', capraz: 'tabCross', yeni: 'tabNew' };
const DIMS = ['sponsor', 'area', 'phase', 'status', 'prov', 'year', 'type', 'iv'];
const DIM_LABEL = { sponsor: 'sponsor', area: 'area', phase: 'phase', status: 'status', prov: 'prov', year: 'year', type: 'type', iv: 'iv' };
const NCT = (id) => `https://clinicaltrials.gov/study/${id}`;

const provList = (hits) => [...new Set(hits.map((l) => l.p))].map((p) => label('prov', p));
const COLS = {
  study: { l: 'colStudy', get: (r) => r.s.a || r.s.t, fixed: true,
    html: (r) => `<button type="button" class="study" data-open="${r.s.id}" aria-expanded="${view.open.has(r.s.id)}"><b>${esc(r.s.a || r.s.t)}</b>${r.s.a ? `<span>${esc(r.s.t)}</span>` : ''}</button><small><a href="${NCT(r.s.id)}" target="_blank" rel="noopener">${r.s.id}</a>${r.s.o && r.s.o !== r.s.a ? ` · ${esc(r.s.o)}` : ''}</small>` },
  sponsor: { l: 'sponsor', get: (r) => r.s.sp },
  phase: { l: 'phase', get: (r) => VALUES.phase(r.s)[0], html: (r) => esc(label('phase', VALUES.phase(r.s)[0])), cls: 'nw' },
  status: { l: 'status', get: (r) => label('status', r.s.ts), html: (r) => statusHtml(r.s.ts) },
  area: { l: 'area', get: (r) => r.s.ta.map((a) => label('area', a)).join(', ') },
  sites: { l: 'colSites', get: (r) => r.hits.length, desc: true, html: (r) => (r.hits.length < r.s.L.length ? t('of', { a: num(r.hits.length), b: num(r.s.L.length) }) : num(r.hits.length)), cls: 'n nw' },
  prov: { l: 'colProv', get: (r) => provList(r.hits).join(', '), html: (r) => { const p = provList(r.hits); return esc(p.slice(0, 4).join(', ')) + (p.length > 4 ? ` <span class="muted">+${p.length - 4}</span>` : ''); } },
  start: { l: 'colStart', get: (r) => r.s.sd || '', desc: true, html: (r) => date(r.s.sd), cls: 'nw' },
  pc: { l: 'colPc', get: (r) => r.s.pc || '', desc: true, html: (r) => date(r.s.pc), cls: 'nw', off: true },
  n: { l: 'colN', get: (r) => r.s.n ?? -1, desc: true, html: (r) => (r.s.n == null ? '–' : num(r.s.n)), cls: 'n nw', off: true },
  type: { l: 'colType', get: (r) => label('type', r.s.ty), off: true },
  iv: { l: 'colIv', get: (r) => (r.s.in || r.s.iv.map((v) => label('iv', v))).join(', '), off: true },
  cond: { l: 'colCond', get: (r) => r.s.cn.join(', '), off: true },
  fp: { l: 'colFp', get: (r) => r.s.fp || '', desc: true, html: (r) => date(r.s.fp), cls: 'nw', off: true },
  lu: { l: 'colLu', get: (r) => r.s.lu || '', desc: true, html: (r) => date(r.s.lu), cls: 'nw', off: true }
};

const params = new URLSearchParams(location.search);
let q = fromParams(params);
const view = {
  tab: TABS[params.get('sekme')] ? params.get('sekme') : 'calismalar',
  row: DIMS.includes(params.get('satir')) ? params.get('satir') : 'sponsor', col: DIMS.includes(params.get('sutun')) ? params.get('sutun') : 'phase',
  days: [7, 30, 60].includes(+params.get('gun')) ? +params.get('gun') : 7,
  sort: 'start', dir: -1, page: 0, open: new Set(), cols: loadCols()
};
const store = { industry: null, all: null, log: null, generated: null };
let results = [], popup = null, runId = 0;

function loadCols() {
  try { const c = JSON.parse(localStorage.getItem('ttl.cols')); if (Array.isArray(c)) return Object.keys(COLS).filter((k) => COLS[k].fixed || c.includes(k)); } catch { /* default */ }
  return Object.keys(COLS).filter((k) => !COLS[k].off);
}

function statusHtml(s) {
  const cls = s === 'RECRUITING' ? 'go' : ACTIVE.has(s) ? 'on' : 'off';
  return `<span class="st ${cls}"><i aria-hidden="true"></i>${esc(label('status', s))}</span>`;
}

/** Industry studies come in a small file; everything else loads the full one, once. */
async function studiesFor(scope) {
  if (store.all) return store.all;
  if (scope === 'com') {
    if (!store.industry) { const j = await loadJson('industry.json'); store.industry = j.studies; store.generated = j.generated; }
    return store.industry;
  }
  const j = await loadJson('studies.json');
  store.all = j.studies; store.generated = j.generated;
  return store.all;
}

async function update({ keepPage = false } = {}) {
  const id = ++runId;
  if (!keepPage) { view.page = 0; view.open.clear(); }
  $('loading').hidden = !!(store.all || (q.scope === 'com' && store.industry));
  try {
    const list = await studiesFor(q.scope);
    if (id !== runId) return; // a newer filter change took over
    if (!store.log) store.log = await loadJson('changes.json').catch(() => ({ events: [] }));
    if (id !== runId) return;
    results = runQuery(list, q);
    $('loading').hidden = true;
    $('content').hidden = false;
    draw(list);
  } catch (err) {
    console.error(err);
    $('loading').hidden = false;
    $('loading').textContent = t('loadError');
  }
}

function draw(list) {
  $('snapshot').textContent = t('snapshot', { d: date(store.generated) });
  drawFilters();
  const k = totals(results);
  $('summary').innerHTML = [['sumStudies', k.studies], ['sumRecruit', k.recruiting], ['sumSites', k.sites], ['sumSponsors', k.sponsors], ['sumProv', k.provinces]]
    .map(([l, n]) => `<span><b>${num(n)}</b> ${esc(t(l))}</span>`).join('');
  const hidden = isEmptyKeywords(parseKeywords(q.site)) ? 0 : hiddenGenericSites(list, q);
  $('generic').hidden = !hidden;
  if (hidden) $('generic').textContent = t('genericNote', { n: num(hidden) });
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', String(b.dataset.tab === view.tab));
  $('panel').setAttribute('aria-labelledby', `tab-${view.tab}`);
  ({ calismalar: drawList, merkezler: drawSites, capraz: drawCross, yeni: drawNew })[view.tab]();
  syncAddress();
}

function address() {
  const p = toParams(q);
  if (view.tab !== 'calismalar') p.set('sekme', view.tab);
  if (view.tab === 'capraz') { p.set('satir', view.row); p.set('sutun', view.col); }
  if (view.tab === 'yeni' && view.days !== 7) p.set('gun', view.days);
  return p;
}
function syncAddress() {
  const p = address();
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
}

// ---------- filters ----------
function drawFilters() {
  for (const b of document.querySelectorAll('[data-scope]')) b.setAttribute('aria-pressed', String(b.dataset.scope === q.scope));
  for (const b of document.querySelectorAll('[data-filter]')) {
    const k = b.dataset.filter, n = k === 'more' ? +!!(q.y1 || q.y2) + +(q.n1 != null || q.n2 != null) : q[k].length;
    b.innerHTML = `${esc(t(k))}${n ? ` <em>${n}</em>` : ''}`;
    b.classList.toggle('set', n > 0);
  }
  const chips = [];
  const chip = (text, key, v) => chips.push(`<button type="button" class="chip" data-chip="${key}" data-v="${esc(v ?? '')}" title="${esc(t('remove'))}">${esc(text)}<i aria-hidden="true">×</i></button>`);
  if (q.site.trim()) chip(`${t('siteKw')}: ${q.site.trim()}`, 'site');
  if (q.text.trim()) chip(q.text.trim(), 'text');
  const allActive = isAllActive(q.status);
  if (allActive) chip(t('activeChip'), 'status', 'aktif');
  for (const k of LIST_KEYS) if (k !== 'status' || !allActive) for (const v of q[k]) chip(label(k, v), k, v);
  if (q.y1 || q.y2) chip(`${t('startYear')}: ${q.y1 || '…'}–${q.y2 || '…'}`, 'year');
  if (q.n1 != null || q.n2 != null) chip(`${t('enroll')}: ${q.n1 ?? '…'}–${q.n2 ?? '…'}`, 'n');
  $('chips').innerHTML = chips.length ? `${chips.join('')}<button type="button" class="ghost" id="clearAll">${esc(t('clearAll'))}</button>` : '';
}

function clearPart(key, v) {
  if (key === 'site' || key === 'text') { q[key] = ''; $(key).value = ''; }
  else if (key === 'year') q.y1 = q.y2 = null;
  else if (key === 'n') q.n1 = q.n2 = null;
  else q[key] = v === 'aktif' ? [] : q[key].filter((x) => x !== v);
}

function openPopup(button, key) {
  closePopup();
  const el = document.createElement('div');
  el.className = 'pop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', key === 'columns' ? t('columns') : t(key));
  button.after(el);
  button.setAttribute('aria-expanded', 'true');
  popup = { el, button, key };
  if (key === 'columns') fillColumns(el); else if (key === 'more') fillRanges(el); else fillFacet(el, key);
  if (button.getBoundingClientRect().left + el.offsetWidth > document.documentElement.clientWidth - 12) el.classList.add('right');
  if (el.getBoundingClientRect().left < 8) el.classList.add('full');
  el.querySelector('input,button')?.focus({ preventScroll: true });
}
function closePopup(refocus) {
  if (!popup) return;
  popup.el.remove();
  popup.button.setAttribute('aria-expanded', 'false');
  if (refocus) popup.button.focus();
  popup = null;
}

function fillFacet(el, key) {
  const counts = facet(store.all || store.industry, q, key);
  const byText = new Map([...counts].map(([v, n]) => [String(v), n]));
  for (const v of q[key]) if (!byText.has(v)) byText.set(v, 0);
  const options = orderValues(key, byText);
  const long = options.length > 12;
  el.innerHTML = `${long ? `<input type="search" class="pop-s" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}">` : ''}<div class="opts"></div>
    <div class="pop-f">${key === 'status' ? `<button type="button" class="ghost" data-act="active">${esc(t('activeAll'))}</button>` : '<span></span>'}<button type="button" class="ghost" data-act="clear">${esc(t('clear'))}</button></div>`;
  const box = el.querySelector('.opts');
  const fill = () => {
    const f = fold(el.querySelector('.pop-s')?.value || '');
    // Chosen options first, so they are always in sight.
    const hit = options.filter((v) => fold(label(key, v)).includes(f)).sort((a, b) => q[key].includes(b) - q[key].includes(a));
    box.innerHTML = hit.slice(0, FACET_MAX).map((v) => `<label><input type="checkbox" value="${esc(v)}"${q[key].includes(v) ? ' checked' : ''}><span>${esc(label(key, v))}</span><em>${num(byText.get(v))}</em></label>`).join('')
      + (hit.length > FACET_MAX ? `<p class="muted">${esc(t('shown', { n: num(hit.length - FACET_MAX) }))}</p>` : '') || `<p class="muted">${esc(t('noMatch'))}</p>`;
  };
  fill();
  el.querySelector('.pop-s')?.addEventListener('input', fill);
  box.addEventListener('change', (e) => {
    const v = e.target.value;
    q[key] = e.target.checked ? [...q[key], v] : q[key].filter((x) => x !== v);
    update();
  });
  el.addEventListener('click', (e) => {
    const act = e.target.dataset.act;
    if (!act) return;
    q[key] = act === 'active' ? [...ACTIVE] : [];
    fill();
    update();
  });
}

function fillRanges(el) {
  const field = (k, l) => `<input type="number" min="0" data-k="${k}" value="${q[k] ?? ''}" placeholder="${esc(t(l))}" aria-label="${esc(`${t(k[0] === 'y' ? 'startYear' : 'enroll')}, ${t(l)}`)}">`;
  el.innerHTML = `<fieldset><legend>${esc(t('startYear'))}</legend>${field('y1', 'min')}<span>–</span>${field('y2', 'max')}</fieldset>
    <fieldset><legend>${esc(t('enroll'))}</legend>${field('n1', 'min')}<span>–</span>${field('n2', 'max')}</fieldset>`;
  let timer;
  el.addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const k = e.target.dataset.k, v = e.target.value === '' ? null : Math.max(0, Math.floor(+e.target.value));
      if (k[0] === 'y' && v !== null && v < 1900) return; // still typing the year
      q[k] = v;
      update();
    }, 350);
  });
}

function fillColumns(el) {
  el.innerHTML = `<div class="opts">${Object.entries(COLS).filter(([, c]) => !c.fixed).map(([k, c]) => `<label><input type="checkbox" value="${k}"${view.cols.includes(k) ? ' checked' : ''}><span>${esc(t(c.l))}</span></label>`).join('')}</div>`;
  el.addEventListener('change', (e) => {
    const on = new Set(view.cols);
    if (e.target.checked) on.add(e.target.value); else on.delete(e.target.value);
    view.cols = Object.keys(COLS).filter((k) => on.has(k));
    try { localStorage.setItem('ttl.cols', JSON.stringify(view.cols)); } catch { /* storage blocked */ }
    closePopup();
    drawList();
  });
}

// ---------- tabs ----------
function sorted() {
  const c = COLS[view.sort], loc = document.documentElement.lang;
  const val = new Map(results.map((r) => [r, c.get(r)]));
  return [...results].sort((a, b) => {
    const x = val.get(a), y = val.get(b);
    if (x === y) return a.s.id < b.s.id ? 1 : -1;
    if (x === '' || x === -1) return 1; // missing values last, whichever direction
    if (y === '' || y === -1) return -1;
    return view.dir * (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), loc));
  });
}

function detail(r) {
  const { s, hits } = r, hit = new Set(hits);
  const facts = [['colCond', s.cn.join(', ')], ['colIv', (s.in || []).join(', ') || s.iv.map((v) => label('iv', v)).join(', ')], ['colOrg', s.o], ['colType', label('type', s.ty)], ['colOverall', label('status', s.st)],
    ['colStart', date(s.sd)], ['colPc', date(s.pc)], ['colN', s.n == null ? '' : `${num(s.n)}${s.ne ? ` (${t('estimated')})` : ''}`], ['colFp', date(s.fp)], ['colLu', date(s.lu)]].filter(([, v]) => v && v !== '–');
  const sites = [...s.L].sort((a, b) => hit.has(b) - hit.has(a) || label('prov', a.p).localeCompare(label('prov', b.p), 'tr') || a.f.localeCompare(b.f));
  return `<div class="detail"><div><dl>${facts.map(([k, v]) => `<dt>${esc(t(k))}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <p><a href="${NCT(s.id)}" target="_blank" rel="noopener">${esc(t('openCt'))}</a>${s.r ? ` · ${esc(t('results'))}` : ''}</p></div>
    <div><h3>${esc(t('sitesIn'))} (${num(s.L.length)}${hits.length < s.L.length ? `, ${num(hits.length)} ${esc(t('matched'))}` : ''})</h3>
    <ul class="sites">${sites.map((l) => `<li class="${hits.length < s.L.length && hit.has(l) ? 'hit' : ''}"><span>${esc(l.f || '–')}</span><span>${esc(label('prov', l.p))}</span><span>${l.s ? esc(label('status', l.s)) : ''}</span></li>`).join('')}</ul></div></div>`;
}

function drawList() {
  if (!results.length) { $('panel').innerHTML = `<p class="empty">${esc(t('empty'))}</p>`; return; }
  const cols = view.cols.map((k) => [k, COLS[k]]), all = sorted();
  view.page = Math.min(view.page, Math.floor((all.length - 1) / PAGE));
  const from = view.page * PAGE, rows = all.slice(from, from + PAGE);
  $('panel').innerHTML = `<div class="tbl-scroll"><table class="data list"><thead><tr>${cols.map(([k, c]) => `<th class="${c.cls || ''}" aria-sort="${view.sort === k ? (view.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${k}">${esc(t(c.l))}</button></th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${cols.map(([k, c]) => `<td class="${c.cls || ''} c-${k}">${c.html ? c.html(r) : esc(c.get(r))}</td>`).join('')}</tr>${view.open.has(r.s.id) ? `<tr class="open"><td colspan="${cols.length}">${detail(r)}</td></tr>` : ''}`).join('')}</tbody></table></div>
    <div class="pager"><button type="button" class="btn" data-page="-1"${from ? '' : ' disabled'}>${esc(t('prev'))}</button><span>${esc(t('page', { a: num(from + 1), b: num(from + rows.length), n: num(all.length) }))}</span><button type="button" class="btn" data-page="1"${from + PAGE < all.length ? '' : ' disabled'}>${esc(t('next'))}</button></div>`;
}

function drawSites() {
  const { rows, generic } = siteList(results);
  const prov = new Map();
  for (const { hits } of results) for (const l of hits) prov.set(String(l.p), (prov.get(String(l.p)) || 0) + 1);
  const k = totals(results);
  const top = orderValues('prov', prov).slice(0, 10).map((v) => ({ name: label('prov', v), n: prov.get(v) }));
  if (!results.length) { $('panel').innerHTML = `<p class="empty">${esc(t('empty'))}</p>`; return; }
  const pages = Math.max(0, Math.ceil(rows.length / PAGE) - 1);
  view.page = Math.min(view.page, pages);
  const from = view.page * PAGE, part = rows.slice(from, from + PAGE);
  $('panel').innerHTML = `<p class="note">${esc(t('siteNote'))}${generic ? ` ${esc(t('siteGeneric', { n: num(generic) }))}` : ''}</p>
    <div class="split"><div><div class="tbl-scroll"><table class="data"><thead><tr><th>${esc(t('colSite'))}</th><th>${esc(t('prov'))}</th><th class="n">${esc(t('colStudies'))}</th><th class="n">${esc(t('colActive'))}</th><th class="n">${esc(t('colRec'))}</th></tr></thead>
    <tbody>${part.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(label('prov', r.p))}</td><td class="n">${num(r.studies)}</td><td class="n">${num(r.active)}</td><td class="n">${num(r.recruiting)}</td></tr>`).join('')}</tbody></table></div>
    ${rows.length > PAGE ? `<div class="pager"><button type="button" class="btn" data-page="-1"${from ? '' : ' disabled'}>${esc(t('prev'))}</button><span>${esc(t('page', { a: num(from + 1), b: num(from + part.length), n: num(rows.length) }))}</span><button type="button" class="btn" data-page="1"${view.page < pages ? '' : ' disabled'}>${esc(t('next'))}</button></div>` : ''}</div>
    <aside><h3>${esc(t('byProv'))}</h3><div class="plain-bars">${bars(top, k.sites).replaceAll(` ${t('studies')}|`, '|')}</div></aside></div>`;
}

function drawCross() {
  const select = (id, l, v) => `<label class="sel"><span>${esc(t(l))}</span><select id="${id}">${DIMS.map((d) => `<option value="${d}"${d === v ? ' selected' : ''}>${esc(t(DIM_LABEL[d]))}</option>`).join('')}</select></label>`;
  const x = crossTab(results, view.row, view.col);
  const rows = x.rows.slice(0, CROSS_ROWS), cols = x.cols.slice(0, CROSS_COLS);
  let max = 0;
  for (const r of rows) for (const c of cols) max = Math.max(max, x.get(r, c));
  const heat = (n) => (n ? Math.max(1, Math.ceil((6 * Math.sqrt(n)) / Math.sqrt(max))) : 0);
  $('panel').innerHTML = `<div class="controls">${select('rowDim', 'rowDim', view.row)}<button type="button" class="btn" id="swap">⇄ ${esc(t('swap'))}</button>${select('colDim', 'colDim', view.col)}</div>
    ${results.length ? `<div class="tbl-scroll"><table class="data cross"><thead><tr><th>${esc(t(DIM_LABEL[view.row]))}</th><th class="n">${esc(t('total'))}</th>${cols.map((c) => `<th class="n">${esc(label(view.col, c))}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${esc(label(view.row, r))}</th><td class="n"><b>${num(x.rowN.get(r))}</b></td>${cols.map((c) => { const n = x.get(r, c); return `<td class="n h${heat(n)}">${n ? num(n) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">${esc(t('total'))}</th><td class="n"><b>${num(x.total)}</b></td>${cols.map((c) => `<td class="n">${num(x.colN.get(c))}</td>`).join('')}</tr></tfoot></table></div>
    <p class="note">${esc(t('crossNote', { n: num(x.total) }))}${rows.length < x.rows.length || cols.length < x.cols.length ? ` ${esc(t('cut', { r: num(rows.length), c: num(cols.length) }))}` : ''}</p>` : `<p class="empty">${esc(t('empty'))}</p>`}`;
}

const KIND = { new: 'kNew', tr: 'kTr', status: 'kStatus', sites: 'kSites', gone: 'kGone' };
/** Changes that match the filters. Studies without a Turkish site left can only be matched by scope and when no other filter is set. */
function changeRows() {
  const match = new Map(results.map((r) => [r.s.id, r]));
  const only = { ...q, scope: 'com' }, bare = !toParams(only).size;
  const inScope = (e) => q.scope === 'all' || (e.sc === 'INDUSTRY') === (q.scope === 'com');
  return recentChanges(results.map((r) => r.s), store.log, store.generated, view.days)
    .filter((e) => (e.k === 'gone' ? bare && inScope(e) : match.has(e.id)))
    .map((e) => ({ ...e, title: e.s ? (e.s.a ? `${e.s.a}: ${e.s.t}` : e.s.t) : e.t, sponsor: e.s ? e.s.sp : e.sp }));
}
function changeText(e) {
  if (e.k === 'status') return `${label('status', e.a)} → ${label('status', e.b)}`;
  if (e.k === 'sites') return `${num(e.a)} → ${t('nSites', { n: num(e.b) })}`;
  if (e.k === 'tr' || e.k === 'new') return e.s ? `${label('status', e.s.ts)} · ${t('nSites', { n: num(e.s.L.length) })}` : '';
  return '';
}
function drawNew() {
  const rows = changeRows(), counts = {};
  for (const e of rows) counts[e.k] = (counts[e.k] || 0) + 1;
  const since = store.log?.since && store.log.since < store.log.through;
  $('panel').innerHTML = `<div class="controls"><div class="seg" role="group" aria-label="${esc(t('period'))}">${[7, 30, 60].map((n) => `<button type="button" data-days="${n}" aria-pressed="${n === view.days}">${esc(t('days', { n }))}</button>`).join('')}</div>
    <p class="kinds">${Object.keys(KIND).filter((k) => counts[k]).map((k) => `<span><b>${num(counts[k])}</b> ${esc(t(KIND[k]))}</span>`).join('')}</p></div>
    ${rows.length ? `<div class="tbl-scroll"><table class="data"><thead><tr><th>${esc(t('colDate'))}</th><th>${esc(t('colChange'))}</th><th>${esc(t('colStudy'))}</th><th>${esc(t('sponsor'))}</th></tr></thead>
    <tbody>${rows.slice(0, 300).map((e) => `<tr><td class="nw">${date(e.d)}</td><td><b class="kind">${esc(t(KIND[e.k]))}</b><small>${esc(changeText(e))}</small></td><td>${esc(e.title)}<small><a href="${NCT(e.id)}" target="_blank" rel="noopener">${e.id}</a></small></td><td>${esc(e.sponsor)}</td></tr>`).join('')}</tbody></table></div>${rows.length > 300 ? `<p class="note">${esc(t('page', { a: 1, b: 300, n: num(rows.length) }))}</p>` : ''}` : `<p class="empty">${esc(t('newEmpty'))}</p>`}
    <p class="note">${esc(since ? t('logNote', { d: date(store.log.since) }) : t('logNone'))}</p>`;
}

// ---------- export ----------
function exportTables() {
  if (view.tab === 'merkezler') {
    return [{ name: t('tabSites'), rows: [[t('colSite'), t('prov'), t('colStudies'), t('colActive'), t('colRec')], ...siteList(results).rows.map((r) => [r.name, label('prov', r.p), r.studies, r.active, r.recruiting])] }];
  }
  if (view.tab === 'capraz') {
    const x = crossTab(results, view.row, view.col);
    return [{ name: t('tabCross'), rows: [[t(DIM_LABEL[view.row]), t('total'), ...x.cols.map((c) => label(view.col, c))], ...x.rows.map((r) => [label(view.row, r), x.rowN.get(r), ...x.cols.map((c) => x.get(r, c))]),
      [t('total'), x.total, ...x.cols.map((c) => x.colN.get(c))]] }];
  }
  if (view.tab === 'yeni') {
    return [{ name: t('tabNew'), rows: [[t('colDate'), t('colChange'), t('details'), t('colNct'), t('colTitle'), t('sponsor')], ...changeRows().map((e) => [e.d, t(KIND[e.k]), changeText(e), e.id, e.title, e.sponsor])] }];
  }
  const list = sorted();
  return [
    { name: t('tabList'), rows: [['colNct', 'colOrg', 'colAcr', 'colTitle', 'sponsor', 'phase', 'status', 'colOverall', 'colType', 'area', 'colCond', 'colIv', 'colStart', 'colPc', 'colN', 'colFp', 'colLu', 'colSites', 'colProv'].map((k) => t(k)),
      ...list.map(({ s, hits }) => [s.id, s.o || '', s.a || '', s.t, s.sp, label('phase', VALUES.phase(s)[0]), label('status', s.ts), label('status', s.st), label('type', s.ty), s.ta.map((a) => label('area', a)).join(', '), s.cn.join('; '),
        (s.in || []).join('; '), s.sd || '', s.pc || '', s.n ?? '', s.fp || '', s.lu || '', hits.length, provList(hits).join(', ')])] },
    { name: t('tabSites'), rows: [['colNct', 'colSite', 'colCity', 'prov', 'colSiteStatus', 'colGeneric', 'sponsor', 'status'].map((k) => t(k)),
      ...list.flatMap(({ s, hits }) => hits.map((l) => [s.id, l.f, l.c, label('prov', l.p), l.s ? label('status', l.s) : '', l.x ? t('yes') : '', s.sp, label('status', s.ts)]))] }
  ];
}
function querySheet() {
  const scope = [t('scope'), t({ com: 'com', other: 'other', all: 'all' }[q.scope])];
  const f = [];
  if (q.site.trim()) f.push([t('siteKw'), q.site.trim()]);
  if (q.text.trim()) f.push([t('textKw'), q.text.trim()]);
  for (const k of LIST_KEYS) if (q[k].length) f.push([t(k), q[k].map((v) => label(k, v)).join('; ')]);
  if (q.y1 || q.y2) f.push([t('startYear'), `${q.y1 || '…'}–${q.y2 || '…'}`]);
  if (q.n1 != null || q.n2 != null) f.push([t('enroll'), `${q.n1 ?? '…'}–${q.n2 ?? '…'}`]);
  return { name: t('sheetQuery'), plain: true, rows: [[t('qDate'), store.generated], [t('qSource'), 'ClinicalTrials.gov'], [t('qLink'), location.href], scope,
    ...(f.length ? f : [[t('qFilters'), t('noFilter')]]), [t('qNote'), $('generic').hidden ? t('coverage') : `${t('coverage')} ${$('generic').textContent}`]] };
}
async function exportAs(kind, button) {
  const name = `tr-trials_${view.tab}_${store.generated}`, old = button.textContent;
  button.disabled = true;
  button.textContent = t('exporting');
  await new Promise((r) => setTimeout(r, 30)); // let the label show before the heavy work
  try {
    const sheets = exportTables();
    if (kind === 'csv') download(`${name}.csv`, new Blob([toCsv(sheets[0].rows)], { type: 'text/csv;charset=utf-8' }));
    else download(`${name}.xlsx`, await toXlsx([...sheets, querySheet()]));
  } finally {
    button.disabled = false;
    button.textContent = old;
  }
}

// ---------- events ----------
let typing;
for (const k of ['site', 'text']) {
  $(k).value = q[k];
  $(k).addEventListener('input', (e) => { clearTimeout(typing); typing = setTimeout(() => { q[k] = e.target.value; update(); }, 250); });
}
document.addEventListener('click', (e) => {
  if (popup && !popup.el.contains(e.target) && !popup.button.contains(e.target)) closePopup();
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.scope) { q.scope = d.scope; update(); }
  else if (d.filter) { if (popup?.button === b) closePopup(); else openPopup(b, d.filter); }
  else if (b.id === 'columns') { if (popup?.button === b) closePopup(); else openPopup(b, 'columns'); }
  else if (d.chip) { clearPart(d.chip, d.v); update(); }
  else if (b.id === 'clearAll') { q = { ...emptyQuery(), scope: q.scope }; $('site').value = $('text').value = ''; update(); }
  else if (d.tab) selectTab(d.tab);
  else if (d.sort) { if (view.sort === d.sort) view.dir *= -1; else { view.sort = d.sort; view.dir = COLS[d.sort].desc ? -1 : 1; } view.page = 0; drawList(); document.querySelector(`[data-sort="${d.sort}"]`).focus({ preventScroll: true }); }
  else if (d.page) { view.page += +d.page; if (view.tab === 'merkezler') drawSites(); else drawList(); $('tabs').scrollIntoView({ block: 'start' }); }
  else if (d.open) { if (!view.open.delete(d.open)) view.open.add(d.open); drawList(); document.querySelector(`[data-open="${d.open}"]`).focus({ preventScroll: true }); }
  else if (d.days) { view.days = +d.days; drawNew(); syncAddress(); document.querySelector(`[data-days="${d.days}"]`).focus({ preventScroll: true }); }
  else if (b.id === 'swap') { [view.row, view.col] = [view.col, view.row]; drawCross(); syncAddress(); $('swap').focus({ preventScroll: true }); }
  else if (b.id === 'csv' || b.id === 'xlsx') exportAs(b.id, b);
  else if (b.id === 'copy') navigator.clipboard.writeText(location.href).then(() => { b.textContent = t('copied'); setTimeout(() => { b.textContent = t('copy'); }, 1600); });
});
function selectTab(tab) {
  view.tab = tab;
  view.page = 0;
  $('columns').hidden = tab !== 'calismalar';
  draw(store.all || store.industry);
}
document.addEventListener('change', (e) => {
  if (e.target.id !== 'rowDim' && e.target.id !== 'colDim') return;
  view[e.target.id === 'rowDim' ? 'row' : 'col'] = e.target.value;
  drawCross();
  syncAddress();
  $(e.target.id).focus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePopup(true);
  if (e.target.dataset?.tab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const all = Object.keys(TABS), i = (all.indexOf(e.target.dataset.tab) + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length;
    selectTab(all[i]);
    $(`tab-${all[i]}`).focus();
  }
});

function renderStatic() {
  closePopup();
  document.title = `${t('toolTitle')} · ${t('site')}`;
  document.querySelector('meta[name="description"]').content = t('metaTool');
  $('helpList').innerHTML = t('helpItems').map((x) => `<li>${x}</li>`).join('');
  $('columns').hidden = view.tab !== 'calismalar';
  if (store.all || store.industry) draw(store.all || store.industry); else drawFilters();
}
setupTooltip();
setupLanguage(renderStatic);
renderStatic();
update();
