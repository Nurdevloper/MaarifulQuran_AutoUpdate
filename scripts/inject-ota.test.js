const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

test('injects the native updater and aligns the browser version with the OTA release', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maarif-ota-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const source = path.join(root, 'web');
  const output = path.join(root, 'dist_web');
  const inputHtml = [
    '<html><body>',
    "<script>const CURRENT_APP_VERSION = '0.5.0';</script>",
    '<script>function checkRemoteAppUpdate() {}</script>',
    '<main>App content</main>',
    '</body></html>',
  ].join('\n');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source, 'index.html'), inputHtml);

  const injector = path.join(__dirname, 'inject-ota.js');
  const version = '1.0.12';
  execFileSync(process.execPath, [injector, source, output, version], { stdio: 'pipe' });
  const result = fs.readFileSync(path.join(output, 'index.html'), 'utf8');

  assert.match(result, /const CURRENT_APP_VERSION = '1\.0\.12';/);
  assert.match(result, /cap\.registerPlugin\('CapacitorUpdater'\)/);
  assert.match(result, /updater\.next\(\{ id: bundle\.id \}\)/);
  assert.ok(result.indexOf("localStorage.setItem('maarif_ota_ver', data.version)") < result.indexOf('await updater.reload()'));
  assert.match(result, /https:\/\/nurdevloper\.github\.io\/MaarifulQuran_AutoUpdate\/version\.json/);
  assert.equal((result.match(/MAARIF_OTA_INJECTED/g) || []).length, 1);
  assert.equal(fs.readFileSync(path.join(source, 'index.html'), 'utf8'), inputHtml);

  execFileSync(process.execPath, [injector, source, output, version], { stdio: 'pipe' });
  assert.equal(fs.readFileSync(path.join(output, 'index.html'), 'utf8'), result);
});

test('fails clearly when the input directory has no index.html', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maarif-ota-missing-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = path.join(root, 'web');
  fs.mkdirSync(source);

  assert.throws(() => execFileSync(process.execPath, [
    path.join(__dirname, 'inject-ota.js'),
    source,
    path.join(root, 'dist_web'),
    '1.0.1',
  ], { stdio: 'pipe' }));
});
