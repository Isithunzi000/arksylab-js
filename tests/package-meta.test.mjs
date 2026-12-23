import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'packages', 'arksylab-js');
const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
const rootPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

test('package ships its MIT LICENSE file identical to the repository LICENSE', () => {
  const lic = join(pkgDir, 'LICENSE');
  assert.ok(existsSync(lic), 'package LICENSE missing');
  const rootLic = readFileSync(join(root, 'LICENSE'));
  assert.ok(readFileSync(lic).equals(rootLic));
  assert.ok(pkg.files.includes('LICENSE'));
  assert.ok(pkg.files.some((f) => f.replace(/\/$/, '') === 'src'));
});

test('package metadata matches the published sibling libraries convention', () => {
  assert.equal(pkg.name, 'arksylab-js');
  assert.equal(pkg.private, undefined);
  assert.equal(pkg.version, '1.2.0');
  assert.equal(rootPkg.version, pkg.version);
  assert.equal(pkg.author, 'Isithunzi000');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.repository?.type, 'git');
  assert.match(pkg.repository?.url ?? '', /github\.com\/Isithunzi000\/arksylab-js/);
  assert.ok(Array.isArray(pkg.keywords) && pkg.keywords.length >= 10);
  for (const kw of [
    'arkadia', 'mud', 'mudlet', 'dargoth', 'www', 'camouflage',
    'steganography', 'encryption', 'syllable', 'syllables', 'speech',
  ]) {
    assert.ok(pkg.keywords.includes(kw), `missing keyword ${kw}`);
  }
  assert.match(pkg.description, /Zero dependencies.*ESM.*Node >= 18/);
});

test('package scripts guard prepublish with a portable glob test run', () => {
  assert.equal(pkg.scripts.test, 'node --test test/*.test.mjs');
  assert.equal(pkg.scripts.prepublishOnly, 'node --test test/*.test.mjs');
});

test('exports cover the root entry, profiles, src and package.json', () => {
  assert.equal(pkg.main, './src/index.js');
  for (const sub of ['.', './src/*', './package.json', './profile/arkadia', './profile/generic']) {
    assert.ok(pkg.exports[sub], `missing export ${sub}`);
  }
});


test('package README uses absolute URLs instead of monorepo-relative links', () => {
  const readme = readFileSync(join(pkgDir, 'README.md'), 'utf8');
  assert.ok(!readme.includes('](../../'), 'relative ../../ link breaks on npmjs');
});
