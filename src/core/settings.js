globalThis.SHD = globalThis.SHD || {};

SHD.preferences = (() => {
  const DEFAULTS = {
    listing: true, comments: true, chrome: true, profiles: true,
    compactRows: true, showThumbnails: true, showNsfwThumbnails: false, autoPaginate: true,
    inlineVideo: true, inlineImages: true, redirectOldReddit: true, account: true,
    expandoAfterTitle: true,
    titleSize: 18, bodySize: 14, thumbSize: 70, rowGap: 16, sidebarWidth: 300
  };
  const RANGES = {
    titleSize: [12, 24],
    bodySize: [11, 22],
    thumbSize: [40, 120],
    rowGap: [4, 28],
    sidebarWidth: [180, 400]
  };
  const MESSAGE = 'shd:set-setting';
  let tail = Promise.resolve();

  function validValue(key, value) {
    if (!Object.hasOwn(DEFAULTS, key)) return false;
    if (Object.hasOwn(RANGES, key)) {
      const [min, max] = RANGES[key];
      return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
    }
    return typeof value === 'boolean';
  }

  // One writer in the extension background owns read-modify-write across all tabs.
  function write(key, value) {
    const run = async () => {
      if (!validValue(key, value)) {
        throw new Error('Invalid Sheddit preference');
      }
      const { settings } = await chrome.storage.sync.get('settings');
      await chrome.storage.sync.set({
        settings: { ...DEFAULTS, ...(settings || {}), [key]: value }
      });
    };
    const next = tail.then(run, run);
    tail = next;
    return next;
  }

  async function set(key, value) {
    if (typeof chrome !== 'undefined' && chrome.runtime?.id) {
      const result = await chrome.runtime.sendMessage({ type: MESSAGE, key, value });
      if (!result?.ok) throw new Error(result?.error || 'Could not save Sheddit preference');
    } else {
      // The DevTools bundle has no extension background; reuse the same writer locally.
      await write(key, value);
    }
  }

  return { DEFAULTS, RANGES, MESSAGE, write, set };
})();
