/**
 * themes.js — theme identity (`night`) and customizable display size variables.
 *
 * `night` is the sole theme; its palette lives directly in old-reddit.css's
 * `html.shd-active` block. themes.css keeps only `--shd-blank` so the
 * pre-render blackout matches before .shd-active is added.
 *
 * Display sizes (titleSize, bodySize, thumbSize, rowGap, sidebarWidth) are
 * applied as CSS custom properties on <html> so resizing repaints live without
 * tearing down or re-rendering the page, and cached in localStorage so
 * early-gate.js can restore them before first paint.
 */
globalThis.SHD = globalThis.SHD || {};

SHD.theme = (() => {
  const ATTR = 'data-shd-theme';
  const SIZE_CACHE_KEY = 'shd:sizes';
  const DEFAULT = 'night';

  const LIST = [
    { id: 'night', label: 'night',
      note: 'dark, low contrast — easy at 2am' }
  ];

  const ids = LIST.map(t => t.id);

  const SIZE_VARS = {
    titleSize:    { cssVar: '--shd-title-size', min: 12,  max: 24,  fallback: 18 },
    bodySize:     { cssVar: '--shd-body-size',  min: 11,  max: 22,  fallback: 14 },
    thumbSize:    { cssVar: '--shd-thumb-size', min: 40,  max: 120, fallback: 70 },
    rowGap:       { cssVar: '--shd-row-gap',    min: 4,   max: 28,  fallback: 16 },
    sidebarWidth: { cssVar: '--shd-side-w',     min: 180, max: 400, fallback: 300 }
  };

  function resolve() { return DEFAULT; }

  function current() { return DEFAULT; }

  function apply() {
    const root = document.documentElement;
    if (root.getAttribute(ATTR) !== DEFAULT) root.setAttribute(ATTR, DEFAULT);
    return DEFAULT;
  }

  function clampInt(raw, spec) {
    if (typeof raw === 'number' && Number.isInteger(raw) && raw >= spec.min && raw <= spec.max) {
      return raw;
    }
    return spec.fallback;
  }

  function readCachedSizes() {
    try {
      const raw = localStorage.getItem(SIZE_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch { return null; }
  }

  function writeCachedSizes(resolved) {
    if (SHD.route && !SHD.route.rendersHost()) return;
    try { localStorage.setItem(SIZE_CACHE_KEY, JSON.stringify(resolved)); }
    catch { /* private mode / blocked */ }
  }

  function applySizes(settings, { persistCache = true } = {}) {
    const src = settings && typeof settings === 'object' ? settings : {};
    const root = document.documentElement;
    const resolved = {};
    for (const [key, spec] of Object.entries(SIZE_VARS)) {
      const val = clampInt(src[key], spec);
      resolved[key] = val;
      if (root.style && typeof root.style.setProperty === 'function') {
        root.style.setProperty(spec.cssVar, val + 'px');
      }
    }
    if (persistCache) writeCachedSizes(resolved);
    return resolved;
  }

  async function set() {
    return apply(DEFAULT);
  }

  (function preload() {
    if (SHD.route && !SHD.route.rendersHost()) return;
    apply(DEFAULT);
    const cached = readCachedSizes();
    if (cached) applySizes(cached, { persistCache: false });
    SHD.settingsReady = (async () => {
      try {
        const stored = await chrome.storage.sync.get('settings');
        const settings = stored && stored.settings;
        apply(DEFAULT);
        if (settings) applySizes(settings);
        return settings || null;
      } catch {
        apply(DEFAULT);
        return null;
      }
    })();
  })();

  return { ATTR, DEFAULT, LIST, ids, resolve, current, apply, set, applySizes, SIZE_VARS };
})();
