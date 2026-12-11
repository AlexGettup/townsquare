# Contributing Guide

Hi! I'm really excited that you are interested in contributing to this project. 
Before submitting your contribution, please make sure to take a moment and read through the following guidelines:

- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Issue Reporting Guidelines](#issue-reporting-guidelines)
- [Pull Request Guidelines](#pull-request-guidelines)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)

## Issue Reporting Guidelines

- Report a new issue through [GitHub](https://github.com/AlexGettup/townsquare/issues/new/choose)
- Please include with your issue the browser and operating system you're using as well as steps necessary to reproduce the bug, if any
- Be patient, I'm working on this project in my spare time :-)

## Pull Request Guidelines

- The `main` branch holds the latest reviewed code. All development is done in dedicated
  branches (`feature/<name>` or `bug/<name>`) off `main`, with their Pull Request against `main`.
  Merging into `main` doesn't publish anything: only a release does (see below). Merged branches
  are deleted by GitHub.

- Work in the `src` folder and **DO NOT** checkin `dist` in the commits.

- It's OK to have multiple small commits as you work on the PR - GitHub will automatically squash it before merging.

- If adding a new feature:
  - Provide a convincing reason to add this feature. Ideally, you should open a suggestion issue first before working on it.
  - Feel free to write a test for it, but so far I didn't have time for that.

- If fixing a bug:
  - If you are resolving a special issue, add `(fix #xxxx[,#xxxx])` (#xxxx is the issue id) in your PR title for a better release log, e.g. `update entities encoding/decoding (fix #3899)`.
  - Provide a detailed description of the bug in the PR. Live demo preferred.
  
- Your code should pass the lint check. The `CHANGELOG.md` is updated when releasing (see below).

## Releases

Every deploy to `main` is a release, numbered with [Semantic Versioning](https://semver.org):

- **Minor** (3.1.0): the release contains at least one `feat` commit.
- **Patch** (3.0.1): the release only contains `fix` (or `chore`, `docs`…) commits.
- **Major** (4.0.0): only for big changes that break saved games or sessions.

Merged changes wait on `main` until a release. To release, on a `release/x.y.z` branch off `main`:

1. Bump the version (shown at the bottom right of the app):
   `npm version x.y.z --no-git-tag-version`
2. Turn the `### Next version` section at the top of `CHANGELOG.md` into a `### Version x.y.z`
   entry, adding the `feat` and `fix` commits since the last tag that it lacks
   (`git log vA.B.C..main --no-merges --oneline`).
3. Add the same version at the top of `src/changelog.json`, in English and Spanish, with a
   short `title` summing up its features and fixes: it is what players see in the menu
   ("What's New"). Leave out notes that only matter to developers.
4. Add a one-line entry for it to the "Done" list of `ROADMAP.md`.
5. Commit as `chore(release): x.y.z` and open a Pull Request against `main`.
6. Merging it publishes the release: the deploy sees a version in `package.json` that has no
   tag yet, so it builds the app, deploys it with the Worker (one Cloudflare Worker serves
   both, at https://townsquare.alexgettup.workers.dev), checks the site serves the app and
   `/live/`, tags `vx.y.z` on that commit and publishes a GitHub Release with its `CHANGELOG.md` entry as the
   notes. It refuses to start if `CHANGELOG.md` has no entry for that version. A merge that
   doesn't change the version deploys nothing; running the "Deploy" workflow by hand
   redeploys `main` as it is.

## Development Setup

You will need [Node.js](http://nodejs.org) **version 22** (wrangler needs it) and a Chrome browser.

After cloning the repo, run:

``` bash
$ npm install
$ cd voice-server && npm install
```

The app and the Cloudflare Worker in `voice-server/` (live session, voice and text chat) are
served from the same address, so locally you run both:

- `npm run dev` in `voice-server/` starts the Worker on http://localhost:8787.
- `npm run serve` in the repository root starts the app on http://localhost:8080; it forwards
  `/live/` and `/rooms/` to the Worker (`vue.config.js`, `VOICE_SERVER_DEV_URL` to point it
  elsewhere).

Or build the app (`npx vue-cli-service build ./src/main.js`) and open http://localhost:8787:
the Worker serves the built `dist/` as the published site does.

### Hosting

The app is served from the root of a Cloudflare Worker (`publicPath: "/"` in `vue.config.js`,
Workers Static Assets in `voice-server/wrangler.toml`), which also runs the live session,
voice and text chat on the same address (`VUE_APP_VOICE_URL=/` in `.env`). The deploy and its
secrets are described in `voice-server/README.md`. The old GitHub Pages address only shows a
"We've moved" page (`moved/`).

### Committing Changes

Commit messages should be verbose enough to allow someone else to follow your changes and should include references to issues that are being worked on.

### Commonly used NPM scripts

``` bash
# watch and auto re-build dist/
$ npm run serve

# build all dist files, including npm packages
$ npm run build

# run linting scripts
$ npm run lint
```

## Project Structure

- **`dist`**: contains built files for distribution.

- **`public`**: static assets and templates that don't need to be built dynamically.
  
- **`server`**: NodeJS code for the live session backend server.

- **`src`**: contains the source code. The codebase is written in ES2015.

  - **`assets`**: contains all graphical assets like images, fonts, icons, etc.

    - **`editions`**: edition logos and icons

    - **`fonts`**: webfonts used on the page

    - **`icons`**: character token icons
      
    - **`sounds`**: sound effects used on the page

  - **`components`**: the internal components used in the project
  
    - **`modals`**: the modals have a separate subfolder

  - **`store`**: the VueX data store and modules
    
    - **`modules`**: VueX modules that live in their own namespace
