# getpantheon.ai

[getpantheon.ai](https://getpantheon.ai/) hosts the Pantheon product tour,
Apollo development preview and installation guide. Cloudflare Pages serves
plain HTML, CSS and JavaScript directly from `public/`. A push to `main` in
`ImPanick/pantheon-web` automatically publishes the site. There is no build
step, tracking or contact submission handler.

```
pantheon-web/
  wrangler.jsonc        optional static Worker configuration
  tests/                local asset and browser checks
  public/               everything that gets served
    index.html          the landing page
    apollo/             the Apollo development preview
    contact/            contact links and non-sending form preview
    404.html            the not-found page
    _headers            security headers and caching
    assets/
      site.css, site.js page styles and behaviour
      continuity.css    scroll-driven transitions between illustrations
      hero.js           the Three.js atlas and interactive examples
      topology.js       desktop and team deployment illustration
      plates.js         procedural illustrations for the examples and Apollo
      vendor/           three.js r170 (MIT)
      fonts/            Geist, Geist Mono, Instrument Serif, Marcellus (OFL)
      img/              illustrations and static atlas posters
  licenses/             licence texts for the fonts and three.js
  LICENSE               MIT, for the site's own code
```

## Preview locally

From the repository root, run the Pages emulator with Node and Wrangler.
Open http://127.0.0.1:8795 to check routing, headers and the 404 page.
The emulator does not reproduce the custom domain's CDN cache policy.

```sh
npx wrangler@4.177.0 pages dev public --ip 127.0.0.1 --port 8795
```

For a quick layout check without Pages headers, use
`python -m http.server 8080 --bind 127.0.0.1 --directory public`.

## How the illustrations work

Every link in the atlas is a regular section anchor. The opening Three.js
scene follows the links in their DOM order. Two draw calls trace recurring signals
through the workspace while the atlas is visible. The 30-second cycle responds
to focus and pointer changes. It targets up to 30 fps or 20 on small screens.
There is one WebGL2 context, with a drawing buffer capped at 1440 by 1224.
Roughly one in seven background stars twinkles. The atlas shader uses the
existing clock. On the illustrated plates, eight groups of highlights follow
the original seeded points behind the artwork. Their CSS opacity cycles
run only while the scene is visible and motion is enabled. The horizon uses
every seventh circle in each wing of `horizon.svg`. Keep those coordinates
in `assets/stars.js` aligned when regenerating the illustrations.

The artwork shows relationships between features. No model metrics feed it.

The workstation and workflow examples use one reusable offscreen drawing
surface when a visitor changes the example. The IDE brings three edits into
one shared function. The deployment illustration uses a 2D canvas. Both
pause briefly at the finished example before repeating. Choosing a final
edit or a deployment view holds that choice until the visitor restarts it.
Light follows the selected workflow branch, model exchange and Network
path. Only a visitor can change those examples or trigger an Apollo request.
No code drives scrolling except ordinary link and tab navigation.

In supporting browsers, CSS view timelines tie each illustration to its
position in the viewport. The line from the workstation splits into the
three colours of the shared editor. Other paths show the request for a
second opinion, the service check and the steps to approve a specialist.
Scrolling back reverses those paths. The shared motion module uses
IntersectionObserver and page visibility to stop idle effects and timers
outside the viewport and in hidden tabs.

Keep text, anchors and controls outside scroll effects. Pause, reduced
motion, disabled JavaScript and browsers without view timelines all keep
the page readable with static transitions. The pause button remains usable
even if the WebGL atlas falls back to its poster.

Keep the static pictures consistent with the drawings. For the workstation
and workflow posters, call `draw(canvas, name, 0)` from `assets/plates.js` with
a 1000 by 700 canvas. For deployment, call `render(canvas, 1, small)` from
`assets/topology.js` after the fonts load. The two poster sizes are 1800 by
765 and 1020 by 825. Export local WebPs. There is no production build step.

## Verify a change

### Check the asset versions

A returning visitor can receive new HTML while Chromium still has four hours
of freshness left on an old script from the custom domain. Keep the cache
headers in `public/_headers` and give each changed script or stylesheet a
fresh URL. A hard reload can hide this bug.

Run `python tests/asset_versions.py` with Python 3.10 or newer. It checks the
local HTML references, literal module imports and CSS imports. Each URL uses
`?v=` followed by the first 12 lowercase hex characters of the file's SHA-256.
The vendored Three.js file is immutable and must never change in place.

Fix mismatches using the expected values the check prints. Start with imported
files. For example, a change to `plates.js` requires updating its imports in
`hero.js` and `apollo.js`, then updating the HTML links to both modules.
Run the check again until all references pass.

### Test a returning visitor

Use a full Git checkout and an isolated Python environment. To use an installed
browser, skip the browser download and append `--chromium /path/to/chromium`
to the test command.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/cache_reload.py
```

The test serves archived files on a loopback origin with revalidated HTML
and a four-hour browser cache for JS and CSS. It loads `2820e9d`, switches
to the unversioned `3d9e1b7` and checks that ordinary reload really reuses
stale scripts and breaks the controls. It then tests upgrades from each
revision to the working tree. Both must switch guide and host tabs and let
a visitor take control of the workstation and hand it back. These checks
use Chromium's HTTP cache without interception. They model the observed
headers and cannot recover a particular visitor's old cache.

### Review the site

- Use local Wrangler to review the homepage, `/apollo/` and a missing route.
  Check the network panel for first-party assets only and the console for CSP errors.
- With the server running, use `python tests/motion.py http://localhost:8080/`
  (substitute the local URL) to test idle playback, pause, the editor and
  deployment cycles, manual selection and reduced motion in Chromium.
- Open all eight atlas links with a keyboard and try each interactive example.
  Check the menu on phone screens. Confirm motion continues at rest and stops
  offscreen, on pause and in a background tab.
- Run `python tests/transitions.py http://localhost:8080/` against the same
  server. It resizes the page from ultrawide to phone and back, checks the
  endpoints against the content, and scrolls both ways. The SVGs use CSS
  pixels without a stretched viewBox. ResizeObserver updates the paths
  when artwork or controls reflow. CSS scroll timelines drive the motion.
- Test reduced motion at startup and while the page is running. With WebGL
  disabled or lost the poster and links remain. Without JavaScript every guide
  section and install method is readable and deployment has a static poster.
- Reload `/#security`, `/#specs` and `/#install` directly. Test the outer tabs
  independently from the installer tabs using arrow keys, Home and End.
  Copy each command block into a text editor. Check links back from Apollo.

## Deployment chooser

The Installation tab links to `/#single`, `/#swarm` and `/#kubernetes`. The
first uses product main for Compose, VM or LXC, Windows and macOS. The
cluster previews use the same dev pin as the feature evidence. Check
[deployment.md](https://github.com/ImPanick/pantheon/blob/8bccd0d7870023b218fd59db774cfd255ca8cb9a/docs/deployment.md)
against the stack, Compose overlay and chart whenever the pin changes.
The previews show local checks and link to the operator steps. Confirm
image availability separately. K3s and K8s share a chart.

The horizontal guide and host tabs use Left and Right. The vertical deployment
chooser uses Up and Down. Each group handles Home and End independently.
Without scripts, each deployment link jumps to visible instructions.
Check phone layout, direct reloads and Back after each change.

## Contact

`public/contact/index.html` is a static page. Check both `/contact` and
`/contact/` using [Pages file routing](https://developers.cloudflare.com/pages/configuration/serving-pages/).
Multiple pages share one deployment. The preview has no form action, script,
storage or submission handler. The button is disabled. GitHub Issues and
Discussions are public. Route security reports through the security policy.

Before enabling private messages, obtain the owner's destination inbox, approved
sender identity and delivery service, plus a retention period and privacy notice.
Keep recipient configuration and provider credentials out of public files.
Choose one implementation for a later, separately approved change.

- On Pages use a [Pages Function](https://developers.cloudflare.com/pages/tutorials/forms/)
  for a same-origin POST endpoint. Set response headers on the handler itself.
- For a separate Worker deployment, implement the same endpoint in the Worker
  and preserve the static asset routes.

Validate origin, size, topic, email and field lengths server-side. Reject header
injection. Rate-limit requests, add a spam trap and consider Turnstile with
[server-side token validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
Turnstile adds an external dependency. Require separate privacy and CSP review
before enabling it. Scope any future CSP changes to contact only. Keep secrets
in Cloudflare bindings, minimize delivery retention and exclude message bodies,
addresses and tokens from logs. Show confirmation only after the provider accepts
the message. Handle retries, rate limits and provider failures explicitly.
Test against a sandbox inbox before considering public use.

## Product snapshot

The single-host commands, setup links and released feature evidence use
[product main at 0bf49e4](https://github.com/ImPanick/pantheon/tree/0bf49e44541ef6ac188b0417fc106f1581f2aebc).
Review the product README, docs/setup.md, THREAT_MODEL.md, Compose configuration and
both native launchers together before updating that pin. The container workstation
provides the Android option. Native macOS defaults to port 7860.

The collaborative Code IDE, Apollo and its Network constructor, agent proposals,
Phone a Friend and smart model loading are implemented on the separate public
[dev snapshot](https://github.com/ImPanick/pantheon/tree/8bccd0d7870023b218fd59db774cfd255ca8cb9a).
See docs/features.md, docs/capabilities.md and docs/setup.md at that revision.
Use src/code_live.py, src/model_swap.py, src/phone_a_friend.py, src/infra_plan.py
and src/apollo/gaps.py to check their limits. Keep branch-specific features
labeled wherever they appear. Do not imply they are part of the main install.

The readiness panel distinguishes controls in the main install, settings the
operator supplies, and controls documented in dev only. Review docs/hipaa-ready.md
and docs/audit-trail.md on that dev revision. Never infer certification or audit
results from software features. Recheck both product pins before publication.

A future product tour can live in `public/look/index.html`. Pages
serves directory indexes and handles direct reloads at `/look/`. This version has
no gallery or gallery links. Only add current, reviewed captures with source
and licence information.

## Publish on Cloudflare Pages

The Git-connected Pages project is `getpantheon`. It uses the repository root,
no framework or build command, output directory `public/` and production branch
`main`. Pages serves both [getpantheon.pages.dev](https://getpantheon.pages.dev/)
and [getpantheon.ai](https://getpantheon.ai/). Keep tests and tooling outside
`public/`.

1. Run the local checks above before updating `main`. A push triggers production.
2. Compare `git rev-parse HEAD` with the production commit. Wait for that
   commit's **Cloudflare Pages** check to succeed and open its deployment URL.
3. Run `python tests/cache_reload.py --live` to load and normally reload each
   public host in Chromium. This read-only check uses the current deployment.
   The local regression covers upgrades from earlier releases.
4. Confirm `/`, `/apollo/` and `/contact/` serve the expected HTML, versioned
   asset URLs and security headers. Check the contact button stays disabled.
   If the hosts disagree, compare their responses with the deployment URL
   and allow for propagation. For a confirmed regression, review a Git revert
   of the offending change, then verify the replacement deployment.

### Alternative static Worker

`wrangler.jsonc` describes a standalone assets-only Worker. Use
`npx wrangler dev` to preview that alternative. Reserve `npx wrangler deploy`
for a separately approved Worker deployment. Pages publishes directly from Git.

## Rules for the copy

- Check released features against the pinned product source. Identify dev-only capabilities where they appear and keep them out of main install instructions.
- No em dashes. Write it the way you would say it.
- No inline scripts or styles: `_headers` sets a strict Content Security Policy, and anything inline is blocked.
- Keep it from reading as machine-made: no small-caps eyebrows over headings, no "not X, it's Y" lines,
  no lists of three for rhythm, no stat strips, no gradient glows or glass panels. Say what the thing does.
- Use motion only to explain a specific action or relationship. Keep repeating highlights subtle, limit them to visible scenes and support Pause and reduced motion. Keep scrolling native.

## Third-party files

| File | Project | Licence |
| --- | --- | --- |
| `public/assets/vendor/three.module.min.js` | three.js 0.170.0 | MIT, `licenses/three.js-MIT-LICENSE.txt` |
| `public/assets/fonts/Geist-*.woff2`, `GeistMono-*.woff2` | Geist by Vercel | SIL OFL 1.1, `licenses/Geist-OFL.txt` |
| `public/assets/fonts/Marcellus-Regular.woff2` | Marcellus by Brian J. Bonislawsky, Astigmatic. Unmodified Latin 400 WOFF2 from [Fontsource 6.0.0](https://www.npmjs.com/package/@fontsource/marcellus/v/6.0.0) | SIL OFL 1.1, `licenses/Marcellus-OFL.txt` |
| `public/assets/fonts/InstrumentSerif-*.woff2` | Instrument Serif | SIL OFL 1.1, `licenses/InstrumentSerif-OFL.txt` |
