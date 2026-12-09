/**
 * GameForge Cortex — Motor Central de Decisão, Memória de Estado e Auditoria
 * Transforma pedidos comuns em Planos de Estúdio Sênior para ChatGPT, Gemini e Claude.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  ENGINES,
  GENRE_PLAYBOOKS,
  UNIVERSAL_DECISION_PROTOCOL,
  AI_FAILURE_DETECTORS,
  detectBestEngine,
  detectBestGenre
} = require('./knowledge-base');

const DATA_DIR = process.env.VERCEL
  ? '/tmp/gameforge-cortex-data'
  : path.join(__dirname, '..', '..', '.cortex-data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROJECTS_FILE)) {
    const seedProjects = createDefaultSeedProjects();
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(seedProjects, null, 2), 'utf8');
  }
}

function createDefaultSeedProjects() {
  const now = new Date().toISOString();
  return [
    {
      id: 'vr-blood-arena-demo',
      name: 'VR Blood Arena (Exemplo Pré-Configurado)',
      concept: 'Jogo de combate visceral em primeira pessoa / VR com armas brancas e de fogo em arena sombria, física de impacto localizada, esquiva/parry, ondas progressivas de inimigos inteligentes e muito game feel.',
      engineId: 'web_3d_vr',
      genreId: 'action_combat_vr',
      targetAI: 'all',
      currentPhase: 'slice_1_toy',
      createdAt: now,
      updatedAt: now,
      pillars: [
        'Impacto Físico Realista: velocidade do golpe define dano, hitstop proporcional e reação física localizada.',
        'Combate de Leitura e Ritmo: inimigos telegrafam ataques (wind-up claro), recompensando parry, esquiva e precisão.',
        'Atmosfera Intensa & Performance Cravada: iluminação dramática, áudio espacial 3D procedural e 72-90 FPS estáveis sem GC spikes.'
      ],
      lockedModules: [
        {
          name: 'src/core/GameLoop.js',
          summary: 'Loop unificado `renderer.setAnimationLoop` com deltaTime limitado a 0.05s e suporte a hitstop (`timeScale`).',
          lockedAt: now
        }
      ],
      decisionsLog: [
        {
          id: 'dec-1',
          timestamp: now,
          topic: 'Física de Combate vs Performance WebXR',
          decision: 'Usar cápsulas + hitboxes anatômicas (Cabeça 2.0x dano, Tronco 1.0x, Membros 0.7x + stagger) com Object Pool de partículas e decalques.',
          rationale: 'Garante resposta visceral instantânea e 90Hz constantes em VR sem custo excessivo de malhas convexas dinâmicas.'
        }
      ]
    }
  ];
}

function loadProjects() {
  ensureStore();
  try {
    const raw = fs.readFileSync(PROJECTS_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return createDefaultSeedProjects();
  }
}

function saveProjects(projects) {
  ensureStore();
  fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2), 'utf8');
}

function resolveEngineAndGenre({ concept = '', engineId = 'auto', genreId = 'auto' }) {
  const resolvedEngineId = engineId && engineId !== 'auto' && ENGINES[engineId]
    ? engineId
    : detectBestEngine(concept);

  const resolvedGenreId = genreId && genreId !== 'auto' && GENRE_PLAYBOOKS[genreId]
    ? genreId
    : detectBestGenre(concept);

  return {
    engine: ENGINES[resolvedEngineId] || ENGINES.web_3d_vr,
    genre: GENRE_PLAYBOOKS[resolvedGenreId] || GENRE_PLAYBOOKS.action_combat_vr
  };
}

/**
 * Gera a Matriz de Decisões Técnicas & de Game Design específica para a ideia do usuário.
 */
function buildArchitectureBlueprint({
  concept,
  engineId = 'auto',
  genreId = 'auto',
  cameraMode = 'auto',
  visualStyle = 'Estilizado de Alto Contraste & Atmosférico',
  complexity = 'studio_complete'
}) {
  const cleanConcept = (concept || 'Jogo de ação intenso com foco em mecânicas responsivas').trim();
  const { engine, genre } = resolveEngineAndGenre({ concept: cleanConcept, engineId, genreId });

  const inferredCamera = cameraMode !== 'auto'
    ? cameraMode
    : (engine.id === 'web_3d_vr'
      ? (/vr|webxr|óculos|meta quest/i.test(cleanConcept) ? '1ª Pessoa Imersiva WebXR (VR + Fallback Desktop Mouse/WASD)' : '1ª/3ª Pessoa 3D com Câmera Dinâmica')
      : (engine.id === 'web_2d' ? '2D Câmera Dinâmica com Look-Ahead & Trauma Shake' : 'Câmera Modular Desacoplada (Cinemachine / CameraRig)'));

  const verticalSlices = [
    {
      slice: 1,
      id: 'slice_1_toy',
      name: 'Slice 1 — O "Brinquedo" Perfeito (Movimento, Câmera & Ação Principal)',
      goal: 'Fazer os primeiros 30 segundos em uma arena de teste serem extremamente prazerosos de controlar antes mesmo de existirem ondas complexas.',
      deliverables: [
        'Core Loop com `deltaTime` seguro, controle de `timeScale` (para Hitstop/Slow-mo) e EventBus.',
        `Movimentação completa do jogador + ${inferredCamera} calibrada com parâmetros reais.`,
        'Mecânica principal (ataque/tiro/interação) com física responsiva, áudio procedural/espacial e feedback visual imediato.',
        'Alvos/Dummies de treino reativos que mostram dano, knockback e partículas direcionais.'
      ]
    },
    {
      slice: 2,
      id: 'slice_2_combat_ai',
      name: 'Slice 2 — Oposição Inteligente & Loop de Risco/Recompensa',
      goal: 'Introduzir inimigos com leitura clara (telegrafia), tomada de decisão tática e perigo real.',
      deliverables: [
        'Máquina de Estados (FSM) de Inimigos: `Idle -> Chase -> Telegraph (Wind-up) -> Attack -> Recover -> Staggered`.',
        'Pelo menos 3 arquétipos complementares (ex.: Agressor Rápido, Tanque/Guarda que exige flanqueio ou parry, Atirador/Controlador de Espaço).',
        'Sistema de Defesa ativa do jogador (Dash/Esquiva com i-frames, Bloqueio/Parry com janela recompensadora ou Cobertura).',
        'Object Pooling completo para zero engasgos em momentos intensos.'
      ]
    },
    {
      slice: 3,
      id: 'slice_3_progression_polish',
      name: 'Slice 3 — Progressão, Ondas/Fases, HUD Diegética & Polimento Final',
      goal: 'Transformar o combate excelente em um jogo completo com início, escalada de tensão, clímax e rejogabilidade.',
      deliverables: [
        'Diretor de Ondas / Progressão de Fases com curva de intensidade e evento de Boss/Clímax.',
        'Sistema de Upgrades / Arsenal que muda o estilo de jogo (sinergias reais, não apenas +5% de status).',
        'HUD limpa e reativa a eventos + Tela Inicial, Pause, Resumo de Partida e Reinício Instantâneo (<0.5s).',
        'Passagem final de Polimento ("Juice"): ajuste fino de mixagem sonora, iluminação, pós-processamento e acessibilidade/conforto.'
      ]
    }
  ];

  const tuningParameters = buildRecommendedTuning(engine.id, genre.id);

  return {
    concept: cleanConcept,
    engine,
    genre,
    cameraMode: inferredCamera,
    visualStyle,
    complexity,
    decisionProtocol: UNIVERSAL_DECISION_PROTOCOL,
    tuningParameters,
    verticalSlices
  };
}

function buildRecommendedTuning(engineId, genreId) {
  const base = {
    maxDeltaTimeClampSec: 0.05,
    hitstopLightMs: 35,
    hitstopHeavyMs: 65,
    audioPitchRandomRange: [0.9, 1.12],
    enemyTelegraphWindowMs: '400ms - 650ms (nunca dano instantâneo sem aviso!)'
  };

  if (genreId === 'platformer_metroidvania') {
    return {
      ...base,
      coyoteTimeMs: 100,
      jumpBufferMs: 120,
      gravityRise: '2400 px/s²',
      gravityFallMultiplier: '1.85x (queda firme, zero flutuação lunar)',
      dashDurationMs: 140,
      invulnerabilityFramesMs: 800
    };
  }

  if (engineId === 'web_3d_vr' || genreId === 'action_combat_vr') {
    return {
      ...base,
      targetFrameRate: '72Hz / 90Hz (VR) ou 60+ FPS estável (Desktop)',
      vrComfortOptions: 'PlayerRig desacoplado + Snap Turn (30°/45°) + Smooth Locomotion com Vignette opcional',
      minSwingVelocityForDamage: '1.8 m/s (evita "wiggle" sem peso da espada em VR)',
      parryPerfectWindowMs: 180,
      hitboxZones: 'Head (2.0x crítico + stagger imediato), Torso (1.0x), Limbs (0.75x + desarme/lentidão)'
    };
  }

  return {
    ...base,
    playerAccelerationTimeMs: 90,
    playerDecelerationTimeMs: 75,
    dashCooldownSec: 1.1,
    screenShakeDecayRate: 'Trauma² com decaimento linear de 2.4/s'
  };
}

/**
 * Compila o Mega-Prompt Estruturado ("Cortex Injection") adaptado especificamente
 * para ChatGPT, Gemini ou Claude, incluindo memória de projeto para não quebrar código!
 */
function compilePromptForModel({
  concept,
  userRequest,
  targetAI = 'claude', // 'chatgpt' | 'gemini' | 'claude' | 'universal'
  engineId = 'auto',
  genreId = 'auto',
  activeSlice = 'slice_1_toy',
  mode = 'architect_and_build', // 'plan_only' | 'architect_and_build' | 'extend_feature' | 'refactor_fix'
  projectId = null
}) {
  const effectiveConcept = (concept || userRequest || '').trim();
  const projects = loadProjects();
  const linkedProject = projectId ? projects.find((p) => p.id === projectId) : null;

  const blueprint = buildArchitectureBlueprint({
    concept: linkedProject ? `${linkedProject.concept}\nPedido atual: ${effectiveConcept}` : effectiveConcept,
    engineId: engineId !== 'auto' ? engineId : (linkedProject?.engineId || 'auto'),
    genreId: genreId !== 'auto' ? genreId : (linkedProject?.genreId || 'auto')
  });

  const selectedSlice = blueprint.verticalSlices.find((s) => s.id === activeSlice) || blueprint.verticalSlices[0];

  const modelAdapterHeader = getModelSpecificAdapter(targetAI);
  const memoryBlock = buildProjectMemorySection(linkedProject);
  const modeInstructions = getModeSpecificInstructions(mode, selectedSlice);

  const compiledPrompt = `${modelAdapterHeader}
# 🧠 PROTOCOLO GAMEFORGE CORTEX v1.0 — MODO ESTÚDIO SÊNIOR DE JOGOS
Você NÃO vai agir como um assistente comum que gera protótipos rasos, quadrados sem física ou código espaguete.
Você agora opera como **Diretor de Game Design + Arquiteto Principal de Engine**, seguindo regras estritas de decisão antes de escrever uma única linha de código.

---

## 🎯 1. BRIEFING DO JOGO & PEDIDO ATUAL
- **Conceito / Pedido do Criador:** ${userRequest || effectiveConcept}
- **Engine & Stack Alvo:** ${blueprint.engine.name} (${blueprint.engine.languages.join(' / ')})
- **Padrão de Arquitetura Obrigatório:** ${blueprint.engine.architecturePattern}
- **Gênero & Playbook de Design:** ${blueprint.genre.name}
- **Câmera & Perspectiva:** ${blueprint.cameraMode}
${memoryBlock}
---

## ⚖️ 2. PROTOCOLO OBRIGATÓRIO DE PENSAMENTO (FAÇA ISSO ANTES DO CÓDIGO!)
Antes de gerar código, apresente de forma objetiva e cirúrgica o seu **Bloco de Decisões de Engenharia & Design** respondendo:
1. **Core Loop de 30s ("Toy First"):** Por que controlar o personagem e executar a ação principal já é visceral e divertido nos primeiros 10 segundos?
2. **Tabela de Parâmetros Físicos Reais:** Velocidades, aceleração, gravidade, janelas de reação, cooldowns e curvas (baseie-se nos valores recomendados abaixo).
3. **Mapa Modular de Arquivos/Sistemas:** Quem faz o quê e como os módulos conversam por eventos sem acoplamento espaguete.
4. **Orçamento de "Game Feel" (Juice):** Como este corte implementa impacto visual, sonoro (mesmo procedural/WebAudio se não houver assets externos) e tátil/câmera.

### 📊 Parâmetros Calibrados de Referência (Ajuste com justificativa técnica):
${Object.entries(blueprint.tuningParameters).map(([k, v]) => `- \`${k}\`: ${JSON.stringify(v)}`).join('\n')}

---

## 🛡️ 3. REGRAS INEGOCIÁVEIS DA ENGINE (${blueprint.engine.name})
${blueprint.engine.nonNegotiableRules.map((rule, i) => `${i + 1}. ${rule}`).join('\n')}

### 🚫 ANTI-PADRÕES TERMINANTEMENTE PROIBIDOS:
${blueprint.engine.antiPatterns.map((ap) => `- ❌ ${ap}`).join('\n')}
- ❌ PROIBIDO escrever \`// TODO: implementar depois\`, \`// resto do código aqui\` ou omitir partes críticas que quebrem a execução.
- ❌ PROIBIDO reescrever do zero ou apagar sistemas que já funcionavam quando estiver adicionando uma feature nova — preserve contratos existentes!

---

## 🔥 4. PILARES DE GAME DESIGN & "JUICE" OBRIGATÓRIO (${blueprint.genre.name})
### Pilares de Decisão:
${blueprint.genre.corePillars.map((p) => `- **Pilar:** ${p}`).join('\n')}

### Checklist de Game Feel Obrigatório neste Jogo:
${blueprint.genre.mandatoryJuice.map((j) => `- [x] ${j}`).join('\n')}

### Estrutura Modular Recomendada:
\`\`\`text
${blueprint.engine.recommendedFolderTree.join('\n')}
\`\`\`

---

## 🚀 5. MISSÃO DE EXECUÇÃO ATUAL (${mode.toUpperCase()})
${modeInstructions}

Ao final da sua resposta, inclua sempre uma seção curta chamada **"🧭 PRÓXIMO PASSO DO ESTÚDIO (MEMÓRIA CORTEX)"** listando:
1. Quais módulos ficaram prontos e estáveis agora;
2. O que testar imediatamente no jogo;
3. Qual decisão de Game Design você recomenda tomarmos no próximo passo.`;

  return {
    targetAI,
    mode,
    activeSlice: selectedSlice,
    blueprint,
    compiledPrompt,
    stats: {
      characterCount: compiledPrompt.length,
      rulesInjected: blueprint.engine.nonNegotiableRules.length + blueprint.genre.mandatoryJuice.length,
      antiPatternsGuarded: blueprint.engine.antiPatterns.length + 2
    }
  };
}

function getModelSpecificAdapter(targetAI) {
  switch ((targetAI || '').toLowerCase()) {
    case 'claude':
      return `<cortex_system_directive target="Claude">
Use raciocínio arquitetural profundo antes de codificar. Estruture artefatos/arquivos de código limpos, completos e modulares. Nunca trunque funções com comentários de omissão. Priorize sensação tátil de gameplay ("game feel"), máquinas de estado explícitas e código limpo pronto para rodar.
</cortex_system_directive>\n`;
    case 'chatgpt':
      return `[DIRECTIVA DE ARQUITETO DE JOGOS — CHATGPT]
Pare e planeje como um Lead Game Designer + Principal Engine Programmer antes de escrever código. Não entregue esqueletos genéricos nem resumos superficiais: cada sistema entregue neste turno deve ter matemática real, física calibrada com deltaTime, feedback audiovisual e zero placeholders.\n`;
    case 'gemini':
      return `[SISTEMA GAMEFORGE CORTEX — GEMINI STUDIO MODE]
Ative análise de contexto amplo e verificação matemática de física/colisão. Valide todas as referências entre módulos antes de exibir o código final para garantir zero variáveis indefinidas, zero imports quebrados e fidelidade total às regras da engine.\n`;
    default:
      return `[PROTOCOLO UNIVERSAL GAMEFORGE CORTEX — MULTI-IA]\n`;
  }
}

function buildProjectMemorySection(project) {
  if (!project) return '';

  const locked = (project.lockedModules || []).length > 0
    ? project.lockedModules.map((m) => `  - 🔒 \`${m.name}\`: ${m.summary}`).join('\n')
    : '  - (Nenhum módulo travado ainda — este é o alicerce inicial)';

  const decisions = (project.decisionsLog || []).length > 0
    ? project.decisionsLog.slice(-5).map((d) => `  - 📌 **${d.topic}:** ${d.decision}`).join('\n')
    : '  - (Sem decisões anteriores registradas)';

  return `
### 💾 MEMÓRIA PERSISTENTE DO PROJETO: "${project.name}"
- **Visão Base do Projeto:** ${project.concept}
- **Módulos Já Construídos e Travados (NÃO QUEBRE ESTES CONTRATOS!):**
${locked}
- **Decisões Arquiteturais Já Tomadas:**
${decisions}
`;
}

function getModeSpecificInstructions(mode, selectedSlice) {
  if (mode === 'plan_only') {
    return `**MODO APENAS ARQUITETURA & GDD VIVO (SEM CÓDIGO AINDA):**
1. Analise criticamente a ideia do usuário e proponha **3 escolhas criativas fortes** que elevam o jogo de "comum" para "inesquecível".
2. Entregue o **GDD Enxuto de Engenharia** (Core Loop, Controles Exatos, 3 Arquétipos de Inimigos/Desafios, Sistema de Progressão e Árvore de Arquivos).
3. Defina exatamente o escopo dos **3 Vertical Slices** e aguarde aprovação para codificar o Slice 1.`;
  }

  if (mode === 'extend_feature') {
    return `**MODO EXPANSÃO SEGURA DE MECÂNICA (ZERO REGRESSÃO):**
1. Analise como a nova mecânica pedida se conecta ao \`EventBus\` / Interfaces existentes sem reescrever o jogo inteiro.
2. Mostre **apenas os novos módulos completos** e os **pontos cirúrgicos de integração** nos arquivos existentes (indicando exatamente onde entra cada conexão).
3. Garanta que a nova mecânica já nasça com feedback sonoro, visual e balanceamento integrado.`;
  }

  if (mode === 'refactor_fix') {
    return `**MODO AUDITORIA, CORREÇÃO DE BUGS & ELEVAÇÃO DE GAME FEEL:**
1. Identifique a causa-raiz exata do problema físico, lógico ou de arquitetura (não aplique gambiarras paliativas).
2. Corrija preservando todas as funcionalidades que já estavam funcionando.
3. Aproveite para refinar a responsividade dos controles e a clareza visual da mecânica afetada.`;
  }

  return `**MODO CONSTRUÇÃO DE VERTICAL SLICE JOGÁVEL — FOCO ATUAL: ${selectedSlice.name}**
- **Objetivo deste Slice:** ${selectedSlice.goal}
- **Entregáveis Obrigatórios 100% Funcionais Agora:**
${selectedSlice.deliverables.map((d) => `  1. ${d}`).join('\n')}
- Se for um jogo Web (Three.js / WebXR / HTML5 Canvas) e o usuário quiser testar imediatamente no navegador, entregue código **100% executável, auto-contido ou claramente separado por módulos**, com controles explicados na tela, áudio procedural WebAudio (para não depender de arquivos MP3 externos ausentes) e visual caprichado!`;
}

/**
 * Audita código gerado pelo ChatGPT, Gemini ou Claude para caçar vícios clássicos de IA
 * e devolver um prompt de correção cirúrgica se encontrar problemas.
 */
function reviewGeneratedGameCode({ code = '', engineId = 'auto', concept = '' }) {
  const trimmed = (code || '').trim();
  if (!trimmed) {
    return {
      score: 0,
      grade: 'F',
      passed: false,
      issues: [{
        id: 'empty_code',
        severity: 'critical',
        name: 'Nenhum código fornecido para auditoria',
        fixAdvice: 'Cole o código gerado pelo ChatGPT, Gemini ou Claude para o Cortex inspecionar.'
      }],
      strengths: [],
      repairPrompt: ''
    };
  }

  const resolvedEngineId = engineId !== 'auto' && ENGINES[engineId]
    ? engineId
    : detectBestEngine(`${concept}\n${trimmed.slice(0, 1500)}`);

  const issues = [];
  const strengths = [];

  for (const detector of AI_FAILURE_DETECTORS) {
    let triggered = false;
    let matchSample = null;

    if (detector.regex) {
      detector.regex.lastIndex = 0;
      const match = detector.regex.exec(trimmed);
      if (match) {
        triggered = true;
        matchSample = match[0].slice(0, 120);
      }
    } else if (typeof detector.customCheck === 'function') {
      triggered = detector.customCheck(trimmed);
    }

    if (triggered) {
      issues.push({
        id: detector.id,
        name: detector.name,
        severity: detector.severity,
        sample: matchSample,
        fixAdvice: detector.fixAdvice
      });
    }
  }

  // Checagens positivas de qualidade de engenharia de jogos
  if (/(deltaTime|dt\b|clock\.getDelta|Time\.deltaTime|_physics_process)/i.test(trimmed)) {
    strengths.push('Usa DeltaTime para movimentação independente de taxa de quadros.');
  } else if (trimmed.length > 250) {
    issues.push({
      id: 'no_deltatime_detected',
      name: 'DeltaTime não identificado claramente no código',
      severity: 'high',
      sample: null,
      fixAdvice: 'Garanta que toda velocidade, física e timers usem `deltaTime` (com limite máximo em quedas de FPS).'
    });
  }

  if (/(hitstop|timeScale|time_scale|shake|trauma|particle|Particle)/i.test(trimmed)) {
    strengths.push('Contém ganchos explícitos de Game Feel (Hitstop / Screen Shake / Partículas).');
  }

  if (/(State|FSM|enum\s+\w*State|switch\s*\(\s*\w*\.state)/i.test(trimmed)) {
    strengths.push('Estrutura estados explícitos (State Machine) em vez de dezenas de booleanos soltos.');
  }

  if (/(pool|Pool|acquire|release)/i.test(trimmed)) {
    strengths.push('Implementa Object Pooling para evitar travamentos de memória.');
  }

  if (/(setAnimationLoop|xr\.enabled|WebXR|XRController|OpenXR)/i.test(trimmed)) {
    strengths.push('Compatibilidade nativa com loop e controladores VR / XR detectada.');
  }

  // Cálculo de nota (0 a 100)
  let score = 88;
  for (const issue of issues) {
    if (issue.severity === 'critical') score -= 30;
    else if (issue.severity === 'high') score -= 18;
    else score -= 10;
  }
  score += Math.min(strengths.length * 4, 12);
  score = Math.max(5, Math.min(100, score));

  const grade = score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 68 ? 'B' : score >= 50 ? 'C' : 'D';

  const repairPrompt = issues.length === 0
    ? '✅ Código aprovado pelo GameForge Cortex! Você pode travar este módulo na Memória do Projeto e avançar para o próximo Vertical Slice.'
    : buildRepairPrompt(issues, ENGINES[resolvedEngineId] || ENGINES.web_3d_vr);

  return {
    engineDetected: resolvedEngineId,
    score,
    grade,
    passed: score >= 75 && !issues.some((i) => i.severity === 'critical'),
    issues,
    strengths,
    repairPrompt
  };
}

function buildRepairPrompt(issues, engine) {
  return `# 🔧 AUDITORIA GAMEFORGE CORTEX — CORREÇÃO OBRIGATÓRIA DE QUALIDADE
Analisei o código que você acabou de gerar para **${engine.name}** e detectei **${issues.length} falha(s) de engenharia/game feel** que precisam ser corrigidas imediatamente antes de avançarmos:

${issues.map((iss, idx) => `${idx + 1}. **[${iss.severity.toUpperCase()}] ${iss.name}**${iss.sample ? `\n   - Trecho detectado: \`${iss.sample.replace(/\s+/g, ' ')}\`` : ''}\n   - **Como corrigir:** ${iss.fixAdvice}`).join('\n\n')}

### Regras para sua resposta de correção:
1. Corrija TODOS os pontos acima mantendo intacto o que já estava funcionando.
2. NÃO use \`// TODO\` ou omissões de código — entregue os módulos corrigidos prontos para rodar.
3. Confirme brevemente no topo o que foi ajustado em cada item.`;
}

// CRUD de Projetos (Memória Persistente Anti-Amnésia entre sessões e entre IAs)
function listProjects() {
  return loadProjects();
}

function getProjectById(id) {
  return loadProjects().find((p) => p.id === id) || null;
}

function createProject({ name, concept, engineId = 'auto', genreId = 'auto', targetAI = 'all' }) {
  const projects = loadProjects();
  const { engine, genre } = resolveEngineAndGenre({ concept, engineId, genreId });
  const now = new Date().toISOString();
  const id = `${(name || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28)}-${crypto.randomBytes(3).toString('hex')}`;

  const newProject = {
    id,
    name: (name || 'Novo Jogo Cortex').trim(),
    concept: (concept || '').trim(),
    engineId: engine.id,
    genreId: genre.id,
    targetAI,
    currentPhase: 'slice_1_toy',
    createdAt: now,
    updatedAt: now,
    pillars: genre.corePillars.slice(0, 3),
    lockedModules: [],
    decisionsLog: [
      {
        id: `dec-${Date.now()}`,
        timestamp: now,
        topic: 'Arquitetura Inicial Selecionada',
        decision: `${engine.name} usando ${engine.architecturePattern}`,
        rationale: 'Definido automaticamente pelo GameForge Cortex para máxima modularidade e Game Feel.'
      }
    ]
  };

  projects.unshift(newProject);
  saveProjects(projects);
  return newProject;
}

function updateProjectMemory(id, { lockModule, addDecision, currentPhase }) {
  const projects = loadProjects();
  const idx = projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const proj = projects[idx];
  const now = new Date().toISOString();

  if (currentPhase) {
    proj.currentPhase = currentPhase;
  }

  if (lockModule && lockModule.name) {
    const existingIdx = proj.lockedModules.findIndex((m) => m.name === lockModule.name);
    const entry = {
      name: lockModule.name.trim(),
      summary: (lockModule.summary || 'Módulo validado e estável').trim(),
      lockedAt: now
    };
    if (existingIdx >= 0) proj.lockedModules[existingIdx] = entry;
    else proj.lockedModules.push(entry);
  }

  if (addDecision && addDecision.topic && addDecision.decision) {
    proj.decisionsLog.push({
      id: `dec-${Date.now()}`,
      timestamp: now,
      topic: addDecision.topic.trim(),
      decision: addDecision.decision.trim(),
      rationale: (addDecision.rationale || '').trim()
    });
  }

  proj.updatedAt = now;
  projects[idx] = proj;
  saveProjects(projects);
  return proj;
}

module.exports = {
  ENGINES,
  GENRE_PLAYBOOKS,
  UNIVERSAL_DECISION_PROTOCOL,
  buildArchitectureBlueprint,
  compilePromptForModel,
  reviewGeneratedGameCode,
  listProjects,
  getProjectById,
  createProject,
  updateProjectMemory
};
