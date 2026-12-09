/**
 * Gera ícones PNG válidos em puro Node.js (zero dependências externas)
 * para a Extensão Chrome/Edge Manifest V3.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generateIconPng(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // Filter type 0 (None)
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = (y / (size - 1)) * 2 - 1;
      const dist = Math.sqrt(nx * nx + ny * ny);

      // Fundo arredondado estilo estúdio dark neon crimson/violet
      const maxCoord = Math.max(Math.abs(nx), Math.abs(ny));
      const idx = rowStart + 1 + x * 4;

      if (maxCoord > 0.94 && dist > 1.12) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Gradiente profundo com núcleo energético GameForge
      let r = Math.round(18 + (1 - (ny + 1) * 0.5) * 28);
      let g = Math.round(14 + (nx + 1) * 10);
      let b = Math.round(36 + (ny + 1) * 35);

      // Losango/Cristal central simbolizando o Cortex de Decisão
      const diamond = Math.abs(nx) + Math.abs(ny);
      if (diamond < 0.62 && diamond > 0.36) {
        r = 244;
        g = 63;
        b = 94; // Rose/Crimson vibrante
      } else if (diamond <= 0.24) {
        r = 56;
        g = 189;
        b = 248; // Cyan core
      } else if (Math.abs(maxCoord - 0.88) < 0.05) {
        r = 139;
        g = 92;
        b = 246; // Borda violeta sutil
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // Bit depth
  ihdr[9] = 6;  // Color type RGBA
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

const iconsDir = path.join(__dirname, '..', 'extension', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

for (const size of [16, 48, 128]) {
  fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), generateIconPng(size));
}
console.log('Ícones da extensão gerados com sucesso em extension/icons/');
