'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const failures = [];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function assert(condition, message) {
  if (!condition) failures.push(message);
}

function walk(dir, predicate, files = []) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(relative, predicate, files);
    } else if (predicate(relative)) {
      files.push(relative);
    }
  }
  return files;
}

const html = read('index.html');
const packageJson = JSON.parse(read('package.json'));

const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
assert(duplicateIds.length === 0, `Duplicate IDs found: ${[...new Set(duplicateIds)].join(', ')}`);

assert(!html.includes('unsafe-inline'), 'CSP must not allow unsafe-inline.');
assert(!/https?:\/\//.test(html), 'index.html must not load remote runtime assets.');
assert(html.includes("object-src 'none'"), 'CSP should block object embeds.');
assert(html.includes("base-uri 'self'"), 'CSP should restrict base-uri.');

assert(html.includes('class="skip-link"'), 'Skip link is missing.');
assert(html.includes('aria-modal="true"'), 'Modal ARIA metadata is missing.');
assert(html.includes('role="progressbar"'), 'Calculator progressbar role is missing.');
assert(html.includes('aria-hidden="true"'), 'Inactive sections should expose aria-hidden state.');

assert(Object.keys(packageJson.dependencies || {}).length === 0, 'Runtime dependencies should stay empty.');

for (const relative of walk('js', (file) => file.endsWith('.js'))) {
  const content = read(relative);
  assert(!/\beval\s*\(/.test(content), `${relative} uses eval().`);
  assert(!/\bnew\s+Function\b/.test(content), `${relative} uses new Function().`);
  assert(!/\bdocument\.write\s*\(/.test(content), `${relative} uses document.write().`);
}

if (failures.length > 0) {
  console.error('Static audit failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('Static audit passed.');
