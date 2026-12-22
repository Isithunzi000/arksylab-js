# Architecture - ArkSylab

Status: 2026-12-22. Rewritten for the library-vendor model (earlier:
a monorepo with per-client directories). This document describes the
flows; design decisions live in DECISIONS, the frame format in
SPEC-FRAME.

## Repositories

1. `arksylab-js` (this repo) - the protocol source of truth:
   normative documents, syllable tables (`vectors/`), the core library
   (`packages/arksylab-js` - from stage 1), tests, CI. Core releases
   are semver tags (`vX.Y.Z`).
2. `arkadia-dargoth-arksylab` - the Dargoth client plugin: a thin
   adapter + vendoring of the pinned core + guard tests.
3. `www-arkadia_arksylab` - the WWW client plugin: the same way.
4. `arkadia-mudlet-arksylab` - the Lua port (Mudlet 5.0.1, Lua 5.1.5);
   implements the protocol from scratch 1:1 against the frozen binary
   test vectors, pinned by hashes.

## The vendor model (on the proven arkszept-js pattern)

- The core is developed ONLY in `arksylab-js`. Every core release is a
  tag.
- A client repo holds `LIBRARY-PIN.json` (tag, commit, sha256 of every
  vendored file) and `scripts/vendor_library.py`: it downloads the tag
  tarball (codeload), verifies the sha256 of every file BEFORE writing
  anything (fail-closed - on any mismatch nothing is overwritten),
  copies the core files into the repo. Idempotent: the same pin + the
  same tag always produce the same bytes.
- Guard tests in the client repo watch vendoring consistency with the
  pin (on the `library_vendor.test.mjs` and `shared_core_files.test.mjs`
  pattern from the ArkSzept port). A client never edits vendored core
  files locally - a change goes through a tag in the library.
- Update flow: a tag in `arksylab-js` -> a pin bump in the client repo
  -> re-vendor -> green tests -> client release.

## Why this way

- The Dargoth and WWW clients share the JS core 1:1 - one
  implementation of the cryptography and encoding, two thin adapters
  (GMCP, storage, UI).
- Mudlet (Lua) does not consume JS - a separate protocol
  implementation in Lua, developed only against the library's test
  vectors; the vectors are kept in the Mudlet repo with hash pins, so
  a JS/Lua divergence is caught by CI, not by a player in the field.
- The per-client publication machinery is identical to the proven
  ArkSzept pattern (pin, vendor, guard tests, release chain) - zero
  new invention.

## Publication chains (verified earlier)

- Dargoth: `arkadia-package-publish` (OIDC), zip from GitHub Release
  assets; zip version == PLUGIN_VERSION == plugin.json.
- WWW: xpi/zip via AMO/Pages (the `www-arkadia_cal` pattern).
- Mudlet: a `sources.json` entry -> packages.mudlet.org trusted
  publishing.
- Publication on every channel only on the owner's explicit order; a
  working version ends at a GitHub Release. One version `vX.Y.Z` for
  all artifacts; the tag and release are created in the client repo.

## Rules shared by all repos

- Zero sensitive data and profanity (standing rules, see README).
- Content maintained at a safe-to-publish standard.
- Red->green: the RED proof is produced locally, never by CI; CI only
  confirms.
- Commit messages ASCII, short, no slang.
- Adapter display safety: decoded content is untrusted input - client
  adapters render `content` / `line` as DOM text nodes or `textContent`
  in HTML clients, never `innerHTML` (and literal text without tag
  parsing in Mudlet). Normative rule: DECISIONS sec. 4.

