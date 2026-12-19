const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(process.argv[2] || 'web');
const outDir = path.resolve(process.argv[3] || 'dist_web');
const version = process.argv[4] || '1.0.0';
const baseUrl = 'https://nurdevloper.github.io/MaarifulQuran_AutoUpdate';

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(srcDir, outDir, { recursive: true });

const indexPath = path.join(outDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error('ERROR: index.html not found in', srcDir);
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');
const browserVersionPattern = /const CURRENT_APP_VERSION = ['"][^'"]+['"];/;
if (html.includes('checkRemoteAppUpdate')) {
  if (!browserVersionPattern.test(html)) {
    console.error('ERROR: checkRemoteAppUpdate is missing CURRENT_APP_VERSION in', indexPath);
    process.exit(1);
  }
  html = html.replace(browserVersionPattern, `const CURRENT_APP_VERSION = '${version}';`);
}

const otaScript = `
<!-- MAARIF_OTA_INJECTED -->
<script>
(function() {
  var checking = false;

  async function runOtaCheck() {
    if (checking) return;
    checking = true;
    try {
      var cap = window.Capacitor;
      if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return;
      var updater = cap.Plugins && cap.Plugins.CapacitorUpdater;
      if (!updater) {
        if (typeof cap.registerPlugin !== 'function' || !cap.isPluginAvailable('CapacitorUpdater')) {
          throw new Error('CapacitorUpdater native plugin is unavailable');
        }
        updater = cap.registerPlugin('CapacitorUpdater');
      }
      await updater.notifyAppReady();

      var currentVer = localStorage.getItem('maarif_ota_ver') || '${version}';
      var resp = await fetch('${baseUrl}/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!resp.ok) return;
      var data = await resp.json();
      if (!data || !data.version || !data.url) return;

      if (data.version !== currentVer) {
        var bundle = await updater.download({ url: data.url, version: data.version });
        if (!bundle || !bundle.id) throw new Error('OTA download did not return a bundle ID');
        await updater.next({ id: bundle.id });
        localStorage.setItem('maarif_ota_ver', data.version);
        await updater.reload();
      }
    } catch (e) {
      console.error('[Maarif OTA] Update check failed:', e);
    } finally {
      checking = false;
    }
  }

  function startOtaCheck() {
    setTimeout(runOtaCheck, 1500);
    setInterval(runOtaCheck, 60000);
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    startOtaCheck();
  } else {
    window.addEventListener('DOMContentLoaded', startOtaCheck, { once: true });
  }
})();
</script>
`;

if (!html.includes('MAARIF_OTA_INJECTED')) {
  if (html.includes('</body>')) {
    html = html.replace('</body>', otaScript + '\n</body>');
  } else {
    html += '\n' + otaScript;
  }
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Injected OTA updater script into dist_web/index.html for version', version);
}
