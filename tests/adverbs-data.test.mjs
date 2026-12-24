import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ARKADIA_ADVERBS } from '../packages/arksylab-js/src/profile/arkadia-adverbs.js';
import { arkadiaProfile } from '../packages/arksylab-js/src/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function extractAdverbsFromHelp(markdown) {
  const body = markdown.split('```text\n')[1].split('\n```')[0];
  const section = body.split('\nPRZYSLOWKI\n')[1];
  const out = [];
  for (const line of section.split('\n')) {
    const clean = line.replace(/\f/g, '').trim();
    if (!clean) continue;
    for (const part of clean.split(/[ \t]{2,}/)) {
      const p = part.trim();
      if (p) out.push(p);
    }
  }
  return [...new Set(out)].sort();
}

test('ARKADIA_ADVERBS has 1274 unique sorted ASCII entries and matches help document', () => {
  assert.equal(ARKADIA_ADVERBS.length, 1274);
  assert.equal(new Set(ARKADIA_ADVERBS).size, 1274);
  assert.ok(Object.isFrozen(ARKADIA_ADVERBS));
  for (const a of ARKADIA_ADVERBS) assert.match(a, /^[a-z]+( [a-z]+)?$/);
  const sorted = [...ARKADIA_ADVERBS].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  assert.deepEqual([...ARKADIA_ADVERBS], sorted);
  assert.equal(ARKADIA_ADVERBS.filter((a) => a.includes(' ')).length, 227);

  const md = readFileSync(join(root, 'docs', 'GAME-HELP-ADVERBS.md'), 'utf8');
  assert.deepEqual(extractAdverbsFromHelp(md), [...ARKADIA_ADVERBS]);
  assert.equal(arkadiaProfile.adverbs, ARKADIA_ADVERBS);
});
