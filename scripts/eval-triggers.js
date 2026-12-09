#!/usr/bin/env node
/**
 * GameForge Cortex — eval determinístico de triggers das Skills.
 *
 * Mede se a `description` de cada skill atrai os pedidos certos (e só eles), usando
 * sobreposição de termos ponderada por IDF. Não precisa de LLM nem de rede:
 * roda em CI e falha se uma descrição ficar ambígua.
 *
 * Uso: node scripts/eval-triggers.js [--verbose]
 */

const fs = require('fs');
const path = require('path');

const PLUGIN_DIR = path.join(__dirname, '..', 'claude-plugin');
const CASES_FILE = path.join(PLUGIN_DIR, 'evals', 'triggers.json');
const verbose = process.argv.includes('--verbose');

const PT_EN_STOPWORDS = new Set([
  'para', 'com', 'sem', 'que', 'uma', 'dos', 'das', 'por', 'como', 'mais', 'mas', 'seu', 'sua',
  'nos', 'nas', 'aos', 'pelo', 'pela', 'este', 'esta', 'isso', 'aquilo', 'quando', 'onde',
  'the', 'and', 'for', 'with', 'without', 'that', 'this', 'from', 'into', 'your', 'you', 'use',
  'used', 'using', 'when', 'what', 'which', 'are', 'was', 'were', 'not', 'but', 'can', 'will',
  'aos', 'num', 'numa', 'ele', 'ela', 'eles', 'elas', 'todo', 'toda', 'ser', 'está', 'estao',
  'quero', 'preciso', 'tenho', 'meu', 'minha', 'fazer', 'criar', 'ajuda', 'acho', 'deve'
]);

function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 4 && !PT_EN_STOPWORDS.has(t));
}

function readSkills() {
  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, '.claude-plugin', 'plugin.json'), 'utf8'));
  const dirs = Array.isArray(manifest.skills) ? manifest.skills : [manifest.skills];
  return dirs.map((rel) => {
    const dir = path.join(PLUGIN_DIR, rel.replace(/^\.\//, ''));
    const raw = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const body = fm ? fm[1] : '';
    const name = (body.match(/^name:\s*(.+)$/m) || [])[1].trim();
    const descMatch = body.match(/^description:\s*([\s\S]*)$/m);
    let description = descMatch
      ? descMatch[1].replace(/^[>|][-+]?\s*/, '').replace(/\n\s*/g, ' ').trim()
      : '';
    // Cláusulas de exclusão ("Não use…", "Not for…") não devem ATRAIR o pedido:
    // cortamos a partir do primeiro marcador negativo.
    const negation = description.search(/n[ãa]o\s+(use|é\s+esta\s+skill)|not\s+for|n[ãa]o\s+use\s+para/i);
    if (negation > 0) description = description.slice(0, negation);
    return { name, description, dir: rel };
  });
}

const skills = readSkills();
const cases = JSON.parse(fs.readFileSync(CASES_FILE, 'utf8'));

// IDF sobre todas as descrições (termos raros valem mais que "jogo" ou "codigo")
const docs = skills.map((s) => normalize(`${s.name} ${s.description}`));
const df = new Map();
for (const tokens of docs) {
  for (const t of new Set(tokens)) df.set(t, (df.get(t) || 0) + 1);
}
const idf = (t) => Math.log((docs.length + 1) / ((df.get(t) || 0) + 0.5));

function scoreSkill(promptTokens, skillTokens) {
  const set = new Set(skillTokens);
  let score = 0;
  for (const t of new Set(promptTokens)) if (set.has(t)) score += idf(t);
  return score;
}

let passed = 0;
const failures = [];

console.log('\n🧪 Eval de triggers das Skills (determinístico, IDF)\n');

for (const testCase of cases) {
  const promptTokens = normalize(testCase.prompt);
  const ranked = skills
    .map((s, i) => ({ name: s.name, score: scoreSkill(promptTokens, docs[i]) }))
    .sort((a, b) => b.score - a.score);

  const top = ranked[0];
  const second = ranked[1];
  let ok = true;
  let reason = '';

  if (testCase.kind === 'none') {
    ok = top.score < 2.5;
    reason = ok ? 'nenhuma skill dispara' : `dispararia "${top.name}" (score ${top.score.toFixed(2)})`;
  } else {
    ok = top.name === testCase.expect;
    if (!ok) reason = `esperado "${testCase.expect}", veio "${top.name}"`;
    if (ok && testCase.reject && ranked.some((r) => r.name === testCase.reject && r.score >= top.score)) {
      ok = false;
      reason = `empate com "${testCase.reject}"`;
    }
    if (ok && second && second.name !== top.name) {
      const margin = top.score - second.score;
      if (margin < 0.01) {
        ok = false;
        reason = `margem zero contra "${second.name}"`;
      }
    }
  }

  if (ok) passed++;
  else failures.push({ id: testCase.id, reason, kind: testCase.kind });

  const icon = ok ? '✅' : '❌';
  const detail = testCase.kind === 'none'
    ? `nenhuma (topo: ${top.name} ${top.score.toFixed(2)})`
    : `${top.name} ${top.score.toFixed(2)} · 2º ${second ? `${second.name} ${second.score.toFixed(2)}` : '—'}`;
  console.log(`${icon} ${testCase.id.padEnd(28)} ${testCase.kind.padEnd(10)} ${detail}${ok ? '' : `  ← ${reason}`}`);

  if (verbose) {
    for (const r of ranked.slice(0, 3)) console.log(`      ${r.name}: ${r.score.toFixed(2)}`);
  }
}

const total = cases.length;
console.log(`\nResultado: ${passed}/${total} triggers corretos (${((passed / total) * 100).toFixed(0)}%).`);

if (failures.length) {
  console.log('\n❌ Falhas — ajuste as `description` (vocabulário distintivo, não genérico):');
  for (const f of failures) console.log(`  • ${f.id}: ${f.reason}`);
  process.exit(1);
}

console.log('Descrições sem ambiguidade nos casos testados.');
process.exit(0);
