#!/usr/bin/env node
/**
 * GameForge Cortex — validador do plugin do Claude.
 * Regras no espírito das melhores coleções de skills: frontmatter enxuto, descrição
 * que dispara (com cláusula de exclusão), corpo enxuto, links que existem, manifesto coerente.
 *
 * Uso: node scripts/validate-plugin.js
 */

const fs = require('fs');
const path = require('path');
const { buildClaudePluginZip } = require('../src/core/claude-plugin');

const PLUGIN_DIR = path.join(__dirname, '..', 'claude-plugin');
const MANIFEST_PATH = path.join(PLUGIN_DIR, '.claude-plugin', 'plugin.json');

const errors = [];
const warnings = [];
const stats = { skills: [], commands: [], references: 0, scripts: 0, assets: 0, skillBytes: 0 };

const MAX_DESCRIPTION = 1024;
const MIN_DESCRIPTION = 80;
const MAX_SKILL_LINES = 500;
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readFrontmatter(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { frontmatter: null, body: raw, raw };
  const fields = {};
  let currentKey = null;
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      fields[currentKey] = kv[2].replace(/^[>|][-+]?\s*/, '').trim();
    } else if (currentKey && line.trim()) {
      fields[currentKey] = `${fields[currentKey]} ${line.trim()}`.trim();
    }
  }
  return { frontmatter: fields, body: match[2], raw, frontmatterBlock: match[1] };
}

// ---------- Manifesto ----------
let manifest = null;
if (!fs.existsSync(MANIFEST_PATH)) {
  errors.push('manifesto ausente: .claude-plugin/plugin.json');
} else {
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch (e) {
    errors.push(`plugin.json inválido: ${e.message}`);
  }
}

if (manifest) {
  if (!NAME_RE.test(manifest.name || '')) errors.push('plugin.json: "name" deve ser kebab-case');
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version || '')) errors.push('plugin.json: "version" deve ser semver (x.y.z)');
  if (!manifest.description) errors.push('plugin.json: "description" obrigatória');
  if (!manifest.author || !manifest.author.name) errors.push('plugin.json: "author.name" obrigatório');
  if (manifest.license !== 'MIT') warnings.push('plugin.json: licença diferente de MIT — confirme se é intencional');

  const skills = Array.isArray(manifest.skills) ? manifest.skills : manifest.skills ? [manifest.skills] : [];
  if (!skills.length) errors.push('plugin.json: "skills" vazio');

  for (const rel of skills) {
    const dir = path.join(PLUGIN_DIR, String(rel).replace(/^\.\//, ''));
    if (!fs.existsSync(dir)) {
      errors.push(`plugin.json aponta skill inexistente: ${rel}`);
      continue;
    }
    const file = path.join(dir, 'SKILL.md');
    if (!fs.existsSync(file)) {
      errors.push(`${rel}: SKILL.md ausente`);
      continue;
    }

    const { frontmatter, body, raw } = readFrontmatter(file);
    if (!frontmatter || !frontmatter.name || !frontmatter.description) {
      errors.push(`${rel}/SKILL.md: frontmatter precisa de "name" e "description"`);
      continue;
    }

    const extra = Object.keys(frontmatter).filter((k) => !['name', 'description', 'license'].includes(k));
    if (extra.length) warnings.push(`${rel}/SKILL.md: campos extras no frontmatter (${extra.join(', ')})`);

    if (!NAME_RE.test(frontmatter.name)) errors.push(`${rel}: name "${frontmatter.name}" não é kebab-case`);
    if (path.basename(dir) !== frontmatter.name) {
      warnings.push(`${rel}: pasta "${path.basename(dir)}" difere do name "${frontmatter.name}"`);
    }

    const desc = frontmatter.description;
    if (desc.length < MIN_DESCRIPTION) errors.push(`${rel}: description curta (${desc.length} < ${MIN_DESCRIPTION}) — não vai disparar`);
    if (desc.length > MAX_DESCRIPTION) errors.push(`${rel}: description longa demais (${desc.length} > ${MAX_DESCRIPTION})`);
    if (!/(use quando|use para|use ao|use sempre|use this|use when|use for)/i.test(desc)) {
      errors.push(`${rel}: description sem gatilho explícito ("Use quando/Para...")`);
    }
    if (!/(n[ãa]o use|not for|n[ãa]o é esta skill)/i.test(desc)) {
      warnings.push(`${rel}: description sem cláusula de exclusão ("Não use quando...") — risco de roubar pedidos de outra skill`);
    }

    const lines = raw.split('\n').length;
    stats.skillBytes += Buffer.byteLength(raw);
    if (lines > MAX_SKILL_LINES) errors.push(`${rel}: SKILL.md com ${lines} linhas (máx ${MAX_SKILL_LINES}) — mova detalhe para references/`);

    if (!/##\s+(gotchas|verifica)/i.test(body)) {
      warnings.push(`${rel}: sem seção "Gotchas" ou "Verificação"`);
    }
    if (!/references\//.test(body) && !/Não é esta skill/i.test(body)) {
      warnings.push(`${rel}: não referencia arquivos de references/ (progressive disclosure)`);
    }

    // Links citados existem de fato?
    const cited = [...body.matchAll(/`((?:references|scripts|assets)\/[^`\s]+)`/g)].map((m) => m[1]);
    for (const rel2 of new Set(cited)) {
      const target = path.join(dir, rel2.split('#')[0]);
      if (!fs.existsSync(target)) errors.push(`${rel}: arquivo citado não existe → ${rel2}`);
    }

    for (const sub of ['references', 'scripts', 'assets']) {
      const subdir = path.join(dir, sub);
      if (!fs.existsSync(subdir)) continue;
      const files = fs.readdirSync(subdir);
      if (sub === 'references') stats.references += files.length;
      if (sub === 'scripts') stats.scripts += files.length;
      if (sub === 'assets') stats.assets += files.length;
      // arquivos órfãos (não citados no SKILL.md) são desperdício de contexto
      for (const f of files) {
        if (!body.includes(`${sub}/${f}`) && sub !== 'scripts') {
          warnings.push(`${rel}: ${sub}/${f} não é citado no SKILL.md (contexto desperdiçado)`);
        }
      }
    }

    stats.skills.push({ name: frontmatter.name, lines, descLength: desc.length });
  }

  // MCP
  if (manifest.mcpServers) {
    if (typeof manifest.mcpServers === 'string') {
      const mcpPath = path.join(PLUGIN_DIR, manifest.mcpServers.replace(/^\.\//, ''));
      if (!fs.existsSync(mcpPath)) errors.push(`mcpServers aponta arquivo inexistente: ${manifest.mcpServers}`);
    }
  }
}

// ---------- Comandos ----------
const commandsDir = path.join(PLUGIN_DIR, 'commands');
const skillNames = new Set(stats.skills.map((s) => s.name));
if (fs.existsSync(commandsDir)) {
  for (const file of fs.readdirSync(commandsDir).filter((f) => f.endsWith('.md'))) {
    const { frontmatter, body } = readFrontmatter(path.join(commandsDir, file));
    const name = file.replace(/\.md$/, '');
    if (!frontmatter || !frontmatter.description) errors.push(`commands/${file}: frontmatter sem description`);
    if (frontmatter && frontmatter.description && frontmatter.description.length > 200) {
      warnings.push(`commands/${file}: description longa (${frontmatter.description.length})`);
    }
    if (frontmatter && !frontmatter['argument-hint']) warnings.push(`commands/${file}: sem argument-hint`);
    // comandos que citam skills devem citar existentes
    for (const skill of body.match(/\*\*([a-z][a-z0-9-]+)\*\*/g) || []) {
      const clean = skill.replace(/\*\*/g, '');
      if (clean.includes('-') && !skillNames.has(clean) && !['references'].includes(clean)) {
        // só alerta se parecer nome de skill (kebab com sufixo conhecido)
        if (/^(game|gameforge)/.test(clean)) warnings.push(`commands/${file}: cita skill desconhecida "${clean}"`);
      }
    }
    stats.commands.push(name);
  }
} else {
  errors.push('pasta commands/ ausente');
}

// ---------- Evals ----------
const evalsFile = path.join(PLUGIN_DIR, 'evals', 'triggers.json');
if (!fs.existsSync(evalsFile)) {
  warnings.push('evals/triggers.json ausente — sem medição de trigger');
} else {
  try {
    const cases = JSON.parse(fs.readFileSync(evalsFile, 'utf8'));
    for (const c of cases) {
      if (c.expect && !skillNames.has(c.expect)) errors.push(`evals/${c.id}: skill inexistente "${c.expect}"`);
      if (c.reject && !skillNames.has(c.reject)) errors.push(`evals/${c.id}: skill inexistente em "reject" "${c.reject}"`);
    }
    if (cases.filter((c) => c.kind === 'should').length < 5) warnings.push('evals: menos de 5 casos "should"');
  } catch (e) {
    errors.push(`evals/triggers.json inválido: ${e.message}`);
  }
}

// ---------- ZIP final ----------
let zipBytes = 0;
try {
  const zip = buildClaudePluginZip();
  zipBytes = zip.length;
  const text = zip.toString('utf8');
  if (!text.includes('.claude-plugin/plugin.json')) errors.push('ZIP sem manifesto na raiz');
  for (const s of stats.skills) {
    if (!text.includes(`skills/${s.name}/SKILL.md`)) errors.push(`ZIP sem skills/${s.name}/SKILL.md`);
  }
  if (zip[0] !== 0x50 || zip[1] !== 0x4b) errors.push('ZIP inválido (sem assinatura PK)');
} catch (e) {
  errors.push(`falha ao gerar ZIP: ${e.message}`);
}

// ---------- Relatório ----------
console.log('\n🔍 Validação do plugin do Claude\n');
if (manifest) {
  console.log(`📦 ${manifest.name} v${manifest.version} — ${stats.skills.length} skills · ${stats.commands.length} comandos`);
  console.log(`   ${stats.skillBytes} bytes de SKILL.md · ${stats.references} referências · ${stats.scripts} scripts · ${stats.assets} assets`);
  console.log(`   ZIP: ${zipBytes} bytes\n`);
}
for (const s of stats.skills) {
  console.log(`   • ${s.name.padEnd(20)} ${String(s.lines).padStart(3)} linhas · desc ${s.descLength} chars`);
}
console.log('');

if (warnings.length) {
  console.log(`⚠️  ${warnings.length} aviso(s):`);
  for (const w of warnings) console.log(`   - ${w}`);
  console.log('');
}

if (errors.length) {
  console.log(`❌ ${errors.length} erro(s):`);
  for (const e of errors) console.log(`   - ${e}`);
  process.exit(1);
}

console.log('✅ Plugin válido: frontmatter, descrições, links, comandos e ZIP conferem.');
process.exit(0);
