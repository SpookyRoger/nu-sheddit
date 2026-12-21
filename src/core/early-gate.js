/**
 * early-gate.js — runs FIRST at document_start, before contracts.js parses.
 *
 * Sets html.shd-gate, data-shd-theme="night", and any cached display sizes
 * immediately on hosts and routes Sheddit owns, so suppress.css + themes.css
 * match before any heavy JS parses or async chrome.storage.sync IPC resolves.
 */
(() => {
  if (!/^(?:www\.|sh\.)?reddit\.com$/i.test(location.hostname)) return;
  const p = location.pathname;
  const handled =
    p === '/' || p === '' ||
    /^\/(?:r|user)\/[^/]+\/comments\/[^/]+/.test(p) ||
    /^\/r\/[^/]+(?:\/(?:hot|new|rising|controversial|top|best))?\/?$/.test(p) ||
    /^\/(?:hot|new|rising|controversial|top|best)\/?$/.test(p) ||
    /^\/user\/[^/]+(?:\/(?:overview|comments|submitted|saved|upvoted|downvoted|hidden))?\/?$/.test(p);
  if (!handled) return;

  const root = document.documentElement;
  root.classList.add('shd-gate');
  root.setAttribute('data-shd-theme', 'night');
  try {
    const raw = localStorage.getItem('shd:sizes');
    if (!raw) return;
    const sizes = JSON.parse(raw);
    if (!sizes || typeof sizes !== 'object') return;
    const rules = [
      ['titleSize', '--shd-title-size', 12, 24],
      ['bodySize', '--shd-body-size', 11, 22],
      ['thumbSize', '--shd-thumb-size', 40, 120],
      ['rowGap', '--shd-row-gap', 4, 28],
      ['sidebarWidth', '--shd-side-w', 180, 400]
    ];
    for (const [key, cssVar, min, max] of rules) {
      const val = sizes[key];
      if (typeof val === 'number' && Number.isInteger(val) && val >= min && val <= max) {
        root.style.setProperty(cssVar, val + 'px');
      }
    }
  } catch { /* storage unavailable or malformed cache — CSS defaults apply */ }
})();
