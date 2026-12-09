const fs = require('fs');
const path = require('path');
const { createZipBufferFromDirectory } = require('../src/core/zip-builder');

const extDir = path.join(__dirname, '..', 'extension');
const outPath = path.join(__dirname, '..', 'gameforge-cortex-extension.zip');

const buf = createZipBufferFromDirectory(extDir, { ensureExtensionIcons: true });
fs.writeFileSync(outPath, buf);
console.log(`✅ Extensão empacotada com sucesso: ${outPath} (${buf.length} bytes)`);
