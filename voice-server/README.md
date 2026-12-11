# Townsquare voice server

The Cloudflare Worker that serves the app itself (the built `../dist`, as
Workers Static Assets, at https://townsquare.alexgettup.workers.dev) and runs the
in-app voice chat, the text chat and the live session (the game's sync between
the storyteller and the players). It runs for free on Cloudflare:

- **Cloudflare Realtime SFU** carries the audio: every player uploads their
  microphone once and downloads the people they may hear.
- **This Worker** (with one Durable Object per game session) tells each client
  who is in the voice room and runs the text chat. It proxies the SFU API so
  its secret never reaches the browser, and decides who receives whose
  microphone: clients pull tracks by peerId (SFU sessions are never shared),
  the room refuses pulls the hearing rules do not allow, and force-closes the
  tracks someone may no longer hear (a private conversation, the night…).

- **The live session** (`src/live.js`, one `LiveRoom` Durable Object per game
  session) relays the game between the storyteller and the players, as the
  original project's server (`clocktower.live`) did: player pings go to the
  storyteller, `direct` messages only to their player, everything else to the
  whole session. It checks player secrets and allows one storyteller per
  session (taking over one silent for more than 65 seconds). Clients measure
  their own latency with `["rtt"]`, which the room answers without waking up.

```
browser ──WebSocket──► Worker /live/<session>/<player> (the game itself)
browser ──WebSocket──► Worker /rooms/<session>/ws    (who is in voice)
browser ──WebSocket──► Worker /rooms/<session>/chat  (text chat)
browser ──HTTPS─────► Worker /rooms/<session>/sfu/... ──► Cloudflare Realtime API
browser ◄──WebRTC───► Cloudflare Realtime SFU      (the audio itself)
```

## Setup (once)

1. Create a free Cloudflare account and, in the dashboard, a **Realtime SFU**
   application. Note its **App ID** and **App Token** (the token is secret).
2. From this folder:

   ```sh
   npm install
   npx wrangler login            # opens the browser
   (cd .. && npm install && npx vue-cli-service build ./src/main.js)   # the app
   npx wrangler deploy           # prints the site's URL (…workers.dev)
   npx wrangler secret put CF_APP_ID
   npx wrangler secret put CF_APP_TOKEN
   ```

3. The app finds the Worker on its own address: `VUE_APP_VOICE_URL=/` in the
   app's `.env` (repository root). A full URL there makes a build that is
   served elsewhere use this Worker; add that site to `ALLOWED_ORIGINS`.

## Automatic deploys

A release (`CONTRIBUTING.md`) builds the app and deploys it with this Worker
(`.github/workflows/deploy.yml`), so the app and the server it needs always go
out together. It needs two repository secrets (GitHub: Settings → Secrets and
variables → Actions → New repository secret):

- `CLOUDFLARE_API_TOKEN`: in the Cloudflare dashboard, My Profile → API
  Tokens → Create Token → the **Edit Cloudflare Workers** template, limited
  to your account.
- `CLOUDFLARE_ACCOUNT_ID`: on the Workers & Pages overview, right column.

Without them nothing is published (the job fails and says so). After the
deploy it checks that the site serves the app and `/live/`.

`CF_APP_ID` and `CF_APP_TOKEN` stay in the Worker: a deploy doesn't touch them.
A new Worker (such as after renaming it in `wrangler.toml`) needs them once:
either `npx wrangler secret put` from this folder, or repository secrets named
`CF_APP_ID` and `CF_APP_TOKEN`, which every deploy copies into the Worker.
Without them voice chat doesn't connect (the deploy warns).

## Allowed sites

Only the app the Worker serves itself, pages listed in `ALLOWED_ORIGINS`
(`wrangler.toml`), and `localhost` and local network addresses for
development can use the server.

## Local development

`npm run dev` starts the Worker on http://localhost:8787, serving the app last
built into `../dist` (build it first). Voice rooms work
locally; audio additionally needs the secrets in a `.dev.vars` file:

```
CF_APP_ID=...
CF_APP_TOKEN=...
```

## Free plan usage

10 players talking for 4 hours use roughly 5 GB of the 1,000 GB/month that
Cloudflare Realtime includes for free. The Worker itself stays far below the
free plan's 100,000 requests/day: the app's own files are static assets, which
are free and don't count.
