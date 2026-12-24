# Grimoire CSS JavaScript SDK

`@persevie/grimoire-css-js` calls the [Grimoire CSS](https://github.com/persevie/grimoire-css)
engine from Node.js code. SDK 3.0.0 embeds Grimoire CSS 2.0.0 and requires Node.js 24.

- `@persevie/grimoire-css-js/engine` compiles sources held in memory and keeps
  incremental sessions: your code passes sources and settings, the engine returns
  CSS and diagnostics.
- `@persevie/grimoire-css-js` exports `build()` and `init()` for a project with
  `grimoire/config/grimoire.config.json` on disk.

## Install

```bash
npm i @persevie/grimoire-css-js
```

npm installs the native engine for macOS (arm64 and x64), Linux (arm64 and x64,
glibc) or Windows x64. SDK 2.x is a different wrapper and does not contain the
Grimoire CSS 2 engine.

## Documentation

- [SDK guide](grimoire-css-js/README.md): in-memory compilation, sessions and disk builds.
- [In-memory API](grimoire-css-js/engine/README.md): settings, tokens, errors,
  cancellation, concurrency and resource limits.
- [Engine preview](examples/engine-preview/README.md): an example server with two
  projects that edits sources and themes through real sessions.

## Bundlers

This SDK has no bundler plugins.

- Vite: use `@persevie/vite-plugin-grimoire-css` from the
  [Grimoire CSS repository](https://github.com/persevie/grimoire-css#use-it-with-a-bundler).
- webpack, Rollup and other bundlers: run `grimoire_css build --watch` next to the
  bundler and import the generated CSS.

## Configuration and migration

The disk build reads `grimoire/config/grimoire.config.json`, which defines spells,
scrolls, variables, projects, shared and critical CSS. See
[Configure a project](https://github.com/persevie/grimoire-css#configure-a-project).

To convert existing CSS, use `grimoire_css transmute` from the engine CLI. For v1
projects, follow the [v2 migration guide](https://github.com/persevie/grimoire-css/blob/main/MIGRATION.md).

## Repository layout

- `grimoire-css-js/`: the SDK package and its native platform packages.
- `examples/engine-preview/`: an example consumer of the in-memory API.

## Resources

- [Grimoire CSS documentation](https://github.com/persevie/grimoire-css)
- [Playground](https://grimoirecss.com/playground)
