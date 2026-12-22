// lint_commit_msg.mjs - commit message guard (repository rule):
// ASCII only, at most 100 chars, no banned whole words, no camelCase.
// Usage: node scripts/lint_commit_msg.mjs <message-file | ->, or the
// message in argv joined. Exit 0 = ok, 1 = violations (printed).

const BANNED_WORDS = [
  'fala', 'red', 'green', 'hunt', 'lustro', 'interop', 'mirror', 'e2e',
  'dg', 'www', 'harness', 'spec',
];

function lint(message) {
  const problems = [];
  if (message.length === 0) problems.push('empty message');
  if (message.length > 100) problems.push(`too long: ${message.length} > 100`);
  if (/[^\x20-\x7e]/.test(message)) problems.push('non-ascii characters');
  const lower = message.toLowerCase();
  for (const word of BANNED_WORDS) {
    const re = new RegExp(`\\b${word}\\b`);
    if (re.test(lower)) problems.push(`banned word: ${word}`);
  }
  if (/[a-z][A-Z]/.test(message)) problems.push('camelCase detected');
  if (/\bfixup\b|\bsquash\b/i.test(message)) problems.push('fixup/squash marker');
  return problems;
}

export { lint };

if (process.argv[1]?.endsWith('lint_commit_msg.mjs')) {
  const arg = process.argv[2];
  let message;
  if (arg === '-') {
    const { readFileSync } = await import('node:fs');
    message = readFileSync(0, 'utf8').trim();
  } else if (arg) {
    message = process.argv.slice(2).join(' ');
  } else {
    console.error('usage: lint_commit_msg.mjs <message-file | - | message...>');
    process.exit(2);
  }
  const problems = lint(message.trim());
  if (problems.length > 0) {
    for (const p of problems) console.error(`lint: ${p}`);
    process.exit(1);
  }
}
