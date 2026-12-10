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

- The `main` branch is what is currently deployed to the website. All development should be done in dedicated branches.

- The `develop` branch contains the changes that will be deployed to main next. In order to prepare a release, development
  branches should have their Pull Request against `develop` and only releases should be merged from `develop` into `main`. 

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

To release, on a `feature/release-x.y.z` branch off `develop`:

1. Bump the version (shown at the bottom right of the app):
   `npm version x.y.z --no-git-tag-version`
2. Add a `### Version x.y.z` entry at the top of `CHANGELOG.md`, listing the
   `feat` and `fix` commits since the last tag (`git log vA.B.C..develop --no-merges --oneline`).
   If there is a `### Next version` section (changes merged before the release, with nothing
   for players), fold it into that entry.
3. Add the same version at the top of `src/changelog.json`, in English and Spanish, with a
   short `title` summing up its features and fixes: it is what players see in the menu
   ("What's New"). Leave out notes that only matter to developers.
4. Commit as `chore(release): x.y.z`, merge into `develop`, then fast-forward `main`
   to `develop` and push both.
5. The deploy tags the release by itself (`vx.y.z`, from `package.json`) on the commit it
   published, once the Worker and the app went out. If that version is tagged on another
   commit already (the version wasn't bumped), the tag stays and the deploy warns.
   Then it publishes a GitHub Release for that tag (and for any older tag that has none), with
   its `CHANGELOG.md` entry as the notes.

## Development Setup

You will need [Node.js](http://nodejs.org) **version 8+** and a Chrome browser.

After cloning the repo, run:

``` bash
$ npm install
```

The development server can be started with `npm run serve`.

### Deploying to GitHub pages or with a non-root path

Deploying a forked version to GitHub Pages or running your local
development copy in a sub-path (instead of the web root) will require you to modify
the `vue.config.js` and configure the path at which the website will be served, as well
as removing the CNAME file and updating the GitHub pages configuration. Otherwise, your fork
will think it should be served at clocktower.live instead of \<user\>.github.io/townsquare/.

For example, deploying your forked `townsquare` project to GitHub pages would need the following
`vue.config.js` changes: 
```js
module.exports = {
  publicPath: process.env.NODE_ENV === "production" ? "/townsquare/" : "/"
};
```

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
