# Townsquare (fork)

## Talking to the owner

- Reply in **Spanish**, always. Write repository text (code, comments, commits, docs, PRs) in
  English, and every UI text in both `src/i18n/locales/en.json` and `es.json`.
- Plain words over jargon: explain what happened and what the owner has to do, step by step.

## What to build next

`ROADMAP.md` is the single source: its ranking criteria (instinctive use, UX clarity, phones and
computers count the same), "Next steps" and "Not planned". Read it before proposing work; a
decision recorded there stands until the owner changes it (e.g. the Drunk and the Marionette
never go in the bag: it should feel like a real table).

## Game rules

Take setup and ability rules from the official wiki's "How to Run". Its pages refuse automated
reads (HTTP 418); its API answers:
`https://wiki.bloodontheclocktower.com/api.php?action=parse&page=<Name>&prop=wikitext&format=json`.

## Checking a change

- UI changes: build (`npm run build` the first time, it downloads the icons) and look at the
  real app with Playwright, on a computer viewport **and** a phone (`devices["iPhone 13"]`).
  Read the screenshots. The store is reachable as `document.querySelector("#app").__vue__.$store`.
- Simulated finger swipes don't scroll anything in this headless browser: verify scrolling with
  the wheel or `scrollTop`, and say that the swipe itself wasn't tested.
- `voice-server/` (voice, text chat and the live session, one Cloudflare Worker): test with
  `npx wrangler dev` and real WebSocket clients. Wrangler needs Node 22.

## Publishing

Work on your own branch off `main` and reach `main` only through a pull request. Merging into
`main` publishes nothing. A release is its own pull request into `main` that bumps the version
(`CONTRIBUTING.md` has the steps); merging it builds the app and deploys it with the Worker
(https://townsquare.alexgettup.workers.dev), checks the site serves it and `/live/`, tags
`vX.Y.Z` and publishes the GitHub Release by itself: follow the run in GitHub Actions and
report the result. Merge pull requests yourself only when the owner asks for
it, once their checks are green.

Every PR to `main` must touch `CHANGELOG.md` (a CI check): each change adds its line under
`### Next version` at the top, which the next release turns into its `### Version X.Y.Z` entry.
