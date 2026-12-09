/**
 * Smoke Test automatizado do GameForge Cortex:
 * Valida o Motor de Decisões, Compilador Multi-IA (ChatGPT, Gemini, Claude),
 * Auditor de Código, Servidor MCP JSON-RPC e Empacotador da Extensão Chrome/Edge.
 */

const assert = require('assert');
const path = require('path');
const {
  buildArchitectureBlueprint,
  compilePromptForModel,
  reviewGeneratedGameCode,
  listProjects,
  createProject,
  updateProjectMemory
} = require('../src/core/cortex-engine');
const { handleMcpJsonRpc } = require('../src/mcp/mcp-server');
const { createZipBufferFromDirectory } = require('../src/core/zip-builder');
const { validateClaudePlugin, buildClaudePluginZip } = require('../src/core/claude-plugin');

async function runTests() {
  console.log('🧪 Iniciando bateria de testes do GameForge Cortex...\n');

  // 1. Blueprint de Arquitetura (VR / 3D Combate)
  const bp = buildArchitectureBlueprint({
    concept: 'Jogo VR de combate visceral com espadas, sangue e parry contra gladiadores',
    engineId: 'auto',
    genreId: 'auto'
  });
  assert.strictEqual(bp.engine.id, 'web_3d_vr', 'Deveria detectar engine web_3d_vr');
  assert.strictEqual(bp.genre.id, 'action_combat_vr', 'Deveria detectar gênero action_combat_vr');
  assert.strictEqual(bp.verticalSlices.length, 3, 'Deve conter 3 Vertical Slices');
  console.log('  ✅ [1/6] Motor de Arquitetura & Detecção de Engine/Gênero OK');

  // 2. Compilação para os 3 modelos (ChatGPT, Gemini, Claude)
  for (const ai of ['chatgpt', 'gemini', 'claude']) {
    const res = compilePromptForModel({
      userRequest: 'Crie o combate físico com katana e hitstop',
      targetAI: ai,
      projectId: 'vr-blood-arena-demo'
    });
    assert(res.compiledPrompt.length > 1000, `Prompt para ${ai} deve ser completo`);
    assert(res.compiledPrompt.includes('MEMÓRIA PERSISTENTE DO PROJETO'), `Deve injetar memória no ${ai}`);
  }
  console.log('  ✅ [2/6] Compilador adaptado para ChatGPT, Gemini e Claude + Memória OK');

  // 3. Auditoria de Código (detectando falhas vs aprovando código sênior)
  const badAudit = reviewGeneratedGameCode({
    code: 'function animate() { player.position.x += 5; // TODO: fazer resto depois\n } setInterval(tick, 100);'
  });
  assert.strictEqual(badAudit.passed, false, 'Código ruim com // TODO e sem deltaTime deve reprovar');
  assert(badAudit.issues.length >= 2, 'Deve listar problemas reais');

  const goodAudit = reviewGeneratedGameCode({
    code: `
      class SwordSystem {
        constructor(pool, audioContext) { this.state = 'IDLE'; this.pool = pool; this.audio = audioContext; }
        update(dt) {
          const deltaTime = Math.min(dt, 0.05);
          this.swingTimer += deltaTime;
          if (this.hitstop > 0) { this.hitstop -= deltaTime; return; }
          this.pool.acquireParticle();
        }
      }
    `
  });
  assert.strictEqual(goodAudit.passed, true, 'Código limpo com deltaTime, State, Pool e Audio deve passar');
  console.log('  ✅ [3/6] Auditor de Código & Game Feel OK');

  // 4. Protocolo MCP (initialize + tools/list + tools/call)
  const initRes = await handleMcpJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.strictEqual(initRes.result.serverInfo.name, 'gameforge-cortex-mcp');

  const listRes = await handleMcpJsonRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  assert.strictEqual(listRes.result.tools.length, 4);

  const callRes = await handleMcpJsonRpc({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'architect_game_blueprint',
      arguments: { concept: 'Jogo 2D plataforma estilo Celeste na Godot 4' }
    }
  });
  const parsedToolOut = JSON.parse(callRes.result.content[0].text);
  assert.strictEqual(parsedToolOut.engine.id, 'godot');
  console.log('  ✅ [4/6] Servidor MCP (JSON-RPC / Claude & Gemini Tools) OK');

  // 5. Empacotador ZIP da Extensão Chrome/Edge + Memória CRUD
  const proj = createProject({ name: 'Teste Arena', concept: 'FPS rápido na Unity C#' });
  const updated = updateProjectMemory(proj.id, {
    lockModule: { name: 'PlayerMovement.cs', summary: 'Movimento com dash validado' }
  });
  assert.strictEqual(updated.lockedModules.length, 1);
  assert(listProjects().length >= 2);

  const zipBuf = createZipBufferFromDirectory(path.join(__dirname, '..', 'extension'));
  assert(zipBuf.length > 2000 && zipBuf[0] === 0x50 && zipBuf[1] === 0x4b, 'Deve gerar arquivo ZIP válido (PK header)');
  console.log('  ✅ [5/6] Memória Persistente & Gerador ZIP da Extensão Chrome/Edge OK');

  // 6. Plugin oficial do Claude (manifesto .claude-plugin + SKILL.md + comandos + MCP)
  const pluginReport = validateClaudePlugin();
  assert.strictEqual(pluginReport.valid, true, `Plugin do Claude inválido: ${pluginReport.errors.join(' | ')}`);
  assert.strictEqual(pluginReport.manifest.name, 'gameforge-cortex', 'Manifesto deve se chamar gameforge-cortex');
  assert(pluginReport.skills.length >= 5, 'Deve conter as 5 skills especialistas');
  for (const expected of ['gameforge-cortex', 'game-design-plan', 'game-feel-juice', 'game-code-audit', 'game-architecture']) {
    assert(pluginReport.skills.some((s) => s.name === expected), `Skill ausente: ${expected}`);
  }
  assert(pluginReport.commands.length >= 5, 'Deve conter os comandos /plan, /build, /audit, /juice, /memory');
  assert(pluginReport.stats.scripts >= 3, 'Skills devem trazer scripts executáveis (engine-detect, audit, tuning-audit)');
  assert(pluginReport.stats.references >= 5, 'Skills devem trazer referências (progressive disclosure)');
  assert(pluginReport.stats.evalCases >= 10, 'Deve haver casos de eval de trigger');
  assert(pluginReport.mcpUrl.includes('/mcp'), 'Deve expor o MCP remoto no .mcp.json');

  const pluginZip = buildClaudePluginZip();
  assert(pluginZip[0] === 0x50 && pluginZip[1] === 0x4b, 'ZIP do plugin deve ter assinatura PK');
  const zipText = pluginZip.toString('utf8');
  assert(zipText.includes('.claude-plugin/plugin.json'), 'ZIP deve conter o manifesto na raiz');
  assert(zipText.includes('skills/gameforge-cortex/SKILL.md'), 'ZIP deve conter a SKILL.md');
  assert(zipText.includes('references/tuning-tables.md'), 'ZIP deve incluir as referências da skill');
  assert(zipText.includes('skills/game-feel-juice/SKILL.md'), 'ZIP deve incluir a skill de game feel');
  assert(zipText.includes('skills/game-code-audit/scripts/audit.js'), 'ZIP deve incluir o auditor executável');
  assert(zipText.includes('skills/gameforge-cortex/scripts/engine-detect.js'), 'ZIP deve incluir o detector de engine');
  console.log('  ✅ [6/6] Plugin Oficial do Claude (manifest + Skill + comandos + MCP) OK');

  console.log('\n🎉 TODOS OS TESTES PASSARAM COM SUCESSO!');
}

runTests().catch((err) => {
  console.error('❌ Falha nos testes:', err);
  process.exit(1);
});
