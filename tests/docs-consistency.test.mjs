import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import * as lib from '../packages/arksylab-js/src/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const flat = (p) => read(p).replace(/\s+/g, ' ');

const ALL_DOCS = [
  'README.md',
  'packages/arksylab-js/README.md',
  'docs/DECISIONS.md',
  'docs/SPEC-FRAME.md',
  'docs/SYLLABLE-TABLES.md',
  'docs/LINE-FORMATS.md',
  'docs/GAME-HELP.md',
  'docs/GMCP-NOTES.md',
  'docs/ARCHITECTURE.md',
];

test('docs contain no stale or contradictory phrases from earlier drafts', () => {
  const forbidden = [
    'otwarty|haslo',
    'sec. 8.1 still open',
    'parameters to be confirmed',
    'from the end of the payload',
    'K = 1..8',
    'K=1..8',
    'IAC SB GMCP ',
  ];
  for (const doc of ALL_DOCS) {
    const t = flat(doc);
    for (const phrase of forbidden) {
      assert.ok(!t.includes(phrase), `${doc}: stale phrase present: ${phrase}`);
    }
  }
});

test('DECISIONS and READMEs document the local as/ash alias prefix stripping on buildSendLine output', () => {
  for (const doc of ['docs/DECISIONS.md', 'packages/arksylab-js/README.md', 'README.md']) {
    const t = flat(doc).toLowerCase();
    assert.ok(t.includes('buildsendline'), `${doc}: buildSendLine not mentioned`);
    assert.ok(t.includes('as ') && t.includes('ash '), `${doc}: as/ash prefix forms not shown`);
    assert.ok(t.includes('local plugin alias'), `${doc}: missing local plugin alias explanation`);
    assert.ok(t.includes('strip'), `${doc}: missing strip instruction before sending to game`);
  }
  const { wire } = lib.createCodec({ tables: lib.loadDefaultDialects(), profile: lib.arkadiaProfile })
    .encodeForSend('proba', { mode: 'open', dialectId: 0 });
  const line = lib.buildSendLine({ profile: lib.arkadiaProfile, mode: 'open', carrier: 'powiedz', wire });
  assert.ok(line.startsWith('as powiedz '), 'buildSendLine prefix contract changed');
});

test('dative szepnij syntax and live 1.1.1 line shapes are documented', () => {
  for (const doc of ['docs/GAME-HELP.md', 'docs/DECISIONS.md']) {
    const t = flat(doc);
    assert.ok(/dative/i.test(t), `${doc}: missing dative szepnij rule`);
    assert.ok(t.includes('Szepnij komu co?'), `${doc}: missing live error message`);
    assert.ok(t.includes('karczmarzowi'), `${doc}: missing verified dative example`);
  }
  const lf = flat('docs/LINE-FORMATS.md');
  for (const shape of [
    'Mowisz spokojnie:',
    'Krzyczysz spokojnie:',
    'X mowi spokojnie do ciebie:',
    'X mowi spokojnie:',
    'Szepczesz do brodatego bystrookiego mezczyzny:',
  ]) {
    assert.ok(lf.includes(shape), `LINE-FORMATS missing verified shape: ${shape}`);
  }
});

test('GMCP notes specify wire option 201 without literal GMCP token, uncompressed option, and room.info map shape', () => {
  const g = flat('docs/GMCP-NOTES.md');
  assert.ok(g.includes('IAC SB 201 char.info IAC SE'), 'missing exact wire framing IAC SB 201 char.info IAC SE');
  assert.ok(/no literal "GMCP"/i.test(g), 'missing explicit note about absent GMCP text token');
  assert.ok(g.includes('DONT 86'), 'missing DONT 86 uncompressed session option');
  assert.ok(g.includes('map.x') && g.includes('"exits":["dol"]'), 'missing room.info map/exits exact shape');
  assert.ok(g.includes('gora') && g.includes('gore'), 'missing verified up-exit keyword gora vs invalid gore');
});

test('README and DECISIONS state current package version matching package.json', () => {
  const pkgV = JSON.parse(read('packages/arksylab-js/package.json')).version;
  const rootV = JSON.parse(read('package.json')).version;
  assert.equal(pkgV, rootV, 'root and package versions differ');
  const marker = `Current package version: ${pkgV}`;
  for (const doc of ['README.md', 'packages/arksylab-js/README.md', 'docs/DECISIONS.md']) {
    assert.ok(flat(doc).includes(marker), `${doc}: missing or stale "${marker}"`);
  }
});

test('JavaScript code blocks in package README parse as ESM and import only real exported names', () => {
  const md = read('packages/arksylab-js/README.md');
  const blocks = [...md.matchAll(/```js\n([\s\S]*?)```/g)].map(m => m[1]);
  assert.ok(blocks.length >= 3, 'expected at least 3 js code blocks in package README');
  const exportedNames = new Set(Object.keys(lib));
  const dir = mkdtempSync(join(tmpdir(), 'readme-blocks-'));
  try {
    blocks.forEach((code, i) => {
      for (const m of code.matchAll(/import\s*\{([^}]+)\}\s*from\s*'arksylab-js'/g)) {
        for (const rawName of m[1].split(',')) {
          const name = rawName.trim().split(/\s+as\s+/)[0].trim();
          if (!name) continue;
          assert.ok(exportedNames.has(name), `block ${i} imports nonexistent export: ${name}`);
        }
      }
      const file = join(dir, `block-${i}.mjs`);
      writeFileSync(file, code);
      execFileSync(process.execPath, ['--check', file]);
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Markdown tables are contiguous (no prose lines inserted between header and rows)', () => {
  for (const doc of ALL_DOCS) {
    const lines = read(doc).split('\n');
    for (let i = 0; i < lines.length - 1; i++) {
      if (/^\|(\s*:?-+:?\s*\|)+$/.test(lines[i].trim())) {
        assert.ok(lines[i - 1].trim().startsWith('|'), `${doc}:${i + 1} table separator without header row above`);
        assert.ok(lines[i + 1].trim().startsWith('|'), `${doc}:${i + 2} table separator followed by non-table line (table broken)`);
      }
    }
  }
});

test('gmcp request comment in commands.js names telnet option 201 without literal GMCP token', () => {
  const src = read('packages/arksylab-js/src/commands.js');
  assert.ok(!src.includes('IAC SB GMCP'), 'commands.js comment still names a literal GMCP token');
  assert.ok(src.includes('IAC SB 201 <pkg> IAC SE'), 'commands.js comment missing IAC SB 201 framing');
});
