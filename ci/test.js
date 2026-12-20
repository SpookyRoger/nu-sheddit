const { release } = require('./release');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { createHash } = require('node:crypto');
const base = 'https://github.com/SpookyRoger/nu-sheddit/releases/';
const { manifest, update, filename } = release('v1.2.3', 'v1.2.2');
const gecko = manifest.browser_specific_settings.gecko;
assert.equal(gecko.id, 'nu-sheddit-8c2cf717@spookyroger.github.io');
assert.equal(gecko.update_url, base + 'latest/download/updates.json');
assert.equal(manifest.version, '1.2.3');
assert.equal(update.version, manifest.version);
assert.equal(update.update_link, base + 'download/v1.2.3/nu-sheddit-1.2.3.xpi');
assert(!JSON.stringify(manifest).includes('core/update.js'));
assert.deepEqual(manifest.background.scripts, ['src/core/settings.js', 'src/core/background.js']);
for (const bad of ['v1', 'v01.2.3', 'v1.2.3-beta', 'v65536.0.0', 'v1.0.0/other'])
  assert.throws(() => release(bad));
for (const previous of ['v1.2.3', 'v1.2.10', 'v2.0.0'])
  assert.throws(() => release('v1.2.3', previous));
release('v1.10.0', 'v1.9.9');

// Exercise staging with a disposable package, without calling Mozilla or GitHub.
const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'nu-release-'));
const run = (command, args) => execFileSync(command, args, {
  cwd, env: { ...process.env, RELEASE_TAG: 'v1.2.3', PREVIOUS_TAG: '' },
  stdio: ['ignore', 'pipe', 'pipe']
});
const stage = action => run(process.execPath, [require.resolve('./release'), action]);
try {
  fs.mkdirSync(path.join(cwd, 'dist/signed'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'manifest.json'), '{}');
  run('zip', ['-q', 'dist/sheddit-firefox.zip', 'manifest.json']);
  stage('prepare');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(cwd, 'dist/firefox/manifest.json'))), manifest);
  run('zip', ['-qj', 'dist/signed/test.xpi', 'dist/firefox/manifest.json']);
  assert.throws(() => stage('publish'));
  fs.mkdirSync(path.join(cwd, 'META-INF'));
  fs.writeFileSync(path.join(cwd, 'META-INF/mozilla.rsa'), 'test fixture only');
  run('zip', ['-q', 'dist/signed/test.xpi', 'META-INF/mozilla.rsa']);
  stage('publish');
  const xpi = fs.readFileSync(path.join(cwd, 'dist/site', filename));
  const feed = JSON.parse(fs.readFileSync(path.join(cwd, 'dist/site/updates.json')));
  const hash = 'sha256:' + createHash('sha256').update(xpi).digest('hex');
  assert.deepEqual(feed.addons[gecko.id].updates, [{ ...update, update_hash: hash }]);
} finally {
  fs.rmSync(cwd, { recursive: true, force: true });
}
