import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lint } from '../scripts/lint_commit_msg.mjs';

test('accepts plain ascii messages', () => {
  assert.deepEqual(lint('Add frame module with header parsing'), []);
  assert.deepEqual(lint('Bump frame specification to 0.4'), []);
  assert.deepEqual(lint('Translate documents to English'), []);
});

test('rejects non-ascii characters', () => {
  assert.ok(lint('Add m\u00f3wi literal').length > 0);
  assert.ok(lint('Fix \u2014 dash').length > 0);
});

test('rejects overlong messages', () => {
  assert.deepEqual(lint('x'.repeat(100)), []);
  assert.ok(lint('x'.repeat(101)).some((p) => p.includes('too long')));
});

test('rejects banned whole words only as whole words', () => {
  for (const bad of ['fala', 'red', 'green', 'hunt', 'lustro', 'interop',
    'mirror', 'e2e', 'dg', 'www', 'harness', 'spec']) {
    assert.ok(lint(`Change the ${bad} now`).some((p) => p.includes('banned')),
      `expected ban of "${bad}"`);
  }
  // substrings and lookalikes are fine
  assert.deepEqual(lint('Add specification section'), []);
  assert.deepEqual(lint('Upgrade dgaming hooks'), []);
  assert.deepEqual(lint('Follow wwww redirection'), []);
  assert.deepEqual(lint('Specify frame layout'), []);
});

test('rejects camelCase', () => {
  assert.ok(lint('Add frameParser module').some((p) => p.includes('camelCase')));
  assert.deepEqual(lint('Add frame parser module'), []);
});

test('rejects fixup and squash markers', () => {
  assert.ok(lint('fixup! earlier commit').length > 0);
  assert.ok(lint('squash! earlier commit').length > 0);
});
