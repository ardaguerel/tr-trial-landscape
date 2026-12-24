/** Small helpers shared by both pages: escaping, data loading, language switch, tooltip. */
import { t, date, getLang, setLang, translatePage } from './i18n.js';
import { staleDays } from '../core/age.js';
import { STALE_AFTER_DAYS } from '../settings.js';

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function loadJson(name) {
  const res = await fetch(`data/${name}`, { cache: 'no-cache' }); // revalidate, so a new snapshot shows at once
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return res.json();
}

/** Data date in the header, and a warning when the nightly update has not run for some days. */
export function showDataDate(generated) {
  const d = date(generated), n = staleDays(generated, STALE_AFTER_DAYS);
  $('snapshot').textContent = t('snapshot', { d });
  $('stale').hidden = !n;
  $('stale').textContent = n ? t('stale', { d, n }) : '';
}

/** Wires the TR/EN switch; `render` redraws the page in the new language. */
export function setupLanguage(render) {
  const apply = () => {
    for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === getLang()));
    translatePage();
  };
  for (const b of document.querySelectorAll('[data-lang]')) {
    b.addEventListener('click', () => { setLang(b.dataset.lang); apply(); render(); });
  }
  apply();
}

/** One tooltip for every element with data-tip (lines separated by "|"; the first is the value). */
export function setupTooltip() {
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  document.body.append(tip);
  const show = (el, x, y) => {
    const [head, ...rest] = el.dataset.tip.split('|');
    tip.innerHTML = `<strong>${esc(head)}</strong>${rest.map((r) => `<span>${esc(r)}</span>`).join('')}`;
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x + 14))}px`;
    tip.style.top = `${y + h + 22 > innerHeight ? y - h - 12 : y + 16}px`;
  };
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (el) show(el, e.clientX, e.clientY); else tip.hidden = true;
  });
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (!el || !el.matches(':focus-visible')) return;
    const r = el.getBoundingClientRect();
    show(el, r.left + Math.min(r.width, 160) / 2, r.bottom - 8);
  });
  document.addEventListener('focusout', () => { tip.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tip.hidden = true; });
}
