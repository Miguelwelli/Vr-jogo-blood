/**
 * Empacotador zero-dependência de ZIP para disponibilizar o download direto
 * da Extensão Chrome/Edge (`extension/`) pelo painel Web ou CLI.
 */

const fs = require('fs');
const path = require('path');

// Tabela CRC32 rápida em memória
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function collectFilesRecursive(dir, baseDir = dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(fullPath, baseDir, out);
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      out.push({ fullPath, relPath });
    }
  }
  return out;
}

const { generateIconPng } = require('./icon-generator');

function createZipBufferFromDirectory(sourceDir, options = {}) {
  const { ensureExtensionIcons = false } = options;
  const files = collectFilesRecursive(sourceDir);
  const existingRelPaths = new Set(files.map((f) => f.relPath));
  const virtualFiles = [];

  // Fallback exclusivo da Extensão MV3: garante os PNGs mesmo se não forem empacotados
  if (ensureExtensionIcons) {
    for (const size of [16, 48, 128]) {
      const iconRel = `icons/icon${size}.png`;
      if (!existingRelPaths.has(iconRel)) {
        virtualFiles.push({ relPath: iconRel, buffer: generateIconPng(size) });
      }
    }
  }

  const allEntries = [
    ...files.map((f) => ({ relPath: f.relPath, buffer: fs.readFileSync(f.fullPath) })),
    ...virtualFiles
  ];

  const localFileParts = [];
  const centralDirectoryParts = [];
  let offset = 0;

  for (const entry of allEntries) {
    const data = entry.buffer;
    const nameBuf = Buffer.from(entry.relPath, 'utf8');
    const crc = crc32(data);

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Signature
    localHeader.writeUInt16LE(20, 4);         // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6);     // UTF-8 filename flag
    localHeader.writeUInt16LE(0, 8);          // Compression method: 0 (STORE - sem compressão p/ compatibilidade universal)
    localHeader.writeUInt16LE(0, 10);         // Mod time
    localHeader.writeUInt16LE(0x5821, 12);    // Mod date
    localHeader.writeUInt32LE(crc, 14);       // CRC32
    localHeader.writeUInt32LE(data.length, 18); // Compressed size
    localHeader.writeUInt32LE(data.length, 22); // Uncompressed size
    localHeader.writeUInt16LE(nameBuf.length, 26); // Filename length
    localHeader.writeUInt16LE(0, 28);         // Extra field length

    localFileParts.push(localHeader, nameBuf, data);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Signature
    centralHeader.writeUInt16LE(20, 4);         // Version made by
    centralHeader.writeUInt16LE(20, 6);         // Version needed
    centralHeader.writeUInt16LE(0x0800, 8);     // UTF-8 flag
    centralHeader.writeUInt16LE(0, 10);         // Method: STORE
    centralHeader.writeUInt16LE(0, 12);         // Time
    centralHeader.writeUInt16LE(0x5821, 14);    // Date
    centralHeader.writeUInt32LE(crc, 16);       // CRC32
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);         // Extra length
    centralHeader.writeUInt16LE(0, 32);         // Comment length
    centralHeader.writeUInt16LE(0, 34);         // Disk number start
    centralHeader.writeUInt16LE(0, 36);         // Internal attrs
    centralHeader.writeUInt32LE(0, 38);         // External attrs
    centralHeader.writeUInt32LE(offset, 42);    // Relative offset of local header

    centralDirectoryParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + data.length;
  }

  const centralDirBuf = Buffer.concat(centralDirectoryParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);            // EOCD signature
  eocd.writeUInt16LE(0, 4);                     // Disk number
  eocd.writeUInt16LE(0, 6);                     // Start disk
  eocd.writeUInt16LE(allEntries.length, 8);     // Entries on disk
  eocd.writeUInt16LE(allEntries.length, 10);    // Total entries
  eocd.writeUInt32LE(centralDirBuf.length, 12); // Size of central dir
  eocd.writeUInt32LE(offset, 16);               // Offset of central dir
  eocd.writeUInt16LE(0, 20);                    // Comment length

  return Buffer.concat([...localFileParts, centralDirBuf, eocd]);
}

module.exports = { createZipBufferFromDirectory };
