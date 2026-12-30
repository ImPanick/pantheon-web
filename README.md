# getpantheon.ai

The public site for Pantheon: a landing page, the Apollo development preview and the install guide.
It is plain HTML, CSS and JavaScript with no build step, served by Cloudflare as a Worker with
static assets. Nothing here talks to a server, sets a cookie or tracks anyone.

```
pantheon-web/
  wrangler.jsonc        Cloudflare config (assets-only Worker named "getpantheon")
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
      fonts/            Geist, Geist Mono, Instrument Serif (OFL)
      img/              illustrations and static atlas posters
  licenses/             licence texts for the fonts and three.js
  LICENSE               MIT, for the site's own code
```

## Preview locally

Any static server works. From the root of this repository in PowerShell:

```powershell
cd public
python -m http.server 8080
```

Then open http://localhost:8080. To run it exactly as Cloudflare will (headers, 404 handling),
use Wrangler instead, which needs Node:

```powershell
npx wrangler dev
```

## How the illustrations work

Every link in the atlas is a regular section anchor. The opening Three.js
scene follows the links in their DOM order. Its two draws trace paths through
the workspace for a few seconds, then respond to focus and pointer changes.
There is one WebGL2 context, with a drawing buffer capped at 1440 by 1224.
The artwork shows relationships between features. No model metrics feed it.

The workstation and workflow examples use one reusable offscreen drawing
surface when a visitor changes the example. The IDE brings three edits into
one shared function. The model budget and Network examples change only on
request. The single-host to team illustration uses a 2D canvas and runs once
as it enters view. The visitor can skip or replay it. No code drives scrolling
except ordinary link and tab navigation.

In supporting browsers, CSS view timelines tie each illustration to its
position in the viewport. The line from the workstation splits into the
three colours of the shared editor. Other paths show the request for a
second opinion, the service check and the steps to approve a specialist.
Scrolling back reverses those paths. The IDE edits and deployment demo
run on their own short timers once they enter view.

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

- Use local Wrangler to review the homepage, `/apollo/` and a missing route.
  Check the network panel for first-party assets only and the console for CSP errors.
- Open all eight atlas links with a keyboard and try each interactive example.
  Check the menu on phone screens. Confirm motion stops at rest, offscreen,
  on pause and in a background tab.
- Scroll down and back across the workstation and editor. Check the line
  reverses under the same gestures and the page stays usable when paused.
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
`/contact/` in Wrangler. This Worker uses
[static asset routing](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/).
Multiple pages share one deployment. The preview has no form action, script,
storage or submission handler. The button is disabled. GitHub Issues and
Discussions are public. Route security reports through the security policy.

Before enabling private messages, obtain the owner's destination inbox, approved
sender identity and delivery service, plus a retention period and privacy notice.
Keep recipient configuration and provider credentials out of public files.
Choose one implementation for a later, separately approved change.

- On this Worker add a same-origin POST handler with a secret binding for delivery.
  Keep the asset routes intact. Set response headers on the handler itself.
- If hosted on Pages instead, use a [Pages Function](https://developers.cloudflare.com/pages/tutorials/forms/)
  for the same endpoint. A functions folder alone does nothing on this Worker.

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

A future product tour can live in `public/look/index.html`. The existing Worker
serves directory indexes and handles direct reloads at `/look/`. This version has
no gallery or gallery links. Only add current, reviewed captures with source
and licence information.

## Put it on getpantheon.ai

This is a one-time setup in the Cloudflare dashboard. After it, every push to the chosen branch
redeploys the site.

1. Open **Workers & Pages** and choose **Create application**.
2. Pick **GitHub**, sign in if asked, and choose the `ImPanick/pantheon-web` repository.
3. Set the Worker name to `getpantheon`. It has to match `name` in `wrangler.jsonc` or the build fails.
4. In the build settings, leave **Root directory** and **Build command** empty.
   **Deploy command** stays `npx wrangler deploy`. The production branch is `main`.
5. Choose **Save and Deploy**. The site comes up on a `*.workers.dev` address first.
6. In the Worker, go to **Settings**, then **Domains & Routes**, choose **Add**, then **Custom Domain**,
   and enter `getpantheon.ai`. Do the same for `www.getpantheon.ai` if you want it.
   If an old DNS record already points `getpantheon.ai` somewhere, delete it first or the add fails.
7. To change which branch deploys, open **Settings**, then **Build**, and set **Git branch**.

Workers rather than Pages because Cloudflare now points new static sites at Workers. Pages still works
and the same `public` folder would deploy there unchanged.

## Rules for the copy

- Check released features against the pinned product source. Identify dev-only capabilities where they appear and keep them out of main install instructions.
- No em dashes. Write it the way you would say it.
- No inline scripts or styles: `_headers` sets a strict Content Security Policy, and anything inline is blocked.
- Keep it from reading as machine-made: no small-caps eyebrows over headings, no "not X, it's Y" lines,
  no lists of three for rhythm, no stat strips, no gradient glows or glass panels. Say what the thing does.
- Use motion only to explain a specific action or relationship. Stop at the end and support Pause and reduced motion. Keep scrolling native.

## Third-party files

| File | Project | Licence |
| --- | --- | --- |
| `public/assets/vendor/three.module.min.js` | three.js 0.170.0 | MIT, `licenses/three.js-MIT-LICENSE.txt` |
| `public/assets/fonts/Geist-*.woff2`, `GeistMono-*.woff2` | Geist by Vercel | SIL OFL 1.1, `licenses/Geist-OFL.txt` |
| `public/assets/fonts/InstrumentSerif-*.woff2` | Instrument Serif | SIL OFL 1.1, `licenses/InstrumentSerif-OFL.txt` |
