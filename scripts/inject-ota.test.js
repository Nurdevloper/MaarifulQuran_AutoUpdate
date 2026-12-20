const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const createOtaManifest = require('./create-ota-manifest');

async function runBrowserVersionCheck(currentVersion, release) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'web', 'index.html'), 'utf8');
  const start = html.indexOf('async function checkRemoteAppUpdate() {');
  const end = html.indexOf("window.addEventListener('load'", start);
  assert.notEqual(start, -1, 'browser update check exists');
  assert.notEqual(end, -1, 'browser update check is registered');

  const timeouts = [];
  const navigations = [];
  const values = new Map();
  const context = {
    location: {
      protocol: 'https:',
      href: 'https://example.test/?v=old',
      replace: (url) => navigations.push(url),
    },
    fetch: async () => ({ ok: true, json: async () => release }),
    sessionStorage: {
      getItem: (key) => values.get(key),
      setItem: (key, value) => values.set(key, value),
    },
    caches: { keys: async () => [], delete: async () => true },
    navigator: { serviceWorker: { getRegistrations: async () => [] } },
    setTimeout: (callback) => {
      timeouts.push(callback);
      return timeouts.length;
    },
    showToast: () => {},
    URL,
    window: {},
    console,
  };
  const checker = html.slice(start, end);
  await vm.runInNewContext(
    `(async () => { const CURRENT_APP_VERSION = ${JSON.stringify(currentVersion)}; ${checker}; await checkRemoteAppUpdate(); })()`,
    context,
  );
  return { timeouts, navigations };
}

test('injects the native updater and aligns the browser version with the OTA release', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maarif-ota-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const source = path.join(root, 'web');
  const output = path.join(root, 'dist_web');
  const inputHtml = [
    '<html><head><script src="cdn.js"></script></head><body>',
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
  assert.ok(result.indexOf('MAARIF_OTA_INJECTED') < result.indexOf('<script src="cdn.js">'));
  assert.match(result, /cap\.registerPlugin\('CapacitorUpdater'\)/);
  assert.match(result, /appReadyPromise = updater\.notifyAppReady\(\)/);
  assert.match(result, /await updater\.current\(\)/);
  assert.match(result, /await updater\.set\(\{ id: bundle\.id \}\)/);
  assert.doesNotMatch(result, /maarif_ota_ver/);
  assert.match(result, /https:\/\/nurdevloper\.github\.io\/MaarifulQuran_AutoUpdate\/version\.json/);
  assert.equal((result.match(/MAARIF_OTA_INJECTED/g) || []).length, 1);
  assert.equal(fs.readFileSync(path.join(source, 'index.html'), 'utf8'), inputHtml);

  execFileSync(process.execPath, [injector, source, output, version], { stdio: 'pipe' });
  assert.equal(fs.readFileSync(path.join(output, 'index.html'), 'utf8'), result);
});

test('browser update check compares the target bundle version, not the bootstrap version', async () => {
  const currentRelease = await runBrowserVersionCheck('1.0.12.1', {
    version: '1.0.12-bootstrap',
    targetVersion: '1.0.12.1',
  });
  assert.equal(currentRelease.timeouts.length, 0);
  assert.equal(currentRelease.navigations.length, 0);

  const newerRelease = await runBrowserVersionCheck('1.0.12.1', {
    version: '1.0.13-bootstrap',
    targetVersion: '1.0.13.1',
  });
  assert.equal(newerRelease.timeouts.length, 1);
  newerRelease.timeouts[0]();
  assert.equal(new URL(newerRelease.navigations[0]).searchParams.get('v'), '1.0.13.1');
});

test('retries an update when local storage is ahead of the active native bundle', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maarif-ota-retry-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const source = path.join(root, 'web');
  const output = path.join(root, 'dist_web');
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source, 'index.html'), [
    '<html><body>',
    "const CURRENT_APP_VERSION = '0.5.0';",
    'function checkRemoteAppUpdate() {}',
    '</body></html>',
  ].join('\n'));

  const injector = path.join(__dirname, 'inject-ota.js');
  execFileSync(process.execPath, [injector, source, output, '1.0.8'], { stdio: 'pipe' });
  const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
  const script = html.match(/<!-- MAARIF_OTA_INJECTED -->\s*<script>([\s\S]*?)<\/script>/);
  assert.ok(script, 'injected native updater script is present');

  const calls = [];
  let runCheck;
  const updater = {
    notifyAppReady: async () => calls.push('ready'),
    current: async () => {
      calls.push('current');
      return { bundle: { id: 'old-bundle', version: '1.0.6' } };
    },
    download: async (options) => {
      calls.push(['download', options]);
      return { id: 'new-bundle' };
    },
    set: async (options) => calls.push(['set', options]),
  };
  let localStorageReads = 0;
  const statusElement = { textContent: '', classList: { remove: () => {} } };
  const context = {
    window: {
      Capacitor: {
        isNativePlatform: () => true,
        Plugins: { CapacitorUpdater: updater },
      },
    },
    document: {
      readyState: 'complete',
      visibilityState: 'visible',
      getElementById: () => statusElement,
      addEventListener: () => {},
    },
    setTimeout: (callback) => {
      runCheck = callback;
      return 1;
    },
    setInterval: () => 1,
    fetch: async () => ({
      ok: true,
      json: async () => ({
        version: '1.0.8-bootstrap',
        targetVersion: '1.0.8.1',
        url: 'https://example.com/bootstrap.zip',
        bundleUrl: 'https://example.com/bundle.zip',
        manifest: [{
          file_name: 'index.html',
          file_hash: 'abc123',
          download_url: 'https://example.com/index.html',
        }],
      }),
    }),
    localStorage: {
      getItem: () => {
        localStorageReads += 1;
        return '1.0.8';
      },
      setItem: () => assert.fail('native update version must not be cached in localStorage'),
    },
    Date,
    console,
  };

  vm.runInNewContext(script[1], context);
  assert.equal(typeof runCheck, 'function');
  assert.equal(calls[0], 'ready');
  await runCheck();

  assert.equal(localStorageReads, 0);
  assert.equal(calls[0], 'ready');
  assert.equal(calls[1], 'current');
  assert.deepEqual(JSON.parse(JSON.stringify(calls[2])), ['download', {
    url: 'https://example.com/bundle.zip',
    version: '1.0.8.1',
    manifest: [{
      file_name: 'index.html',
      file_hash: 'abc123',
      download_url: 'https://example.com/index.html',
    }],
  }]);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[3])), ['set', { id: 'new-bundle' }]);
  assert.equal(statusElement.textContent, 'আপডেট প্রস্তুত: 1.0.8.1 — অ্যাপ রিলোড হচ্ছে...');
});

test('creates a sorted hash manifest and excludes deployment-only files', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maarif-ota-manifest-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'pages'));
  fs.writeFileSync(path.join(root, 'index.html'), 'home');
  fs.writeFileSync(path.join(root, 'pages', 'page_001.webp'), 'page');
  fs.writeFileSync(path.join(root, '.nojekyll'), '');
  fs.writeFileSync(path.join(root, 'bundle.zip'), 'archive');
  fs.writeFileSync(path.join(root, 'bootstrap.zip'), 'bootstrap');
  fs.writeFileSync(path.join(root, 'version.json'), '{}');
  const indexHash = crypto.createHash('sha256').update('home').digest('hex');
  const pageHash = crypto.createHash('sha256').update('page').digest('hex');

  assert.deepEqual(createOtaManifest(root, 'https://example.com/app'), [
    {
      file_name: 'index.html',
      file_hash: indexHash,
      download_url: `https://example.com/app/index.html?v=${indexHash}`,
    },
    {
      file_name: 'pages/page_001.webp',
      file_hash: pageHash,
      download_url: `https://example.com/app/pages/page_001.webp?v=${pageHash}`,
    },
  ]);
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
