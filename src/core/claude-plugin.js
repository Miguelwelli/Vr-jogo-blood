/**
 * GameForge Cortex — Validação & Empacotamento do Plugin Oficial do Claude
 * Estrutura: .claude-plugin/plugin.json (manifesto) + skills/* (SKILL.md + references/scripts/assets)
 *            + commands/ + .mcp.json + evals/
 */

const fs = require('fs');
const path = require('path');
const { createZipBufferFromDirectory } = require('./zip-builder');

const PLUGIN_DIR = path.join(__dirname, '..', '..', 'claude-plugin');
const MANIFEST_PATH = path.join(PLUGIN_DIR, '.claude-plugin', 'plugin.json');
const COMMANDS_DIR = path.join(PLUGIN_DIR, 'commands');
const MCP_PATH = path.join(PLUGIN_DIR, '.mcp.json');
const EVALS_PATH = path.join(PLUGIN_DIR, 'evals', 'triggers.json');

function readFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const data = {};
  let key = null;
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      key = kv[1];
      data[key] = kv[2].replace(/^[>|][-+]?\s*/, '').trim();
    } else if (key && line.trim()) {
      data[key] = `${data[key]} ${line.trim()}`.replace(/\s+/g, ' ').trim();
    }
  }
  return data;
}

function countEntries(dir) {
  try {
    return fs.readdirSync(dir).length;
  } catch {
    return 0;
  }
}

/**
 * Valida o plugin do Claude contra as exigências de upload (manifesto, skills, comandos, MCP).
 * Retorna { valid, errors, warnings, manifest, skills, commands, mcpUrl, stats }.
 */
function validateClaudePlugin() {
  const errors = [];
  const warnings = [];
  const details = { manifest: null, skills: [], commands: [], mcpUrl: null, stats: {}, evalCases: 0 };

  if (!fs.existsSync(MANIFEST_PATH)) {
    errors.push('Manifesto ausente: .claude-plugin/plugin.json');
    return { valid: false, errors, warnings, pluginDir: PLUGIN_DIR, ...details };
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    details.manifest = manifest;
  } catch (e) {
    errors.push(`plugin.json inválido: ${e.message}`);
    return { valid: false, errors, warnings, pluginDir: PLUGIN_DIR, ...details };
  }

  if (!manifest.name) errors.push('plugin.json: campo "name" obrigatório');
  if (!manifest.version) errors.push('plugin.json: campo "version" obrigatório');
  if (!manifest.description) warnings.push('plugin.json: "description" recomendada para o diretório');

  const skillRels = Array.isArray(manifest.skills)
    ? manifest.skills
    : manifest.skills
      ? [manifest.skills]
      : [];

  if (!skillRels.length) errors.push('plugin.json: nenhuma skill declarada em "skills"');

  let references = 0;
  let scripts = 0;
  let assets = 0;
  let skillBytes = 0;

  for (const rel of skillRels) {
    const relClean = String(rel).replace(/^\.\//, '');
    const skillDir = path.join(PLUGIN_DIR, relClean);
    const skillFile = path.join(skillDir, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      errors.push(`${relClean}: SKILL.md ausente`);
      continue;
    }
    const content = fs.readFileSync(skillFile, 'utf8');
    const fm = readFrontmatter(content);
    if (!fm) {
      errors.push(`${relClean}/SKILL.md: frontmatter YAML ausente`);
      continue;
    }
    if (!fm.name) errors.push(`${relClean}/SKILL.md: frontmatter sem "name"`);
    if (!fm.description) errors.push(`${relClean}/SKILL.md: frontmatter sem "description" (é o que dispara a skill)`);
    if (fm.description && fm.description.length < 80) {
      warnings.push(`${relClean}/SKILL.md: "description" curta tende a não ativar a skill`);
    }
    const lines = content.split('\n').length;
    if (lines > 500) errors.push(`${relClean}/SKILL.md: ${lines} linhas (máx 500) — mover detalhe para references/`);

    // Links internos precisam existir (ignorando âncoras)
    for (const match of content.matchAll(/`((?:references|scripts|assets)\/[^`\s]+)`/g)) {
      const target = path.join(skillDir, match[1].split('#')[0]);
      if (!fs.existsSync(target)) errors.push(`${relClean}: referência quebrada → ${match[1]}`);
    }

    const refs = countEntries(path.join(skillDir, 'references'));
    const scr = countEntries(path.join(skillDir, 'scripts'));
    const ast = countEntries(path.join(skillDir, 'assets'));
    references += refs;
    scripts += scr;
    assets += ast;
    skillBytes += Buffer.byteLength(content);

    details.skills.push({
      dir: relClean,
      name: fm.name || path.basename(skillDir),
      lines,
      chars: content.length,
      references: refs,
      scripts: scr,
      assets: ast
    });
  }

  if (fs.existsSync(COMMANDS_DIR)) {
    for (const file of fs.readdirSync(COMMANDS_DIR).filter((f) => f.endsWith('.md'))) {
      const fm = readFrontmatter(fs.readFileSync(path.join(COMMANDS_DIR, file), 'utf8'));
      if (!fm || !fm.description) warnings.push(`commands/${file}: frontmatter sem "description"`);
      details.commands.push(file.replace(/\.md$/, ''));
    }
  }

  if (fs.existsSync(MCP_PATH)) {
    try {
      const mcp = JSON.parse(fs.readFileSync(MCP_PATH, 'utf8'));
      const first = Object.values(mcp.mcpServers || {})[0];
      if (first && first.url) details.mcpUrl = first.url;
    } catch (e) {
      warnings.push(`.mcp.json inválido: ${e.message}`);
    }
  }

  if (fs.existsSync(EVALS_PATH)) {
    try {
      details.evalCases = JSON.parse(fs.readFileSync(EVALS_PATH, 'utf8')).length;
    } catch {
      warnings.push('evals/triggers.json inválido');
    }
  }

  details.stats = {
    skills: details.skills.length,
    commands: details.commands.length,
    references,
    scripts,
    assets,
    skillBytes,
    evalCases: details.evalCases
  };

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    pluginDir: PLUGIN_DIR,
    ...details
  };
}

function buildClaudePluginZip() {
  return createZipBufferFromDirectory(PLUGIN_DIR);
}

module.exports = {
  PLUGIN_DIR,
  validateClaudePlugin,
  buildClaudePluginZip
};
