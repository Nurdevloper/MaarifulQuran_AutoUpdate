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
  var updateErrorShown = false;
  var updater = null;
  var appReadyPromise = null;

  function setOtaStatus(message) {
    var status = document.getElementById('otaUpdateStatus');
    if (!status) return;
    status.textContent = message;
    status.classList.remove('hidden');
  }

  function initializeNativeUpdater() {
    var cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return false;

    updater = cap.Plugins && cap.Plugins.CapacitorUpdater;
    if (!updater) {
      if (typeof cap.registerPlugin !== 'function' || !cap.isPluginAvailable('CapacitorUpdater')) {
        throw new Error('CapacitorUpdater native plugin is unavailable');
      }
      updater = cap.registerPlugin('CapacitorUpdater');
    }

    if (!appReadyPromise) {
      appReadyPromise = updater.notifyAppReady();
      appReadyPromise.catch(function(e) {
        console.error('[Maarif OTA] App readiness notification failed:', e);
      });
    }
    return true;
  }

  try {
    initializeNativeUpdater();
  } catch (e) {
    console.error('[Maarif OTA] Updater initialization failed:', e);
  }

  async function runOtaCheck() {
    if (checking) return;
    checking = true;
    try {
      if (!initializeNativeUpdater()) return;
      setOtaStatus('লাইভ আপডেট পরীক্ষা হচ্ছে...');
      await appReadyPromise;

      var current = await updater.current();
      if (!current || !current.bundle || typeof current.bundle.version !== 'string') {
        throw new Error('Current native bundle version is unavailable');
      }
      var currentVer = current.bundle.version;
      var resp = await fetch('${baseUrl}/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!resp.ok) throw new Error('OTA manifest request failed with status ' + resp.status);
      var data = await resp.json();
      if (!data || (!data.targetVersion && !data.version)) {
        throw new Error('OTA manifest is missing its version');
      }

      var targetVersion = data.targetVersion || data.version;
      var updateUrl = data.bundleUrl || data.url;
      if (!targetVersion || !updateUrl) {
        throw new Error('OTA manifest is missing its target version or bundle URL');
      }
      if (String(targetVersion) === String(currentVer)) {
        setOtaStatus('লাইভ আপডেট সর্বশেষ: ' + targetVersion);
        return;
      }

      setOtaStatus('নতুন লাইভ আপডেট পাওয়া গেছে: ' + targetVersion);
      if (typeof window.showToast === 'function') window.showToast('নতুন আপডেট ডাউনলোড হচ্ছে...');
      var downloadOptions = {
        url: updateUrl,
        version: targetVersion,
      };
      if (Array.isArray(data.manifest) && data.manifest.length) {
        downloadOptions.manifest = data.manifest;
      } else {
        var checksum = data.bundleSha256 || data.sha256;
        if (!checksum) throw new Error('OTA manifest is missing a bundle checksum');
        downloadOptions.checksum = checksum;
      }
      var bundle = await updater.download(downloadOptions);
      if (!bundle || !bundle.id) throw new Error('OTA download did not return a bundle ID');
      setOtaStatus('আপডেট প্রস্তুত: ' + targetVersion + ' — অ্যাপ রিলোড হচ্ছে...');
      await updater.set({ id: bundle.id });
    } catch (e) {
      console.error('[Maarif OTA] Update check failed:', e);
      setOtaStatus('লাইভ আপডেট ব্যর্থ—আবার চেষ্টা হবে');
      if (!updateErrorShown && typeof window.showToast === 'function') {
        window.showToast('আপডেট হয়নি—ইন্টারনেট চালু রেখে আবার চেষ্টা করুন।');
        updateErrorShown = true;
      }
    } finally {
      checking = false;
    }
  }

  function startOtaCheck() {
    setTimeout(runOtaCheck, 1500);
    setInterval(runOtaCheck, 60000);
    document.addEventListener('visibilitychange', function() {
      if (document.visibilityState === 'visible') runOtaCheck();
    });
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
  const headTagPattern = /<head\b[^>]*>/i;
  if (headTagPattern.test(html)) {
    html = html.replace(headTagPattern, (headTag) => headTag + otaScript);
  } else if (html.includes('</body>')) {
    html = html.replace('</body>', otaScript + '\n</body>');
  } else {
    html += '\n' + otaScript;
  }
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('Injected OTA updater script into dist_web/index.html for version', version);
}
