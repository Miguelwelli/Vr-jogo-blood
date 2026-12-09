/**
 * Empacota o plugin oficial do Claude (.zip com .claude-plugin/plugin.json + Skills + Comandos)
 * pronto para upload em claude.ai → Plugins → Adicionar → Enviar um plugin.
 */

const fs = require('fs');
const path = require('path');
const { validateClaudePlugin, buildClaudePluginZip } = require('../src/core/claude-plugin');

const outPath = path.join(__dirname, '..', 'gameforge-cortex-claude-plugin.zip');

const report = validateClaudePlugin();

if (!report.valid) {
  console.error('❌ Plugin do Claude inválido:');
  for (const err of report.errors) console.error(`   - ${err}`);
  process.exit(1);
}
for (const warn of report.warnings) console.warn(`⚠️  ${warn}`);

const buf = buildClaudePluginZip();
fs.writeFileSync(outPath, buf);

console.log(`✅ Plugin do Claude empacotado: ${outPath} (${buf.length} bytes)`);
console.log(`   ${report.manifest.name} v${report.manifest.version}`);
console.log(`   Skills (${report.skills.length}): ${report.skills.map((s) => s.name).join(', ')}`);
console.log(`   Conteúdo: ${report.stats.references} referências · ${report.stats.scripts} scripts · ${report.stats.assets} templates · ${report.stats.evalCases} casos de eval`);
console.log(`   Comandos: ${report.commands.map((c) => `/${c}`).join(', ')}`);
if (report.mcpUrl) console.log(`   MCP remoto: ${report.mcpUrl}`);
console.log('   Upload: claude.ai → Plugins → Adicionar → Enviar um plugin');
