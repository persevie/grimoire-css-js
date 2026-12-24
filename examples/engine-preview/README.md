# Grimoire Engine preview

An example consumer of the in-memory Node SDK. Two fixed projects share source
IDs and Scroll names while keeping their styles and themes independent. It runs
on macOS arm64 with Node.js 24 and is not published to npm.

The example uses SDK 3.0.0, the built-in Node HTTP server and no runtime
framework. Its development dependencies are TypeScript 7.0.2 and the Node 24.19.5
types.

## Setup

The example installs the SDK from two tarballs, the root package and the
darwin-arm64 package, whose SHA-512 hashes `package-lock.json` pins. Build them
with the package check in [Develop this package](../../grimoire-css-js/README.md#develop-this-package).
The preparer rejects other bytes. An offline install also needs the locked
development tarballs (TypeScript, its darwin-arm64 compiler package, the Node
types and undici-types) in the npm cache.

```sh
node scripts/prepare-sdk.mjs /path/to/persevie-grimoire-css-js-3.0.0.tgz /path/to/persevie-grimoire-css-js-darwin-arm64-3.0.0.tgz
npm install --offline --ignore-scripts --no-audit --no-fund
npm run check
npm test
npm start
```

Use `npm install`, not `npm ci`: the lock has no entries for the four native
packages of other platforms, which `npm ci` requires.

## Use

Open http://127.0.0.1:4173 after npm start. Edit a Spell class list, apply it,
change the theme, delete/restore a source or close/reopen its session. Northstar
and Fieldnotes keep independent styles. **Try an error** preserves the last accepted
preview and exposes the structured diagnostic; **Restore source** recovers. The
preview uses a fixed dashboard DOM with synthetic data, not executable user HTML.
The Export report button is illustrative.

## HTTP API

The server exposes `GET /api/projects`, `GET /api/projects/:id`, text/plain
`PUT /api/projects/:id/sources/:source`, `DELETE` at the same path, `POST` to
`.../sources/:source/restore`, `.../theme/daylight`, `.../theme/midnight`, and
`.../cancel`, `.../close`, `.../open`. Only northstar/fieldnotes and the five fixed
source IDs are available. Requests use the displayed 127.0.0.1 origin.

A failed engine mutation keeps the last accepted CSS. Correct its affected source
with a higher allocated version, or close/reopen explicitly; unrelated changes do
not silently accept a dirty draft. Theme changes send full settings including the
Scroll definitions. Source text is data; the preview never executes it as HTML/JS.
No Grimoire project config or CSS output file is required.
