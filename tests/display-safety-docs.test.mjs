import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const norm = (p) => readFileSync(join(root, p), 'utf8').replace(/\s+/g, ' ');

const DOCS = [
  'docs/DECISIONS.md',
  'README.md',
  'packages/arksylab-js/README.md',
  'docs/ARCHITECTURE.md',
  'docs/LINE-FORMATS.md',
];

test('every adapter-facing document states the untrusted text rendering rule', () => {
  for (const doc of DOCS) {
    const t = norm(doc);
    assert.ok(t.includes('untrusted input'), `${doc}: missing untrusted input rule`);
    assert.ok(t.includes('textContent'), `${doc}: missing textContent rendering rule`);
    assert.match(t, /never[^;]{0,200}innerHTML/i, `${doc}: missing innerHTML prohibition`);
    assert.ok(t.includes('text nodes') || t.includes('DOM text'), `${doc}: missing DOM text node alternative`);
  }
});

test('normative DECISIONS rule blocks HTML sinks and Mudlet tag parsing', () => {
  const t = norm('docs/DECISIONS.md');
  assert.ok(t.includes('insertAdjacentHTML'), 'DECISIONS: insertAdjacentHTML sink not listed');
  assert.ok(t.includes('literal text'), 'DECISIONS: Mudlet literal text rule missing');
});

test('package README processLine example warns about textContent at the call site', () => {
  const readme = readFileSync(join(root, 'packages/arksylab-js/README.md'), 'utf8');
  const idx = readme.indexOf('const res = codec.processLine');
  assert.notEqual(idx, -1, 'processLine example missing');
  assert.ok(readme.slice(idx, idx + 700).includes('textContent'), 'missing textContent warning after processLine');
  assert.ok(readme.slice(idx, idx + 700).includes('innerHTML'), 'missing innerHTML warning after processLine');
});
