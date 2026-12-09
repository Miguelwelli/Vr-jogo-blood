/**
 * GameForge Cortex — Validação & Empacotamento do Plugin Oficial do Claude
 * Estrutura: .claude-plugin/plugin.json (manifesto) + skills (SKILL.md) + commands + .mcp.json
 */

const fs = require('fs');
const path = require('path');
const { createZipBufferFromDirectory } = require('./zip-builder');

const PLUGIN_DIR = path.join(__dirname, '..', '..', 'claude-plugin');
const MANIFEST_PATH = path.join(PLUGIN_DIR, '.claude-plugin', 'plugin.json');
const SKILLS_DIR = path.join(PLUGIN_DIR, 'skills');
const COMMANDS_DIR = path.join(PLUGIN_DIR, 'commands');
const MCP_PATH = path.join(PLUGIN_DIR, '.mcp.json');

function readFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim();
  }
  return data;
}

function listSkillDirs() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  return fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
}

/**
 * Valida o plugin contra as exigências da Anthropic para upload em claude.ai.
 * Retorna { valid, errors, warnings, manifest, skills, commands, mcpUrl }.
 */
function validateClaudePlugin() {
  const errors = [];
  const warnings = [];
  const details = { manifest: null, skills: [], commands: [], mcpUrl: null };

  if (!fs.existsSync(MANIFEST_PATH)) {
    errors.push('Manifesto ausente: .claude-plugin/plugin.json');
  } else {
    try {
      const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      details.manifest = manifest;
      if (!manifest.name) errors.push('plugin.json: campo "name" obrigatório');
      if (!manifest.version) errors.push('plugin.json: campo "version" obrigatório');
      if (!manifest.description) warnings.push('plugin.json: "description" recomendado para exibição no diretório');
    } catch (e) {
      errors.push(`plugin.json inválido: ${e.message}`);
    }
  }

  const skillDirs = listSkillDirs();
  if (skillDirs.length === 0) errors.push('Nenhuma skill encontrada em skills/<nome>/SKILL.md');

  for (const dir of skillDirs) {
    const skillFile = path.join(SKILLS_DIR, dir, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      errors.push(`skills/${dir}: SKILL.md ausente`);
      continue;
    }
    const content = fs.readFileSync(skillFile, 'utf8');
    const fm = readFrontmatter(content);
    if (!fm) {
      errors.push(`skills/${dir}/SKILL.md: frontmatter YAML ausente`);
      continue;
    }
    if (!fm.name) errors.push(`skills/${dir}/SKILL.md: frontmatter sem "name"`);
    if (!fm.description) errors.push(`skills/${dir}/SKILL.md: frontmatter sem "description" (é o que dispara a skill)`);
    if (fm.description && fm.description.length < 40) {
      warnings.push(`skills/${dir}/SKILL.md: "description" curta tende a não ativar a skill`);
    }
    details.skills.push({ dir, name: fm.name || dir, chars: content.length });
  }

  if (fs.existsSync(COMMANDS_DIR)) {
    for (const file of fs.readdirSync(COMMANDS_DIR).filter((f) => f.endsWith('.md'))) {
      const content = fs.readFileSync(path.join(COMMANDS_DIR, file), 'utf8');
      const fm = readFrontmatter(content);
      if (!fm || !fm.description) warnings.push(`commands/${file}: frontmatter sem "description"`);
      details.commands.push(file.replace(/\.md$/, ''));
    }
  }

  if (fs.existsSync(MCP_PATH)) {
    try {
      const mcp = JSON.parse(fs.readFileSync(MCP_PATH, 'utf8'));
      const servers = mcp.mcpServers || {};
      const first = Object.values(servers)[0];
      if (first && first.url) details.mcpUrl = first.url;
    } catch (e) {
      warnings.push(`.mcp.json inválido: ${e.message}`);
    }
  }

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
