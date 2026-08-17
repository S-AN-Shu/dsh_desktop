'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { decodeUtf8Strict, verifyPackagedEntrypoint } = require('../lib/package-integrity');

function tmpdir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-package-integrity-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('package integrity: valid UTF-8 entrypoint passes byte and syntax checks', (t) => {
  const dir = tmpdir(t);
  const source = path.join(dir, 'source.js');
  const packaged = path.join(dir, 'packaged.js');
  const content = "'use strict';\nconsole.log('启动正常');\n";
  fs.writeFileSync(source, content, 'utf8');
  fs.writeFileSync(packaged, content, 'utf8');
  const result = verifyPackagedEntrypoint(source, packaged);
  assert.strictEqual(result.bytes, Buffer.byteLength(content));
});

test('package integrity: rejects GBK-like invalid UTF-8 bytes', () => {
  assert.throws(
    () => decodeUtf8Strict(Buffer.from([0x27, 0xc6, 0xf4, 0xb6, 0xaf, 0x27]), 'main.js'),
    /not valid UTF-8/,
  );
});

test('package integrity: rejects changed or syntactically torn packaged main', (t) => {
  const dir = tmpdir(t);
  const source = path.join(dir, 'source.js');
  const packaged = path.join(dir, 'packaged.js');
  fs.writeFileSync(source, "console.log('ok');\n", 'utf8');
  fs.writeFileSync(packaged, "console.log('changed');\n", 'utf8');
  assert.throws(() => verifyPackagedEntrypoint(source, packaged), /differs from source bytes/);

  fs.writeFileSync(source, "console.log('torn'\n", 'utf8');
  fs.copyFileSync(source, packaged);
  assert.throws(() => verifyPackagedEntrypoint(source, packaged), /failed syntax check/);
});
