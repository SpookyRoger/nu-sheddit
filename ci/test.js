const { release } = require('./release');
const assert = require('node:assert/strict');
const base = 'https://example.org/nu-sheddit/';
const { manifest, update, filename } = release('v1.2.3', base);
assert.equal(manifest.version, '1.2.3');
assert.equal(manifest.browser_specific_settings.gecko.update_url, base + 'updates.json');
assert.equal(update.version, manifest.version);
assert.equal(update.update_link, base + filename);
assert(!JSON.stringify(manifest).includes('core/update.js'));
for (const bad of ['v1', 'v01.2.3', 'v1.2.3-beta', 'v65536.0.0']) assert.throws(() => release(bad, base));
for (const bad of ['http://example.org', 'https://user:pass@example.org', base+'?token=a'])
  assert.throws(() => release('v1.2.3', bad));
const manual = release('v1.0.0', '');
assert(!manual.manifest.browser_specific_settings.gecko.update_url);
assert.equal(manual.manifest.browser_specific_settings.gecko.id, manifest.browser_specific_settings.gecko.id);
assert.deepEqual(manifest.background.scripts, ['src/core/settings.js', 'src/core/background.js']);
