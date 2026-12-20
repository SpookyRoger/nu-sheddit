# Security policy

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Report Nu Sheddit issues privately to this repository’s maintainer. For issues in
the original Sheddit, use [upstream private reporting](https://github.com/kookaburrabarrel/sheddit/security/advisories/new).

## Supported versions

Use the latest signed Firefox release. Version 1.0.1 corrects the account opt-out
and restricts the pagination bridge.

## What this extension does and doesn't do

Useful context for judging whether something is a real issue, and for scoping a report:

- The extension fetches video manifests from Reddit's CDN without credentials.
  Firefox handles updates through GitHub Releases. See [privacy and account behavior](PRIVACY.md).
- The account switch governs delegated voting, including pending votes that are waiting
  for Reddit to render a button. Native age confirmation remains with the reader.
- The extension uses Reddit host access and storage for preferences. It runs on
  reddit.com, www.reddit.com and sh.reddit.com, plus old.reddit.com for redirects.
- **On Firefox, the host permission is revocable.** Firefox treats MV3 host permissions as
  something the user can withdraw after install. Withdrawn, the content scripts never run
  at all — and an extension whose scripts never run cannot report that from the page, so
  the options page checks separately and offers a one-click grant. Worth ruling out before
  concluding Sheddit failed silently on a page.
- **Page bridge.** The pagination event can invoke only `loadContent()` on a marked,
  connected `faceplate-partial`. The bridge also relays client-side navigation.
  Page scripts can change DOM attributes, so the bridge never takes a selector or
  method name from them.
- **It renders content from Reddit into its own DOM.** Post titles and metadata are set as
  text, never as HTML. Comment and post bodies are the exception: Sheddit *clones* Reddit's
  already-rendered node rather than re-parsing markdown, which keeps links and code blocks
  intact and avoids introducing a second parser. Those nodes are Reddit's own output,
  copied and not reinterpreted, with any `script`, `iframe`, `object` or `embed` removed
  from the copy.

## Things that are known, and not vulnerabilities

- **Reddit's stylesheet still matches cloned comment bodies.** Because the clone stays in
  the same document carrying Reddit's utility classes, Reddit's CSS can restyle those nodes.
  This is a cosmetic exposure that is documented and tracked in
  [the engineering log](docs/engineering-log.md#open-questions), not a security boundary.
- **Vote arrows delegate to Reddit's own controls.** They do not construct requests. Logged
  out, they cast nothing and the arrow says you are not logged in.
- **The failure screen prints diagnostics.** Mostly page-shape details (element counts,
  attribute names), plus the page's URL, the first error, the version and your browser's
  user agent, so a report can be matched to a page and a build. They are shown on your
  screen and nowhere else — nothing is sent — and you choose what to paste into a report.

## Scope

In scope: anything that lets a page escalate beyond the two permissions above, that causes
Sheddit to execute page-supplied script in a privileged context, that leaks data off the
machine, or that misrepresents content in a way with real consequences — the
graphic-imagery case in [entry 41](docs/engineering-log.md#41) is a good example of the
last kind.

Out of scope: Reddit's own behaviour, layout and styling bugs, and the fact that an
extension you installed yourself can read the Reddit pages you open.
