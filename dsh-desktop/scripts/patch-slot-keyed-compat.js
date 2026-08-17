'use strict';

// Keep rc.6 browser plugins working after rc.7 split keyed-slot `key` from
// list-slot `id`. The transform is shared by development, packaging, desktop
// boot, update overlays, and WSL sync.

const fs = require('node:fs');
const path = require('node:path');
const { applyPatchToFiles } = require('./lib/patch-engine');
const {
  SLOT_KEY_COMPAT_PKG_REL,
  transformLegacySlotKey,
} = require('./lib/runtime-patches');

function patchSlotKeyedCompat(nmRoot, log = () => {}) {
  const file = path.join(nmRoot, '@deepseek-ai', SLOT_KEY_COMPAT_PKG_REL);
  if (!fs.existsSync(file)) return 0;
  return applyPatchToFiles({
    prefix: 'keyed slot 旧插件兼容补丁',
    files: [file],
    log,
    transform: transformLegacySlotKey,
    alreadyLog: (target) => '已应用，跳过 ' + target,
    doneLog: (target) => '已兼容旧插件的 keyed slot id ' + target,
    anchorLog: log,
    failLog: (target, error) => 'keyed slot 旧插件兼容补丁失败(' + target + '): ' + error.message,
  });
}

module.exports = { patchSlotKeyedCompat };

if (require.main === module) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'node_modules'));
  const changed = patchSlotKeyedCompat(root, (message) => console.log(message));
  console.log(`keyed slot 旧插件兼容补丁: ${changed > 0 ? '已应用' : '无变化'}`);
}
