// Prepare a Firefox-only tree and stage signed assets for GitHub Releases.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { firefoxManifest, GECKO_ID } = require('../package-extension');
const assert = require('node:assert/strict');

function release(tag, base) {
  assert.match(tag, /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const version = tag.slice(1);
  assert(version.split('.').every(n => Number(n) <= 65535));
  const manifest = firefoxManifest(require('../manifest.json'));
  manifest.version = version;
  const filename = 'nu-sheddit-' + version + '.xpi';
  if (!base) return { manifest, filename };
  const url = new URL(base);
  assert(url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash,
    'UPDATE_BASE must be an HTTPS directory without credentials or query parameters');
  const root = url.href.replace(/\/$/, '');
  manifest.browser_specific_settings.gecko.update_url = root + '/updates.json';
  const update = { version, update_link: root + '/' + filename };
  return { manifest, filename, update };
}

function stage(action, tag, base) {
  const { manifest, filename, update } = release(tag, base);
  const json = data => JSON.stringify(data, null, 2) + '\n';
  if (action === 'prepare') {
    fs.mkdirSync('dist/firefox');
    execFileSync('unzip', ['-q', 'dist/sheddit-firefox.zip', '-d', 'dist/firefox']);
    fs.writeFileSync('dist/firefox/manifest.json', json(manifest));
    return;
  }
  assert.equal(action, 'publish');
  const files = fs.readdirSync('dist/signed').filter(f => f.endsWith('.xpi'));
  assert.equal(files.length, 1);
  const path = 'dist/signed/' + files[0];
  const read = file => execFileSync('unzip', ['-p', path, file]);
  assert.deepEqual(JSON.parse(read('manifest.json')), manifest);
  assert(read('META-INF/mozilla.rsa').length > 0, 'Missing Mozilla signature');
  fs.copyFileSync(path, 'dist/site/' + filename, fs.constants.COPYFILE_EXCL);
  if (!update) return;
  const feed = 'dist/site/updates.json';
  update.update_hash = 'sha256:' + require('node:crypto').createHash('sha256')
    .update(fs.readFileSync(path)).digest('hex');
  fs.writeFileSync(feed, json({ addons: { [GECKO_ID]: { updates: [update] } } }));
}
if (require.main === module) stage(process.argv[2], process.env.RELEASE_TAG, process.env.UPDATE_BASE);
module.exports = { release };
