// The feed follows the latest release. Every feed entry points to a specific tag.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { firefoxManifest, GECKO_ID } = require('../package-extension');

const releases = 'https://github.com/SpookyRoger/nu-sheddit/releases';
const feedUrl = releases + '/latest/download/updates.json';

function versionOf(tag) {
  assert.match(tag, /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const version = tag.slice(1);
  assert(version.split('.').every(n => Number(n) <= 65535));
  return version;
}

function release(tag, previous) {
  const version = versionOf(tag);
  if (previous) {
    assert(version.localeCompare(versionOf(previous), 'en', { numeric: true }) > 0,
      'The release version must increase');
  }
  const manifest = firefoxManifest(require('../manifest.json'));
  manifest.version = version;
  manifest.browser_specific_settings.gecko.update_url = feedUrl;
  const filename = 'nu-sheddit-' + version + '.xpi';
  const update = { version, update_link: releases + '/download/' + tag + '/' + filename };
  return { manifest, filename, update };
}

function stage(action, tag, previous) {
  const { manifest, filename, update } = release(tag, previous);
  const json = data => JSON.stringify(data, null, 2) + '\n';
  if (action === 'prepare') {
    fs.mkdirSync('dist/firefox');
    execFileSync('unzip', ['-q', 'dist/sheddit-firefox.zip', '-d', 'dist/firefox']);
    fs.writeFileSync('dist/firefox/manifest.json', json(manifest));
    return;
  }
  assert.equal(action, 'publish');
  const files = fs.readdirSync('dist/signed').filter(f => f.endsWith('.xpi'));
  assert.equal(files.length, 1, 'Expected exactly one XPI from web-ext sign');
  const path = 'dist/signed/' + files[0];
  const read = file => execFileSync('unzip', ['-p', path, file], { stdio: ['ignore', 'pipe', 'pipe'] });
  assert.deepEqual(JSON.parse(read('manifest.json')), manifest);
  // Sanity check only. Firefox verifies Mozilla's signature upon installation.
  assert(read('META-INF/mozilla.rsa').length > 0, 'Missing Mozilla signature');
  fs.mkdirSync('dist/site');
  fs.copyFileSync(path, 'dist/site/' + filename, fs.constants.COPYFILE_EXCL);
  update.update_hash = 'sha256:' + createHash('sha256').update(fs.readFileSync(path)).digest('hex');
  fs.writeFileSync('dist/site/updates.json', json({ addons: { [GECKO_ID]: { updates: [update] } } }));
}
if (require.main === module) stage(process.argv[2], process.env.RELEASE_TAG, process.env.PREVIOUS_TAG);
module.exports = { release };
