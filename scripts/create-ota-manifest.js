const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_BASE_URL = 'https://nurdevloper.github.io/MaarifulQuran_AutoUpdate';
const EXCLUDED_FILES = new Set(['.nojekyll', 'bootstrap.zip', 'bundle.zip', 'version.json']);

function createOtaManifest(rootDir, baseUrl = DEFAULT_BASE_URL) {
  const root = path.resolve(rootDir);
  if (!fs.statSync(root).isDirectory()) {
    throw new Error(`OTA content path is not a directory: ${root}`);
  }

  const files = [];
  function collect(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const filePath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        collect(filePath);
      } else if (entry.isFile()) {
        const fileName = path.relative(root, filePath).split(path.sep).join('/');
        if (!EXCLUDED_FILES.has(fileName)) files.push({ filePath, fileName });
      }
    }
  }
  collect(root);

  return files
    .sort((a, b) => (a.fileName < b.fileName ? -1 : a.fileName > b.fileName ? 1 : 0))
    .map(({ filePath, fileName }) => {
      const fileHash = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
      const encodedPath = fileName.split('/').map(encodeURIComponent).join('/');
      return {
        file_name: fileName,
        file_hash: fileHash,
        download_url: `${baseUrl}/${encodedPath}?v=${fileHash}`,
      };
    });
}

if (require.main === module) {
  const rootDir = process.argv[2] || 'dist_web';
  const baseUrl = process.argv[3] || DEFAULT_BASE_URL;
  process.stdout.write(JSON.stringify(createOtaManifest(rootDir, baseUrl)));
}

module.exports = createOtaManifest;
