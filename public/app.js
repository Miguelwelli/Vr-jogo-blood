/* GameForge Cortex — Lógica do Estúdio Web Interativo */

const PRESETS = {
  vr_blood: {
    request: 'Quero um jogo 3D / WebXR (com suporte Desktop + VR) de combate visceral em arena escura estilo Blade & Sorcery / Blood Trail: espada física que exige velocidade real de corte, revólver na mão secundária, inimigos com hitboxes por membro (cabeça/tronco/braços), parry com faíscas, hitstop pesado e sangue direcional.',
    engine: 'web_3d_vr',
    genre: 'action_combat_vr'
  },
  fps_arena: {
    request: 'Quero um FPS rápido de arena estilo ULTRAKILL e DOOM Eternal onde o jogador ganha vida ao acertar inimigos de perto, tem dash no ar, slide, shotgun com gancho e inimigos agressivos que forçam movimento constante.',
    engine: 'web_3d_vr',
    genre: 'fps_tps_shooter'
  },
  metroidvania: {
    request: 'Quero um Action-Platformer 2D estilo Hollow Knight + Celeste com pulo cirúrgico, coyote time, ataque em 4 direções (incluindo pogo jump por cima dos inimigos/espinhos), dash com sombra e boss que telegrafa 3 ataques diferentes.',
    engine: 'web_2d',
    genre: 'platformer_metroidvania'
  },
  unity_roguelike: {
    request: 'Crie a arquitetura e os scripts C# na Unity para um Roguelike 3D isométrico estilo Hades com armas baseadas em ScriptableObjects, bênçãos com sinergia elemental, ObjectPool de projéteis e StateMachine limpa.',
    engine: 'unity',
    genre: 'roguelike_survivor'
  }
};

const SAMPLE_BAD_CODE = `// Exemplo típico que as IAs geram sem o plugin:
let playerX = 100;
function animate() {
  requestAnimationFrame(animate);
  // Movimento sem deltaTime (quebra em 144Hz ou 90Hz VR!)
  player.position.x += 0.2;
  const geom = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  // TODO: implementar IA dos inimigos, colisão real e som depois
  // rest of code here...
}
setInterval(spawnEnemy, 2000);`;

const SAMPLE_GOOD_CODE = `// Exemplo seguindo o protocolo GameForge Cortex:
const _tmpDir = new THREE.Vector3();
class CombatSystem {
  constructor(eventBus, particlePool, audioSynth) {
    this.state = 'READY';
    this.hitstopTimer = 0;
    this.pool = particlePool;
    this.audio = audioSynth;
    this.events = eventBus;
  }

  update(rawDelta) {
    const deltaTime = Math.min(rawDelta, 0.05);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= deltaTime;
      return;
    }
    this.updateSwingPhysics(deltaTime);
  }

  onBladeImpact(enemy, velocity, hitNormal) {
    if (velocity < 1.8) return;
    this.hitstopTimer = 0.055; // 55ms visceral hitstop
    this.pool.acquireDirectionalBurst(enemy.position, hitNormal, 18);
    this.audio.playImpactSound({ pitch: 0.92 + Math.random() * 0.18 });
    this.events.emit('camera:shake', { trauma: 0.45 });
  }
}`;

document.addEventListener('DOMContentLoaded', () => {
  // Atualizar URLs vivas na aba de instalação (funciona em localhost, preview e Vercel!)
  const origin = window.location.origin;
  const openApiEl = document.getElementById('liveOpenApiUrl');
  const mcpEl = document.getElementById('liveMcpEndpoint');
  if (openApiEl) openApiEl.textContent = `${origin}/openapi.json`;
  if (mcpEl) mcpEl.textContent = `${origin}/mcp`;

  // Sistema de Abas
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');
    });
  });

  // Carregar Projetos na Memória
  loadProjectsUI();

  // Presets de Estúdio
  document.querySelectorAll('[data-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const p = PRESETS[chip.dataset.preset];
      if (!p) return;
      document.getElementById('studioRequest').value = p.request;
      document.getElementById('studioEngine').value = p.engine;
      document.getElementById('studioGenre').value = p.genre;
      generateStudioDirective();
    });
  });

  document.getElementById('btnGenerateStudio').addEventListener('click', generateStudioDirective);

  document.getElementById('btnCopyCompiled').addEventListener('click', async () => {
    const out = document.getElementById('compiledPromptOutput').value;
    if (!out) return;
    await navigator.clipboard.writeText(out);
    const btn = document.getElementById('btnCopyCompiled');
    const old = btn.textContent;
    btn.textContent = '✅ Copiado! Cole no ChatGPT/Gemini/Claude';
    setTimeout(() => { btn.textContent = old; }, 2200);
  });

  // Criar projeto e travar módulo
  document.getElementById('btnCreateProject').addEventListener('click', createNewProjectUI);
  document.getElementById('btnLockModule').addEventListener('click', lockModuleUI);

  // Auditor de Código
  document.getElementById('btnSampleBadCode').addEventListener('click', () => {
    document.getElementById('auditCodeInput').value = SAMPLE_BAD_CODE;
    runCodeAuditUI();
  });

  document.getElementById('btnSampleGoodCode').addEventListener('click', () => {
    document.getElementById('auditCodeInput').value = SAMPLE_GOOD_CODE;
    runCodeAuditUI();
  });

  document.getElementById('btnRunAudit').addEventListener('click', runCodeAuditUI);

  // Carrega o preset VR Blood Arena na abertura para já mostrar valor imediato
  const vrPreset = PRESETS.vr_blood;
  document.getElementById('studioRequest').value = vrPreset.request;
  document.getElementById('studioEngine').value = vrPreset.engine;
  document.getElementById('studioGenre').value = vrPreset.genre;
  generateStudioDirective();
});

async function generateStudioDirective() {
  const userRequest = document.getElementById('studioRequest').value.trim();
  if (!userRequest) return;

  const payload = {
    userRequest,
    targetAI: document.getElementById('studioTargetAI').value,
    engineId: document.getElementById('studioEngine').value,
    genreId: document.getElementById('studioGenre').value,
    mode: document.getElementById('studioMode').value,
    activeSlice: document.getElementById('studioSlice').value,
    projectId: document.getElementById('studioProject').value || null
  };

  const summaryEl = document.getElementById('blueprintSummary');
  summaryEl.innerHTML = '<div class="empty-hint">⚙️ Calculando matriz de decisões de Game Design e Engenharia...</div>';

  const res = await fetch('/api/compile-prompt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();

  document.getElementById('compiledPromptOutput').value = data.compiledPrompt || '';

  const bp = data.blueprint;
  if (bp) {
    summaryEl.innerHTML = `
      <div>
        <span class="bp-tag">🛠️ ${escapeHtml(bp.engine.name)}</span>
        <span class="bp-tag">🎯 ${escapeHtml(bp.genre.name)}</span>
        <span class="bp-tag">🛡️ ${data.stats.rulesInjected} Regras + Juice Injetados</span>
      </div>
      <div style="margin-top:8px;font-weight:700;color:#fff;">Padrão de Arquitetura Selecionado:</div>
      <div style="color:#cbd5e1;font-size:12.5px;margin-bottom:8px;">${escapeHtml(bp.engine.architecturePattern)}</div>

      <div style="font-weight:700;color:#fff;">Checklist de "Juice" & Sensação Obrigatória:</div>
      <ul class="bp-list">
        ${bp.genre.mandatoryJuice.map((j) => `<li>${escapeHtml(j)}</li>`).join('')}
      </ul>

      <div style="font-weight:700;color:#fff;">Escopo do Slice Atual (${escapeHtml(data.activeSlice.name)}):</div>
      <ul class="bp-list">
        ${data.activeSlice.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
      </ul>
    `;
  }
}

async function loadProjectsUI() {
  const res = await fetch('/api/projects');
  const projects = await res.json();

  const select = document.getElementById('studioProject');
  const currentVal = select.value;
  select.innerHTML = '<option value="">(Sem projeto vinculado)</option>';

  const listEl = document.getElementById('projectsListContainer');
  listEl.innerHTML = '';

  projects.forEach((p, index) => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `🔒 ${p.name}`;
    select.appendChild(opt);
    if (!currentVal && index === 0) {
      select.value = p.id;
    }

    const lockedHtml = (p.lockedModules || []).length
      ? p.lockedModules.map((m) => `<li><code>${escapeHtml(m.name)}</code> — ${escapeHtml(m.summary)}</li>`).join('')
      : '<li><em>Nenhum módulo travado ainda.</em></li>';

    const card = document.createElement('div');
    card.className = 'proj-item';
    card.innerHTML = `
      <div class="proj-title">
        <span>🎮 ${escapeHtml(p.name)}</span>
        <span class="version-pill">${escapeHtml(p.engineId)}</span>
      </div>
      <p class="muted" style="margin:6px 0;">${escapeHtml(p.concept)}</p>
      <div style="font-size:12px;font-weight:700;color:#fda4af;">Módulos Protegidos contra Regressão:</div>
      <ul class="bp-list" style="margin-bottom:0;">${lockedHtml}</ul>
    `;
    listEl.appendChild(card);
  });

  if (currentVal) select.value = currentVal;
}

async function createNewProjectUI() {
  const name = document.getElementById('newProjName').value.trim();
  const concept = document.getElementById('newProjConcept').value.trim();
  if (!name || !concept) return;

  await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      concept,
      engineId: document.getElementById('newProjEngine').value,
      genreId: document.getElementById('newProjGenre').value
    })
  });

  document.getElementById('newProjName').value = '';
  document.getElementById('newProjConcept').value = '';
  await loadProjectsUI();
}

async function lockModuleUI() {
  const projectId = document.getElementById('studioProject').value || 'vr-blood-arena-demo';
  const modName = document.getElementById('lockModuleName').value.trim();
  const summary = document.getElementById('lockModuleSummary').value.trim();
  if (!modName) return;

  await fetch(`/api/projects/${encodeURIComponent(projectId)}/memory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lockModule: { name: modName, summary }
    })
  });

  document.getElementById('lockModuleName').value = '';
  document.getElementById('lockModuleSummary').value = '';
  await loadProjectsUI();
}

async function runCodeAuditUI() {
  const code = document.getElementById('auditCodeInput').value;
  const outEl = document.getElementById('auditResultContainer');
  outEl.innerHTML = '<div class="empty-hint">🔍 Inspecionando física, memória e Game Feel...</div>';

  const res = await fetch('/api/audit-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const report = await res.json();

  const scoreColor = report.score >= 80 ? '#4ade80' : report.score >= 60 ? '#fbbf24' : '#f43f5e';

  const strengthsHtml = (report.strengths || []).map((s) => `<div class="strength-item">✅ ${escapeHtml(s)}</div>`).join('');
  const issuesHtml = (report.issues || []).length
    ? report.issues.map((iss) => `
      <div class="issue-card">
        <strong>[${escapeHtml(iss.severity.toUpperCase())}] ${escapeHtml(iss.name)}</strong><br/>
        <span style="color:#cbd5e1;">💡 Como resolver: ${escapeHtml(iss.fixAdvice)}</span>
      </div>
    `).join('')
    : '<div class="strength-item" style="margin:10px 0;">🏆 Zero anti-padrões detectados! Código pronto para o próximo Vertical Slice.</div>';

  outEl.innerHTML = `
    <div class="score-banner">
      <div>
        <div style="font-size:12px;color:#94a3b8;font-weight:700;">ÍNDICE DE QUALIDADE CORTEX</div>
        <div style="font-size:13px;color:#e2e8f0;">Engine detectada: <code>${escapeHtml(report.engineDetected || 'auto')}</code></div>
      </div>
      <div class="score-big" style="color:${scoreColor};">${report.score}/100 (${escapeHtml(report.grade)})</div>
    </div>
    ${strengthsHtml}
    <div style="margin-top:10px;">${issuesHtml}</div>
    <label class="field-label">Prompt de Correção Cirúrgica (Copie e envie para a IA):</label>
    <textarea rows="6" readonly>${escapeHtml(report.repairPrompt || '')}</textarea>
  `;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
