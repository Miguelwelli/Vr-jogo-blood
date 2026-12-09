#!/usr/bin/env node
/**
 * GameForge Cortex — detector de engine por fingerprint de projeto.
 * Zero dependências. Uso:
 *   node scripts/engine-detect.js [pasta]
 * Saída: JSON (engine, versão, confiança, evidências, lacunas).
 */

const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || '.');

function read(file) {
  try { return fs.readFileSync(path.join(root, file), 'utf8'); } catch { return null; }
}
function exists(rel) { return fs.existsSync(path.join(root, rel)); }
function listDir(rel) {
  try { return fs.readdirSync(path.join(root, rel)); } catch { return []; }
}
function walk(dir, depth = 0, acc = []) {
  if (depth > 3) return acc;
  for (const entry of listDir(dir)) {
    if (['node_modules', '.git', 'Library', 'Temp', 'bin', 'obj', '.godot', 'build'].includes(entry)) continue;
    const rel = path.join(dir, entry);
    try {
      const stat = fs.statSync(path.join(root, rel));
      if (stat.isDirectory()) walk(rel, depth + 1, acc);
      else acc.push(rel);
    } catch { /* ignora links quebrados */ }
  }
  return acc;
}

const files = walk('.', 0);
const byExt = (ext) => files.filter((f) => f.endsWith(ext));
const results = [];
const gap = [];

function add(engine, version, confidence, evidence) {
  results.push({ engine, version: version || 'desconhecida', confidence, evidence });
}

// Godot
if (exists('project.godot')) {
  const pg = read('project.godot') || '';
  const features = pg.match(/config\/features\s*=\s*PackedStringArray\(([^)]*)\)/);
  const version = features ? (features[1].match(/(\d+\.\d+)/) || [])[1] : null;
  add('godot', version, 'alta', ['project.godot' + (features ? ` → features(${version})` : '')]);
}

// Unity
if (exists('ProjectSettings/ProjectVersion.txt')) {
  const pv = read('ProjectSettings/ProjectVersion.txt') || '';
  const version = (pv.match(/m_EditorVersion:\s*(\S+)/) || [])[1];
  add('unity', version, 'alta', ['ProjectSettings/ProjectVersion.txt', 'Assets/']);
} else if (exists('Assets')) {
  add('unity', null, 'média', ['pasta Assets/ sem ProjectVersion.txt']);
}

// Unreal
const uprojects = files.filter((f) => f.endsWith('.uproject'));
if (uprojects.length) {
  const up = read(uprojects[0]) || '';
  const assoc = (up.match(/"EngineAssociation":\s*"([^"]+)"/) || [])[1];
  add('unreal', assoc, 'alta', [uprojects[0]]);
}

// Roblox
const rojo = exists('default.project.json') || exists('rojo.json');
if (rojo || files.some((f) => /\.rbxlx?$/.test(f))) {
  add('roblox', null, 'alta', [rojo ? 'default.project.json (Rojo)' : 'place file .rbxl/.rbxlx']);
}

// Web
const pkgRaw = read('package.json');
if (pkgRaw) {
  let deps = {};
  try {
    const pkg = JSON.parse(pkgRaw);
    deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  } catch { gap.push('package.json inválido'); }
  const pick = (name) => (deps[name] ? String(deps[name]) : null);
  if (pick('three')) add('threejs', pick('three'), 'alta', ['package.json → three']);
  if (pick('@react-three/fiber')) add('threejs+react-three-fiber', pick('@react-three/fiber'), 'alta', ['package.json → @react-three/fiber']);
  if (pick('phaser')) add('phaser', pick('phaser'), 'alta', ['package.json → phaser']);
  if (pick('pixi.js')) add('pixijs', pick('pixi.js'), 'média', ['package.json → pixi.js (confirmar se é jogo)']);
  if (pick('babylonjs') || pick('@babylonjs/core')) add('babylon', pick('babylonjs') || pick('@babylonjs/core'), 'alta', ['package.json → Babylon']);
  if (pick('excalibur')) add('excalibur', pick('excalibur'), 'média', ['package.json → excalibur']);
}

// Bevy
const cargo = read('Cargo.toml');
if (cargo && /^\s*bevy\s*=/m.test(cargo)) {
  add('bevy', (cargo.match(/^\s*bevy\s*=\s*"([^"]+)"/m) || [])[1], 'alta', ['Cargo.toml → bevy']);
}

// Ebitengine
const gomod = read('go.mod');
if (gomod && gomod.includes('hajimehoshi/ebiten')) add('ebitengine', null, 'alta', ['go.mod → ebiten/v2']);

// LÖVE / pygame / GameMaker
if (exists('conf.lua') || files.some((f) => f.endsWith('main.lua'))) {
  const main = read('main.lua') || '';
  if (main.includes('love.')) add('love2d', null, 'média', ['main.lua → love.*']);
}
if (files.some((f) => f.endsWith('.py'))) {
  const py = files.filter((f) => f.endsWith('.py')).slice(0, 8).map(read).join('\n');
  if (/import\s+pygame/.test(py)) add('pygame', null, 'média', ['*.py → import pygame']);
}
if (files.some((f) => f.endsWith('.yyp'))) add('gamemaker', null, 'alta', ['*.yyp']);

if (!results.length) gap.push('nenhum sinal de engine encontrado — projeto novo ou pasta vazia');

const best = results.sort((a, b) => {
  const rank = { alta: 3, média: 2, baixa: 1 };
  return rank[b.confidence] - rank[a.confidence];
})[0] || null;

const out = {
  path: root,
  engine: best ? best.engine : null,
  version: best ? best.version : null,
  confidence: best ? best.confidence : 'nenhuma',
  evidence: best ? best.evidence : [],
  alternatives: results.slice(1),
  gaps: gap,
  filesScanned: files.length
};

console.log(JSON.stringify(out, null, 2));
process.exit(0);
