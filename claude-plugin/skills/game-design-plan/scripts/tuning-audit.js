#!/usr/bin/env node
/**
 * GameForge Cortex — validador de coerência de parâmetros de gameplay.
 * Uso:
 *   node scripts/tuning-audit.js params.json
 *   node scripts/tuning-audit.js '{"engine":"web2d","jumpVelocity":620,"gravity":2400}'
 *
 * Campos aceitos (todos opcionais): engine, runSpeed, jumpVelocity, gravity,
 * fallMultiplier, jumpHeight, airTime, coyoteMs, jumpBufferMs, dashMs, dashCooldownMs,
 * iframesMs, hitstopMs, telegraphMs, parryMs, ttkMs.
 * Exit code 1 se houver ERRO.
 */

const fs = require('fs');

function loadParams() {
  const arg = process.argv[2];
  if (!arg) return null;
  if (arg.trim().startsWith('{')) return JSON.parse(arg);
  try { return JSON.parse(fs.readFileSync(arg, 'utf8')); } catch { return null; }
}

const p = loadParams();
if (!p) {
  console.error('Uso: node scripts/tuning-audit.js <params.json | \'{"jumpVelocity":620,"gravity":2400}\'>');
  process.exit(2);
}

const checks = [];
function check(id, ok, level, msg) { checks.push({ id, ok, level: ok ? 'ok' : level, msg }); }
function range(id, value, min, max, unit = '') {
  if (value === undefined || value === null) return;
  check(id, value >= min && value <= max, 'warn',
    `${id} = ${value}${unit} (faixa recomendada ${min}–${max}${unit})`);
}

const engine = (p.engine || '').toLowerCase();
const isPixel = engine.includes('2d') || engine.includes('phaser') || engine.includes('canvas');

// 1. Coerência do pulo: h = v² / (2g)
if (p.jumpVelocity && p.gravity) {
  const v = Math.abs(p.jumpVelocity);
  const g = Math.abs(p.gravity);
  const h = (v * v) / (2 * g);
  const airTimeMs = (2 * v / g) * 1000;
  if (p.jumpHeight !== undefined) {
    const diff = Math.abs(h - p.jumpHeight) / Math.max(h, 1);
    check('jumpHeight', diff <= 0.15, 'error',
      `Altura do pulo declarada ${p.jumpHeight} vs calculada ${h.toFixed(2)} (v²/2g) — desvio ${(diff * 100).toFixed(0)}%`);
  } else {
    check('jumpHeight', true, 'info', `Altura do pulo calculada: ${h.toFixed(2)} (v²/2g)`);
  }
  if (p.airTime !== undefined) {
    const declaredMs = p.airTime < 20 ? p.airTime * 1000 : p.airTime; // aceita segundos ou ms
    const diff = Math.abs(airTimeMs - declaredMs) / airTimeMs;
    check('airTime', diff <= 0.2, 'warn',
      `Tempo no ar declarado ${declaredMs} ms vs calculado ${airTimeMs.toFixed(0)} ms`);
  } else {
    check('airTime', true, 'info', `Tempo no ar calculado: ${airTimeMs.toFixed(0)} ms`);
  }
  if (airTimeMs < 300) check('jumpShort', false, 'warn', `Tempo no ar ${airTimeMs.toFixed(0)} ms é curto demais para leitura (ideal 450–800 ms em plataforma)`);
  if (airTimeMs > 1400) check('jumpFloat', false, 'warn', `Tempo no ar ${airTimeMs.toFixed(0)} ms parece "lunar" (ideal 450–800 ms)`);
}

// 2. Velocidade coerente com a unidade do mundo
if (p.runSpeed !== undefined) {
  if (isPixel) range('runSpeed', p.runSpeed, 120, 520, ' px/s');
  else range('runSpeed', p.runSpeed, 2, 9, ' m/s');
}

// 3. Janelas de generosidade
range('coyoteMs', p.coyoteMs, 60, 150, ' ms');
range('jumpBufferMs', p.jumpBufferMs, 80, 200, ' ms');
range('dashMs', p.dashMs, 80, 260, ' ms');
range('dashCooldownMs', p.dashCooldownMs, 300, 3000, ' ms');

// 4. Feedback e justiça
if (p.hitstopMs !== undefined) check('hitstopMs', p.hitstopMs <= 150, 'warn', `hitstopMs = ${p.hitstopMs} (máx 150 ms antes de parecer travado)`);
if (p.telegraphMs !== undefined) check('telegraphMs', p.telegraphMs >= 350, 'error', `telegraphMs = ${p.telegraphMs} (mín 350 ms — reação humana ≈ 250 ms)`);
range('parryMs', p.parryMs, 120, 260, ' ms');
range('iframesMs', p.iframesMs, 400, 1200, ' ms');
if (p.ttkMs !== undefined) check('ttkMs', p.ttkMs >= 600 && p.ttkMs <= 6000, 'warn', `ttkMs = ${p.ttkMs} (600–6000 ms cobre inimigo comum a elite)`);

// 5. Gravidade de queda
if (p.fallMultiplier !== undefined) range('fallMultiplier', p.fallMultiplier, 1.2, 2.6, 'x');

// 6. Unidade declarada
if (!engine) checks.push({ id: 'engine', ok: false, level: 'info', msg: 'engine não informada — validação de unidade (px/s vs m/s) fica parcial' });

const errors = checks.filter((c) => c.level === 'error');
const warns = checks.filter((c) => c.level === 'warn');
const infos = checks.filter((c) => c.level === 'info');

console.log('\n🧮 Auditoria de coerência de parâmetros\n');
for (const c of checks) {
  const icon = c.level === 'ok' ? '✅' : c.level === 'error' ? '🔴' : c.level === 'warn' ? '🟡' : 'ℹ️ ';
  console.log(`${icon} ${c.msg}`);
}
console.log(`\nResultado: ${errors.length} erro(s), ${warns.length} aviso(s), ${infos.length} info.`);
if (errors.length) console.log('Corrija os ERROS antes de implementar: eles quebram a física ou a justiça do combate.');
else console.log('Parâmetros coerentes. Documente cada valor no GDD e siga para o código.');

process.exit(errors.length ? 1 : 0);
