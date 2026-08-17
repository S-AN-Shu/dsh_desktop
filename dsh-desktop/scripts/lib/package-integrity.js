'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function decodeUtf8Strict(bytes, file) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    throw new Error('packaged entrypoint is not valid UTF-8: ' + file + ': ' + error.message);
  }
}

function verifyPackagedEntrypoint(sourceFile, packagedFile, node = process.execPath) {
  const sourceBytes = fs.readFileSync(sourceFile);
  const packagedBytes = fs.readFileSync(packagedFile);
  decodeUtf8Strict(sourceBytes, sourceFile);
  decodeUtf8Strict(packagedBytes, packagedFile);
  if (!sourceBytes.equals(packagedBytes)) {
    throw new Error('packaged entrypoint differs from source bytes: ' + packagedFile);
  }
  const checked = spawnSync(node, ['--check', packagedFile], {
    encoding: 'utf8',
    windowsHide: true,
  });
  if (checked.status !== 0) {
    throw new Error('packaged entrypoint failed syntax check: ' + packagedFile + '\n' + (checked.stderr || checked.stdout || '').trim());
  }
  return { bytes: packagedBytes.length, file: path.resolve(packagedFile) };
}

module.exports = { decodeUtf8Strict, verifyPackagedEntrypoint };
