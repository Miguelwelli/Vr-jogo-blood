#!/usr/bin/env node
/**
 * GameForge Cortex — auditor estático de código de jogo.
 * Zero dependências. Uso:
 *   node scripts/audit.js <arquivo|pasta> [--json]
 * Ignora node_modules, .git, build, dist, Library, .godot.
 */

const fs = require('fs');
const path = require('path');

const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.cs', '.gd', '.lua', '.luau', '.cpp', '.h', '.hpp', '.py', '.c', '.rs', '.html']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'build', 'dist', 'Library', 'Temp', '.godot', '.next', 'out', 'target', 'bin', 'obj']);

const DETECTORS = [
  {
    id: 'placeholder', severity: 'critical', name: 'Placeholder preguiçoso (/TODO, "resto do código")',
    test: (c) => /(\/\/|\/\*|#)\s*(TODO|FIXME|implementar depois|resto do c[óo]digo|rest of code)|\.\.\.\s*(rest|c[óo]digo)/i.test(c),
    fix: 'Entregar o módulo completo; se não couber, dividir em Vertical Slices em vez de omitir lógica.'
  },
  {
    id: 'no-deltatime', severity: 'critical', name: 'Movimento/física sem delta time',
    test: (c) => /\.(position\.)?[xyz]\s*[+-]?=\s*[\d.]+(?!\s*\*)/.test(c) &&
      /(function|=>|_process|update\s*\(|class\s)/.test(c) &&
      !/(deltaTime|delta\b|dt\b|_physics_process|Clock\.DeltaTime|getDelta|fixed|timestep)/i.test(c),
    fix: 'Multiplicar velocidade por dt clampado em 0.05 s (m/s em vez de unidades por frame).'
  },
  {
    id: 'alloc-in-loop', severity: 'high', name: 'Alocação de objeto 3D/vetor dentro do loop',
    test: (c) => /function\s+(animate|update|tick|render|_process)|setAnimationLoop|requestAnimationFrame/.test(c) &&
      /new\s+(THREE\.)?(BoxGeometry|SphereGeometry|MeshStandardMaterial|Mesh|Vector3|Vector2|Quaternion|Matrix4)\s*\(/.test(c),
    fix: 'Criar uma vez fora do loop; reutilizar vetores temporários estáticos e Object Pool.'
  },
  {
    id: 'find-in-update', severity: 'high', name: 'Busca por nome/componente dentro de Update (Unity)',
    test: (c) => /void\s+Update\s*\(\s*\)[\s\S]{0,1200}?(GameObject\.Find|FindObjectOfType|GetComponent\s*<)/.test(c),
    fix: 'Cache no Awake()/Start() e comunicação por eventos ou referências serializadas.'
  },
  {
    id: 'client-authority', severity: 'critical', name: 'Autoridade do cliente (dano/munição vindo do cliente)',
    test: (c) => /(RemoteEvent|FireServer|RemoteFunction)[\s\S]{0,200}?(damage|dano|health|hp|ammo|kill)/i.test(c) ||
      /onServerEvent\([^)]*\)[\s\S]{0,160}?(health|hp|damage)\s*[-+]?=/.test(c),
    fix: 'Servidor valida distância, cooldown e munição e calcula o dano; cliente só prediz VFX.'
  },
  {
    id: 'gameplay-timer', severity: 'medium', name: 'Timer de gameplay com setInterval/setTimeout',
    test: (c) => /(setInterval|setTimeout)\s*\([^)]{0,80}(spawn|cooldown|attack|reload|damage|tick)/i.test(c),
    fix: 'Acumular tempo dentro de update(dt) para respeitar pause, hitstop e troca de aba.'
  },
  {
    id: 'frame-coupled-input', severity: 'high', name: 'Input acoplado ao frame de render (sem buffer)',
    test: (c) => /(keydown|is_action_pressed|Input\.GetKeyDown)[\s\S]{0,300}?(jump|pular|dash|attack)/i.test(c) &&
      !/(buffer|coyote|InputBuffer|_buffer)/i.test(c),
    fix: 'Buffer de input (120 ms) + coyote time (100 ms); ler input em passo fixo.'
  },
  {
    id: 'silent-game', severity: 'medium', name: 'Jogo mudo e seco (sem áudio/partícula/shake)',
    // Ignora CLI/ferramentas (sem game loop, com argv): evita falso positivo em scripts utilitários
    test: (c) => c.length > 400 && !/(process\.argv|^#!|console\.log\()/m.test(c) &&
      !/(AudioContext|AudioSource|AudioStreamPlayer|playSound|new Audio|Sound|shake|trauma|hitstop|Particle|particle|haptic|vibrate)/i.test(c),
    fix: 'Adicionar feedback multissensorial mínimo: som (WebAudio se não houver asset), partículas direcionais e shake.'
  },
  {
    id: 'duplicate-state', severity: 'high', name: 'Estado duplicado (HP/score escrito em mais de um lugar)',
    test: (c) => {
      const writes = (c.match(/\b(this\.)?(health|hp|score)\s*(=|\+=|-=)/gi) || []).length;
      const classes = (c.match(/\bclass\s+\w+/g) || []).length;
      return writes >= 6 && classes >= 3;
    },
    fix: 'Eleger um dono único do estado (HealthComponent/GameState) e expor leitura por evento.'
  },
  {
    id: 'no-pool', severity: 'medium', name: 'Spawn por instanciação a cada disparo (sem pool)',
    test: (c) => /(Instantiate\(|new\s+Bullet\(|\.clone\(\))/.test(c) && !/(pool|Pool|acquire|release)/.test(c),
    fix: 'Object pool pré-aquecido (16–32 projéteis) reutilizando instâncias com reset de estado.'
  },
  {
    id: 'magic-numbers', severity: 'low', name: 'Números mágicos sem unidade/constante nomeada',
    test: (c) => {
      const nums = (c.match(/[^\w.]([2-9]\d{1,4})(\.\d+)?/g) || []).length;
      const named = (c.match(/\bconst\s+[A-Z_]+\s*=|\bconst\s+\w+\s*=/g) || []).length;
      return nums > 40 && named < 4;
    },
    fix: 'Extrair constantes nomeadas com unidade (SPEED_MPS, GRAVITY_MPS2) e justificar o valor.'
  }
];

function collect(target, out = []) {
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    if (CODE_EXT.has(path.extname(target).toLowerCase())) out.push(target);
    return out;
  }
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) collect(path.join(target, entry.name), out);
    } else if (CODE_EXT.has(path.extname(entry.name).toLowerCase())) {
      out.push(path.join(target, entry.name));
    }
  }
  return out;
}

const target = process.argv[2] || '.';
const asJson = process.argv.includes('--json');
const files = collect(path.resolve(target));

const findings = [];
let totalLines = 0;
const strengths = new Set();

for (const file of files) {
  let code = '';
  try { code = fs.readFileSync(file, 'utf8'); } catch { continue; }
  totalLines += code.split('\n').length;

  for (const detector of DETECTORS) {
    if (detector.test(code)) {
      findings.push({ id: detector.id, severity: detector.severity, name: detector.name, file: path.relative(process.cwd(), file), fix: detector.fix });
    }
  }

  if (/(deltaTime|delta|_physics_process|Clock\.DeltaTime|getDelta)/.test(code)) strengths.add('Usa delta time');
  if (/(StateMachine|enum\s+\w*State|switch\s*\(\s*\w*\.?state)/i.test(code)) strengths.add('Máquina de estados explícita');
  if (/(pool|Pool|acquire|release)/.test(code)) strengths.add('Object pooling');
  if (/(hitstop|timeScale|time_scale|shake|trauma|Particle)/i.test(code)) strengths.add('Ganchos de game feel');
  if (/(setAnimationLoop|xr\.enabled|XRController|OpenXR)/.test(code)) strengths.add('Suporte XR/VR');
  if (/(CollisionDetectionMode\.Continuous|swept|continuous)/i.test(code)) strengths.add('Colisão contínua (anti-tunneling)');
}

const weight = { critical: 30, high: 18, medium: 10, low: 4 };
let score = 88;
for (const f of findings) score -= weight[f.severity] || 0;
score += Math.min(strengths.size * 4, 12);
score = Math.max(5, Math.min(100, score));

const criticals = findings.filter((f) => f.severity === 'critical').length;
const grade = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 68 ? 'B' : score >= 50 ? 'C' : 'D';
const passed = score >= 75 && criticals === 0;

const report = {
  target: path.resolve(target),
  filesScanned: files.length,
  linesScanned: totalLines,
  score, grade, passed,
  findings,
  strengths: [...strengths]
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`\n🎯 NOTA: ${score}/100 · CONCEITO: ${grade} · APROVADO: ${passed ? 'sim' : 'não'}`);
  console.log(`   ${files.length} arquivos · ${totalLines} linhas\n`);
  if (findings.length === 0) console.log('✅ Nenhum anti-padrão detectado pelos detectores estáticos.');
  for (const sev of ['critical', 'high', 'medium', 'low']) {
    const group = findings.filter((f) => f.severity === sev);
    if (!group.length) continue;
    const label = { critical: '🔴 CRÍTICAS', high: '🟠 ALTAS', medium: '🟡 MÉDIAS', low: '⚪ BAIXAS' }[sev];
    console.log(label);
    for (const f of group) {
      console.log(`  • [${f.id}] ${f.name}`);
      console.log(`    arquivo: ${f.file}`);
      console.log(`    correção: ${f.fix}`);
    }
    console.log('');
  }
  if (strengths.size) {
    console.log('✅ FORTES');
    for (const s of strengths) console.log(`  • ${s}`);
    console.log('');
  }
  console.log('⚠️  Detector estático é triagem: confirme cada achado no código antes de reportar.');
}

process.exit(passed ? 0 : 1);
