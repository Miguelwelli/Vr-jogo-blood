/**
 * GameForge Cortex — Fallback Local Embutido na Extensão
 * Garante que a extensão funcione 100% mesmo se o Backend API estiver offline,
 * e sincronize automaticamente quando a URL da API/Vercel estiver configurada!
 */
window.GameForgeLocalFallback = (function () {
  const ENGINE_RULES = {
    web_3d_vr: {
      name: 'Web 3D / VR (Three.js, WebXR, Babylon.js)',
      pattern: 'ECS Leve / Loop Desacoplado (Core, Input, Physics, Combat, JuiceFX, HUD)',
      rules: [
        'Use `renderer.setAnimationLoop` (suporte nativo 72/90Hz em VR) + `deltaTime` limitado a `0.05s`.',
        'PROIBIDO instanciar `new THREE.Vector3/Geometry/Material` dentro do loop de frame (use Object Pool).',
        'Em VR/WebXR: use `PlayerRig` desacoplado, Snap Turn + Vignette opcional e feedback háptico nos controles.',
        'Separe Estado Lógico (HP, FSM de IA, Hitboxes) da malha visual (`THREE.Mesh`).'
      ]
    },
    web_2d: {
      name: 'Web 2D (HTML5 Canvas, Phaser 3, PixiJS)',
      pattern: 'State Machine + Sistemas Modulares + Sintetizador WebAudio',
      rules: [
        'Implemente Clamped DeltaTime + separação estrita entre `update(dt)` e `render(ctx)`.',
        'Inclua Coyote Time (100ms) e Input Buffering (120ms) para controles responsivos.',
        'Resolva colisão AABB separadamente no eixo X e depois no eixo Y.',
        'Use Object Pool para projéteis/partículas e WebAudio procedural (nunca entregue quadrados mudos).'
      ]
    },
    unity: {
      name: 'Unity (C# — 2D, 3D, XR)',
      pattern: 'ScriptableObjects + Component Composition + C# Events (Zero Singleton Spaghetti)',
      rules: [
        'PROIBIDO `GameObject.Find` ou `GetComponent` no `Update()`. Faça cache no `Awake()`.',
        'Leitura de Input no `Update()` e forças físicas exclusivamente no `FixedUpdate()`.',
        'Balanceamento (armas, inimigos, ondas) em `ScriptableObject` e `ObjectPool<T>` nativo.'
      ]
    },
    godot: {
      name: 'Godot 4.x (GDScript Tipado)',
      pattern: 'Node Composition + "Call Down, Signal Up" + Custom Resources',
      rules: [
        'Tipagem estática obrigatória em todo GDScript 2.0 (`var speed: float = 220.0`).',
        'Regra de ouro: "Call Down, Signal Up" — nunca use `get_parent().get_parent()`.',
        'Componha entidades com `HealthComponent`, `HitboxComponent`, `HurtboxComponent` e `StateMachine`.'
      ]
    },
    unreal: {
      name: 'Unreal Engine 5 (C++ / Blueprints)',
      pattern: 'Gameplay Framework + ActorComponents + PrimaryDataAssets + Enhanced Input',
      rules: [
        'Desative Tick desnecessário (`bCanEverTick = false`); prefira Timers e Delegates.',
        'Use `Enhanced Input`, `UActorComponent` e `IDamageableInterface`.'
      ]
    },
    roblox: {
      name: 'Roblox Studio (Luau Strict)',
      pattern: 'Server-Authoritative Services + Client Prediction VFX + Trove Cleanup',
      rules: [
        'Use `--!strict` em todos os scripts. Nunca confie no cliente para calcular dano ou cooldown.',
        'Cliente faz VFX imediato a 60fps; Servidor valida distância, hitbox e estado real.'
      ]
    }
  };

  function detectEngine(text) {
    const t = (text || '').toLowerCase();
    if (/\b(unity|c#|monobehaviour|scriptableobject)\b/.test(t)) return 'unity';
    if (/\b(godot|gdscript|characterbody)\b/.test(t)) return 'godot';
    if (/\b(unreal|ue5|blueprint)\b/.test(t)) return 'unreal';
    if (/\b(roblox|luau|remoteevent)\b/.test(t)) return 'roblox';
    if (/\b(2d|canvas|phaser|plataforma|pixel|top-down)\b/.test(t)) return 'web_2d';
    return 'web_3d_vr';
  }

  function compileOffline({ userRequest, targetAI = 'universal', engineId = 'auto', activeSlice = 'slice_1_toy', mode = 'architect_and_build', memoryNotes = '' }) {
    const key = engineId !== 'auto' && ENGINE_RULES[engineId] ? engineId : detectEngine(userRequest);
    const eng = ENGINE_RULES[key] || ENGINE_RULES.web_3d_vr;

    const sliceLabel = {
      slice_1_toy: 'SLICE 1 — O "Brinquedo" Físico Perfeito (Movimento, Câmera, Arma/Ação Principal + Sala de Treino com Juice)',
      slice_2_combat_ai: 'SLICE 2 — Oposição Inteligente (FSM de Inimigos com Telegrafia, Defesa/Parry/Dash e Risco-Recompensa)',
      slice_3_progression_polish: 'SLICE 3 — Loop Completo (Ondas/Progressão, Upgrades com Sinergia, HUD, Áudio & Polimento Final)'
    }[activeSlice] || 'SLICE 1';

    return `[PROTOCOLO GAMEFORGE CORTEX v1.0 — DIRETIVA PARA ${targetAI.toUpperCase()}]
Atue como **Diretor Sênior de Game Design + Arquiteto Principal de Engine**. Não gere protótipos rasos, sem física ou código espaguete.

## 1. PEDIDO DO CRIADOR
${userRequest}

## 2. ARQUITETURA & ENGINE (${eng.name})
- **Padrão Obrigatório:** ${eng.pattern}
- **Regras Inegociáveis:**
${eng.rules.map((r, i) => `  ${i + 1}. ${r}`).join('\n')}
${memoryNotes ? `\n## MEMÓRIA DO PROJETO (NÃO QUEBRE ESTES SISTEMAS!):\n${memoryNotes}\n` : ''}
## 3. PENSE ANTES DE CODIFICAR (OBRIGATÓRIO NO TOPO DA RESPOSTA)
Antes do código, escreva de forma enxuta:
1. **Core Loop de 30s & Pilares de Sensação** (por que jogar já é visceral nos primeiros 10 segundos?).
2. **Tabela de Parâmetros Físicos Reais** (velocidades, aceleração, gravidade, janelas de reação/telegrafia, hitstop em ms).
3. **Mapa Modular de Sistemas** (quem é dono de cada estado, zero acoplamento espaguete).
4. **Checklist de Game Feel ("Juice") Incluído Agora:** Hitstop/impacto, partículas direcionais, screen-shake suave, variação de pitch sonoro/WebAudio procedural e feedback claro de dano.

## 4. MODO DE EXECUÇÃO (${mode.toUpperCase()}) — ${sliceLabel}
- PROIBIDO usar \`// TODO\`, \`// resto do código\` ou omitir lógica. Entregue código 100% funcional e testável!
- Finalize com **"🧭 PRÓXIMO PASSO DO ESTÚDIO (MEMÓRIA CORTEX)"** resumindo os módulos prontos e a próxima decisão de Game Design.`;
  }

  function auditOffline(code = '') {
    const issues = [];
    if (/\/\/\s*(TODO|FIXME|rest of code|implementar depois)/i.test(code)) {
      issues.push({ severity: 'critical', name: 'Placeholders preguiçosos (// TODO) detectados', fixAdvice: 'Substitua comentários de omissão pela implementação completa.' });
    }
    if (!/(deltaTime|dt\b|getDelta|Time\.deltaTime|_physics_process)/i.test(code) && code.length > 250) {
      issues.push({ severity: 'high', name: 'Falta de DeltaTime explícito', fixAdvice: 'Multiplique velocidades e física por deltaTime com limite máximo (clamp 0.05s).' });
    }
    if (!/(AudioContext|AudioSource|AudioStreamPlayer|Sound|shake|hitstop|particle|Particle|haptic)/i.test(code) && code.length > 350) {
      issues.push({ severity: 'medium', name: 'Baixo Game Feel / Jogo Mudo', fixAdvice: 'Adicione efeitos de impacto (hitstop, partículas direcionais e som procedural/espacial).' });
    }
    const score = Math.max(20, 95 - issues.length * 22);
    return {
      score,
      grade: score >= 85 ? 'A' : score >= 70 ? 'B' : 'C',
      issues,
      repairPrompt: issues.length === 0
        ? '✅ Código aprovado pelo GameForge Cortex!'
        : `Corrija imediatamente estas falhas de engenharia no código sem quebrar o restante:\n` +
          issues.map((i, idx) => `${idx + 1}. [${i.severity.toUpperCase()}] ${i.name} -> ${i.fixAdvice}`).join('\n')
    };
  }

  return { compileOffline, auditOffline };
})();
