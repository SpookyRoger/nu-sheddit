/**
 * chrome.js — the furniture: top header bar, theme switcher, sort tab menu, right sidebar.
 * All rendered from route state; no data fetching.
 */
globalThis.SHD = globalThis.SHD || {};

SHD.chrome = (() => {
  const { h } = SHD.dom;

  /* route.js owns the sort list so classify() can never disagree with the tabs we
     render — see the comment there. */
  const SORTS = SHD.route.SORTS;
  let openSettings = null;

  const SIZE_FIELDS = [
    { key: 'titleSize',    label: 'Post titles',   min: 12,  max: 24,  step: 1 },
    { key: 'bodySize',     label: 'Comment text',  min: 11,  max: 22,  step: 1 },
    { key: 'thumbSize',    label: 'Thumbnails',    min: 40,  max: 120, step: 2 },
    { key: 'rowGap',       label: 'Row spacing',   min: 4,   max: 28,  step: 1 },
    { key: 'sidebarWidth', label: 'Sidebar width', min: 180, max: 400, step: 10 }
  ];

  function closeSettings() {
    if (!openSettings) return;
    openSettings.menu.hidden = true;
    openSettings.toggle.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', openSettings.onDocClick, true);
    document.removeEventListener('keydown', openSettings.onKey, true);
    openSettings = null;
  }

  function header() {
    if (document.querySelector('#shd-header')) return;
    const sub = SHD.route.subredditOf();
    const user = SHD.route.usernameOf();
    /* `all` and `popular` ARE subreddits as far as subredditOf() is concerned, and this
       menu already carries a tab for each — so /r/all/ came up with the static `all` tab
       unmarked beside a second, selected `r/all`, naming one page twice. The front page had
       the opposite fault: nothing marked at all, because the only rule that could mark
       anything was "there is a subreddit". A bar whose whole job is to say where you are
       has to say it once, and has to say it everywhere it can. */
    const fixedTab = sub && /^(all|popular)$/i.test(sub) ? sub.toLowerCase() : null;
    const onFront = !sub && !user;
    const tab = (name) =>
      (fixedTab === name || (onFront && name === 'front') ? 'li.selected' : 'li');
    document.body.prepend(
      h('div#shd-header.shd-chrome', null, [
        h('span.pagename', null,
          h('a', { href: '/', text: 'reddit' })),
        h('ul.tabmenu', null, [
          h(tab('front'), null, h('a', { href: '/', text: 'front' })),
          h(tab('all'), null, h('a', { href: '/r/all/', text: 'all' })),
          h(tab('popular'), null, h('a', { href: '/r/popular/', text: 'popular' })),
          sub && !fixedTab
            ? h('li.selected', null, h('a', { href: `/r/${sub}/`, text: `r/${sub}` })) : null,
          user ? h('li.selected', null, h('a', { href: `/user/${user}/`, text: `u/${user}` })) : null
        ]),
        /* LAST, so it lands at the far right — old reddit's `#header-bottom-right`, where
           an account area has been for a decade. The theme bar carries margin-left:auto,
           so it and everything after it form the right-hand cluster; the corner is the
           end of it. Null only with the account setting off; a logged-out reader gets
           the one-word `logged out` link, which is how the header says so. */
        controlsBar(),
        SHD.account.headerAccount()
      ])
    );
  }

  /**
   * The adult-thumbnail toggle, beside the theme buttons.
   *
   * It writes the same `showNsfwThumbnails` the options page writes, so the two surfaces
   * cannot disagree — there is one setting and two ways to reach it. Unlike a theme, this
   * one DOES cost a re-render: the placeholder tile and the picture are different markup,
   * not different paint, and rendering the picture and hiding it with CSS would fetch the
   * image we are declining to show (bug 41's whole point). pipeline.js's storage listener
   * handles that, and the browser's scroll anchoring holds the reader's place across it.
   */
  function nsfwToggle() {
    const on = !!(SHD.settings && SHD.settings.showNsfwThumbnails);
    return h('button.shd-nsfw-btn', {
      type: 'button',
      'aria-pressed': on ? 'true' : 'false',
      class: on ? 'selected' : null,
      title: on
        ? 'adult thumbnails are showing — click to replace them with placeholders'
        : 'adult thumbnails are hidden behind placeholders — click to show them',
      onclick: e => e.isTrusted && SHD.pipeline.setSetting('showNsfwThumbnails', !on)
    }, 'nsfw thumbnails');
  }

  /** Right-hand header controls: NSFW toggle and display settings dropdown. */
  function controlsBar() {
    return h('div.shd-controls', { role: 'group', 'aria-label': 'display controls' }, [
      nsfwToggle(),
      settingsMenu()
    ]);
  }

  /** Dropdown for live element sizes and expando placement. */
  function settingsMenu() {
    const defaults = SHD.preferences?.DEFAULTS || {};
    const current = SHD.settings || {};
    const sliderRefs = [];

    const rows = SIZE_FIELDS.map(f => {
      const val = typeof current[f.key] === 'number' ? current[f.key] : defaults[f.key];
      const readout = h('span.shd-size-val', { text: `${val}px` });
      const input = h('input.shd-size-range', {
        type: 'range',
        'data-setting': f.key,
        min: String(f.min),
        max: String(f.max),
        step: String(f.step),
        value: String(val),
        'aria-label': f.label,
        oninput: () => {
          const n = Number(input.value);
          readout.textContent = `${n}px`;
          SHD.theme.applySizes({ ...SHD.settings, [f.key]: n });
        },
        onchange: (e) => {
          if (!SHD.dom.userAction(e)) return;
          const n = Number(input.value);
          readout.textContent = `${n}px`;
          SHD.theme.applySizes({ ...SHD.settings, [f.key]: n });
          SHD.pipeline.setSetting(f.key, n);
        }
      });
      sliderRefs.push({ key: f.key, input, readout });
      return h('div.shd-settings-row', null, [
        h('div.shd-settings-row-head', null, [
          h('span.shd-size-label', { text: f.label }),
          readout
        ]),
        input
      ]);
    });

    const expandoCheck = h('input', {
      type: 'checkbox',
      'data-setting': 'expandoAfterTitle',
      checked: current.expandoAfterTitle ? '' : null,
      onchange: (e) => {
        if (!SHD.dom.userAction(e)) return;
        SHD.pipeline.setSetting('expandoAfterTitle', expandoCheck.checked);
      }
    });
    expandoCheck.checked = !!current.expandoAfterTitle;

    const resetBtn = h('button.shd-settings-reset', {
      type: 'button',
      text: 'Reset sizes',
      onclick: async (e) => {
        if (!SHD.dom.userAction(e)) return;
        const next = { ...SHD.settings };
        for (const ref of sliderRefs) {
          const def = defaults[ref.key];
          if (typeof def !== 'number') continue;
          ref.input.value = String(def);
          ref.readout.textContent = `${def}px`;
          next[ref.key] = def;
        }
        SHD.theme.applySizes(next);
        for (const ref of sliderRefs) {
          const def = defaults[ref.key];
          if (typeof def === 'number') await SHD.pipeline.setSetting(ref.key, def);
        }
      }
    });

    const menu = h('div.shd-settings-menu', {
      role: 'dialog',
      'aria-label': 'Display settings',
      hidden: true
    }, [
      h('div.shd-settings-heading', { text: 'Display sizes' }),
      ...rows,
      h('hr.shd-settings-sep'),
      h('label.shd-settings-check', null, [
        expandoCheck,
        'Image [+] right of title'
      ]),
      h('div.shd-settings-foot', null, [resetBtn])
    ]);

    const toggle = h('button.shd-settings-toggle', {
      type: 'button',
      'aria-haspopup': 'true',
      'aria-expanded': 'false',
      text: 'settings \u25be'
    });

    const wrap = h('span.shd-settings', null, [toggle, menu]);
    const onDocClick = (e) => { if (!wrap.contains(e.target)) closeSettings(); };
    const onKey = (e) => { if (e.key === 'Escape') { closeSettings(); toggle.focus(); } };

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      if (!SHD.dom.userAction(e)) return;
      if (openSettings && openSettings.menu === menu) { closeSettings(); return; }
      closeSettings();
      // Sync controls from current settings on open.
      for (const ref of sliderRefs) {
        const val = typeof SHD.settings[ref.key] === 'number' ? SHD.settings[ref.key] : defaults[ref.key];
        ref.input.value = String(val);
        ref.readout.textContent = `${val}px`;
      }
      expandoCheck.checked = !!SHD.settings.expandoAfterTitle;
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      openSettings = { menu, toggle, onDocClick, onKey };
      document.addEventListener('click', onDocClick, true);
      document.addEventListener('keydown', onKey, true);
    });

    return wrap;
  }

  /** Sort tabs for listing pages; overview/comments/submitted on a profile. */
  function tabMenu() {
    if (SHD.route.current === SHD.route.PROFILE) return profileTabMenu();
    const sub = SHD.route.subredditOf();
    const active = SHD.route.sortOf();
    const base = sub ? `/r/${sub}` : '';
    return h('div.shd-tabmenu-wrap', null, [
      h('ul.tabmenu', null, SORTS.map(s =>
        h('li' + (s === active ? '.selected' : ''), null,
          h('a', { href: `${base}/${s}/`, text: s })))),
      timeMenu(base, active)
    ]);
  }

  /**
   * Old reddit's "links from:" window, on the two sorts that HAVE one.
   *
   * `top` and `controversial` rank over a period, and without this the reader is stuck
   * with whatever Reddit defaults to — the whole point of clicking `top` is usually to
   * ask "of what span". `hot`, `new` and `rising` ignore `t`, so offering it there would
   * be a control that changes nothing (bug 62's shape), which is why route.TIMED_SORTS
   * owns the answer rather than this function guessing.
   *
   * The current window comes from route.timeQuery — the EMITTED query, not
   * location.search — for the reason the comment sort strip does the same: during the
   * pre-commit window location still holds the URL the reader is leaving, so reading it
   * would bold the period they just navigated away from.
   *
   * When the URL carries no `t` at all, NOTHING is marked. That is deliberate: Reddit's
   * default window is unverified, and marking a guess would tell the reader they are
   * looking at a span they may not be.
   */
  function timeMenu(base, active) {
    if (!SHD.route.TIMED_SORTS.includes(active)) return null;
    const current = SHD.route.timeQuery;
    return h('div.shd-timemenu', null, [
      h('span.shd-timelabel', { text: 'links from: ' }),
      ...SHD.route.TIMES.flatMap((t, i) => {
        const el = t.id === current
          ? h('span.selected', { text: t.label })
          : h('a', { href: `${base}/${active}/?t=${t.id}`, text: t.label });
        return i ? [' | ', el] : [el];
      })
    ]);
  }

  /* route.js owns PROFILE_TABS the way it owns SORTS, and for the same reason: every href
     rendered here must classify back to PROFILE, or clicking our own tab drops the reader
     out of the extension (bug 10). run.js asserts it for these exactly as for the sorts. */
  function profileTabMenu() {
    const user = SHD.route.usernameOf();
    const active = SHD.route.profileTabOf();
    // saved/upvoted/downvoted/hidden exist only for the account they belong to.
    const me = SHD.session?.active?.() && SHD.session.username?.();
    const mine = !!me && !!user && me.toLowerCase() === user.toLowerCase();
    const tabs = SHD.route.PROFILE_TABS.filter(t => !t.own || mine || t.id === active);
    return h('div.shd-tabmenu-wrap', null,
      h('ul.tabmenu', null, tabs.map(t =>
        h('li' + (t.id === active ? '.selected' : ''), null,
          h('a', { href: `/user/${user}/${t.path}`, text: t.label })))));
  }

  /** Right rail. Populated from whatever the page already told us — no API. */
  function sidebar() {
    if (document.querySelector('#shd-sidebar')) return;
    const sub = SHD.route.subredditOf();
    const user = SHD.route.usernameOf();
    const root = document.querySelector('#shd-root');
    if (!root) return;
    const title = sub ? { href: `/r/${sub}/`, text: `r/${sub}` }
      : user ? { href: `/user/${user}/`, text: `u/${user}` }
      : { href: '/', text: 'front page' };
    /* The sidebar must start BELOW the blue tab bar: a float overlaps the background of
       any full-width block it sits beside, so prepending it as the first child of
       #shd-root painted the titlebox on top of .shd-tabmenu-wrap and the blue bar cut
       "r/<sub>" in half. Insert after the tab bar (before the content) instead. */
    const tabbar = root.querySelector('.shd-tabmenu-wrap');
    const rail =
      h('div#shd-sidebar.side', null, [
        h('div.spacer', null, [
          h('div.titlebox', null, [
            h('h1.redditname', null, h('a', title)),
            /* "No Reddit API", not "no API calls" — the extension does read a video
               manifest from Reddit's CDN and a version file from GitHub, and this note
               sits on a comments page where the first of those may just have happened.
               paginator.js has carried the precise version in a comment since 0.9.0. */
            h('div.shd-note', { text: 'Rendered locally from page data. No Reddit API.' })
          ]),
          /* Old reddit's two submit buttons, under the title box. Only for a logged-in
             reader with the account layer on (account.js decides); a profile page gets
             the front page's door, which is where Reddit asks which community. */
          SHD.account.submitBox(sub)
        ])
      ]);
    if (tabbar) tabbar.after(rail);
    else root.prepend(rail);
  }

  /**
   * Route change. The header carries the current subreddit in its selected tab, so it has
   * to go too — leaving it in place meant navigating /r/aww → /r/programming kept showing
   * "r/aww". pipeline.js rebuilds both on the next flush.
   */
  function reset() {
    closeSettings();
    document.querySelector('#shd-sidebar')?.remove();
    document.querySelector('#shd-header')?.remove();
  }

  return { header, tabMenu, controlsBar, settingsMenu, nsfwToggle, timeMenu, sidebar, reset };
})();
