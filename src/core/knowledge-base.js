/**
 * GameForge Cortex — Base de Conhecimento de Engenharia & Game Design
 * Regras especializadas por Engine, Gênero, Game Feel ("Juice") e Anti-Padrões de IA.
 */

const ENGINES = {
  web_3d_vr: {
    id: 'web_3d_vr',
    name: 'Web 3D / VR (Three.js, WebXR, Babylon.js)',
    languages: ['TypeScript', 'JavaScript (ES Modules)'],
    architecturePattern: 'ECS Leve (Entity-Component-System) ou GameLoop Desacoplado (Core, World, Physics, Input, VFX, Audio, UI)',
    nonNegotiableRules: [
      'NUNCA crie geometrias, materiais ou `new THREE.Vector3()` dentro do loop `requestAnimationFrame` / `setAnimationLoop` — use Object Pooling e vetores temporários pré-alocados para evitar engasgos de Garbage Collection.',
      'Use `renderer.setAnimationLoop(tick)` (obrigatório para WebXR/VR funcionar a 72Hz/90Hz/120Hz) em vez de `requestAnimationFrame` puro quando houver suporte XR.',
      'Toda movimentação e física DEVE ser multiplicada por `Math.min(deltaTime, 0.05)` (clamped delta) para que um travamento de aba não teletransporte o jogador através das paredes.',
      'Em VR/WebXR: NUNCA mova ou rotacione a câmera diretamente sem o consentimento do jogador (causa cinetose/enjoo imediato). Use um `CameraRig` / `PlayerRig`, ofereça Snap Turn + Vignette de conforto e mãos físicas com colisão/haptics (`gamepad.hapticActuators`).',
      'Separe claramente Estado Lógico (HP, munição, estado de IA, colisores) da Representação Visual (`THREE.Mesh`/`Group`).',
      'Iluminação e legibilidade: configure `ACESFilmicToneMapping`, sombras otimizadas com frustum curto ao redor do jogador e feedback emissivo claro nos alvos.'
    ],
    recommendedFolderTree: [
      'src/core/GameEngine.js       // Loop principal, clock, ciclo de vida e eventos',
      'src/core/InputManager.js     // Teclado, Mouse, Gamepad e Controles WebXR unificados',
      'src/core/EventBus.js         // Comunicação desacoplada entre sistemas (sem acoplamento espaguete)',
      'src/world/SceneBuilder.js    // Iluminação, arena, colisão estática e atmosfera',
      'src/entities/Player.js       // Locomoção, câmera/rig, estados e inventário',
      'src/entities/EnemyManager.js // Pool de inimigos, máquina de estados (FSM) e ondas',
      'src/combat/WeaponSystem.js   // Hitscan/projéteis, recuo, hitstop, partículas e dano',
      'src/fx/JuiceManager.js       // Screen shake, slow-mo (timeScale), sangue/faíscas, áudio procedural/3D',
      'src/ui/HUDController.js      // Vida, munição, indicadores de dano e menus (DOM ou 3D Diegético em VR)'
    ],
    antiPatterns: [
      'Colocar 1.500 linhas misturando HTML, CSS, Three.js, IA de inimigos e UI em uma única função gigante sem classes/módulos.',
      'Usar `setInterval` ou `setTimeout` para lógica de gameplay/cooldowns (quebra quando o jogo pausa ou muda `timeScale`). Use timers acumulados no `update(dt)`.',
      'Detecção de colisão ingênua apenas com distância central sem considerar raio da cápsula, altura ou raycast do frame anterior ao atual (tunneling de tiros rápidos).'
    ]
  },

  web_2d: {
    id: 'web_2d',
    name: 'Web 2D (HTML5 Canvas, Phaser 3, PixiJS, Kaboom)',
    languages: ['TypeScript', 'JavaScript'],
    architecturePattern: 'State Machine + Sistemas Modulares (Input, Physics/AABB, Renderer, ParticlePool, AudioSynth)',
    nonNegotiableRules: [
      'Implemente Fixed Timestep ou Clamped DeltaTime (`dt = Math.min((now - last) / 1000, 0.033)`) para física determinística em monitores de 60Hz, 144Hz e 240Hz.',
      'Controles responsivos exigem obrigatoriamente: Input Buffering (100-150ms antes de tocar o chão/atacar) e Coyote Time (80-120ms ao sair de plataformas).',
      'Separe `update(dt)` (pura matemática e regras) de `render(ctx, alpha)` (apenas desenho no Canvas, sem mutar estado de jogo!).',
      'Use Object Pool para projéteis, partículas, números de dano flutuantes e inimigos.',
      'Se não houver assets externos, gere sprites procedurais ricos (gradientes, silhuetas compostas, squash & stretch matemático e Web Audio API sintetizado) — NUNCA entregue quadrados cinzas mudos.'
    ],
    recommendedFolderTree: [
      'src/core/Loop.js             // Fixed/Clamped timestep + controle de timeScale (hitstop)',
      'src/core/Input.js            // Buffer de ações, teclas customizáveis e suporte a controle',
      'src/physics/Collision.js     // AABB com resolução separada nos eixos X e Y + Raycast',
      'src/entities/Player.js       // Máquina de estados (Idle, Run, Jump, Dash, Attack, Hurt)',
      'src/entities/EnemyFactory.js // Arquetipos distintos de inimigos com telegrafia clara',
      'src/fx/Camera2D.js           // Look-ahead, trauma screen-shake, zoom dinâmico',
      'src/fx/ParticleSystem.js     // Pool de partículas com gravidade, fricção e fade',
      'src/audio/SoundFX.js         // Sintetizador WebAudio (tiro, impacto, pulo, coleta) zero-dependência'
    ],
    antiPatterns: [
      'Mover X e Y juntos e inverter velocidade ao colidir (faz o jogador grudar nas quinas das paredes). Resolva X primeiro, depois Y!',
      'Pulo com gravidade única constante (parece flutuante na Lua). Aumente a gravidade na queda (`fallMultiplier = 1.8x`) e corte a velocidade Y se soltar o botão de pulo cedo.'
    ]
  },

  unity: {
    id: 'unity',
    name: 'Unity (C# — 2D, 3D, VR XR Interaction Toolkit)',
    languages: ['C#'],
    architecturePattern: 'ScriptableObject Architecture + Component Composition + Event Channels (Zero Singleton Spaghetti)',
    nonNegotiableRules: [
      'NUNCA use `GameObject.Find()`, `FindObjectOfType()` ou `GetComponent<>()` repetidamente dentro do `Update()`. Faça cache das referências no `Awake()`.',
      'Use `Update()` para leitura de Input (usando o New Input System) e timers visuais; use `FixedUpdate()` EXCLUSIVAMENTE para forças e `Rigidbody`.',
      'Dados de balanceamento (dano de armas, vida de inimigos, curvas de recuo, ondas) DEVEM ficar em `ScriptableObject` para ajuste sem recompilar código.',
      'Desacople UI, Áudio e Conquistas do script do Jogador usando `C# Events` (`event Action<float> OnHealthChanged`) ou ScriptableObject Event Channels.',
      'Evite `Instantiate()` e `Destroy()` em rajadas (tiros, sangue, inimigos) — implemente `UnityEngine.Pool.ObjectPool<T>`.'
    ],
    recommendedFolderTree: [
      'Assets/_Project/Scripts/Core/          // GameStateManager, ServiceLocator leve, ObjectPools',
      'Assets/_Project/Scripts/Data/          // ScriptableObjects (WeaponData, EnemyStats, WaveConfig)',
      'Assets/_Project/Scripts/Player/        // PlayerLocomotion, PlayerCombat, PlayerHealth (separados!)',
      'Assets/_Project/Scripts/AI/            // StateMachine, EnemyBrain, Sensors (Visão/Audição)',
      'Assets/_Project/Scripts/Combat/        // IDamageable interface, Hitbox, KnockbackHandler',
      'Assets/_Project/Scripts/Juice/         // HitStopController, CinemachineImpulseHelper, VFXPool',
      'Assets/_Project/Scripts/UI/            // HUDView (escuta eventos, zero lógica de jogo dentro da UI)'
    ],
    antiPatterns: [
      'Criar uma classe `PlayerController.cs` de 2.000 linhas que controla movimento, inventário, save, áudio, UI, missões e animação tudo junto.',
      'Usar strings literais em `CompareTag("Enemy")` ou `Animator.SetBool("isRunning", true)` sem `CompareTag` seguro ou `Animator.StringToHash`.'
    ]
  },

  godot: {
    id: 'godot',
    name: 'Godot 4.x (GDScript / C# — 2D, 3D, OpenXR)',
    languages: ['GDScript 2.0 (Tipagem Estática Obrigatória)', 'C#'],
    architecturePattern: 'Node Composition + Signals ("Call Down, Signal Up") + Custom Resources',
    nonNegotiableRules: [
      'Use tipagem estática estrita em TODO o GDScript (`var speed: float = 240.0`, `func apply_damage(amount: int) -> void:`) para performance e zero bugs silenciosos.',
      'Siga rigorosamente a regra de ouro do Godot: "Call Down, Signal Up" — um nó pai chama métodos dos filhos, mas um filho NUNCA usa `get_parent().get_parent()`, ele emite um `signal`.',
      'Use componentes reutilizáveis por composição de cenas: `HealthComponent`, `HitboxComponent`, `HurtboxComponent`, `VelocityComponent`, `StateMachine`.',
      'Dados configuráveis (armas, drops, atributos) devem herdar de `class_name WeaponResource extends Resource`.',
      'Movimentação física de `CharacterBody2D/3D` vai em `_physics_process(delta: float)` finalizando com `move_and_slide()`.'
    ],
    recommendedFolderTree: [
      'res://autoload/events.gd               // Signal Bus global apenas para eventos cross-scene',
      'res://components/health_component.gd   // Vida reutilizável para Player, Inimigos e Objetos destrutíveis',
      'res://components/hitbox_hurtbox/       // Detecção de dano limpa por CollisionLayers/Masks',
      'res://entities/player/                 // player.tscn + StateMachine modular por nós',
      'res://entities/enemies/                // Inimigos compostos pelos mesmos componentes base',
      'res://resources/weapons/               // Arquivos .tres com stats de cada arma',
      'res://vfx/juice_manager.gd             // Hitstop (Engine.time_scale), Camera trauma shake, GPUParticles'
    ],
    antiPatterns: [
      'Caminhos frágeis como `get_node("../../../UI/HealthBar")` que quebram assim que você move um nó na cena.',
      'Misturar sintaxe antiga do Godot 3 (`KinematicBody2D`, `yield`, `connect("sig", self, "fn")`) com Godot 4 (`CharacterBody2D`, `await`, `sig.connect(fn)`).'
    ]
  },

  unreal: {
    id: 'unreal',
    name: 'Unreal Engine 5 (C++ / Blueprints)',
    languages: ['C++20 com exposição limpa para Blueprints (`UPROPERTY`, `UFUNCTION`)'],
    architecturePattern: 'Gameplay Framework + ActorComponents + DataAssets + Enhanced Input',
    nonNegotiableRules: [
      'Desative `PrimaryActorTick.bCanEverTick = false` por padrão em todos os Atores que não precisam rodar todo frame; prefira Timers e Delegates orientados a eventos.',
      'Use `UActorComponent` (ex.: `UHealthComponent`, `UStaminaComponent`) e `UInterface` (`IDamageableInterface`) em vez de cadeias profundas de herança.',
      'Use o `Enhanced Input System` (`UInputAction`, `UInputMappingContext`) — nunca o sistema de Input legado depreciado.',
      'Exponha parâmetros de Game Feel e balanceamento via `UDataAsset` (`UPROPERTY(EditDefaultsOnly, BlueprintReadOnly)`) para iteração instantânea no editor.',
      'Verifique sempre ponteiros `IsValid()` e use `TObjectPtr<T>` em headers UE5.'
    ],
    recommendedFolderTree: [
      'Source/Game/Core/            // GameMode, GameState, Subsystems (UGameInstanceSubsystem)',
      'Source/Game/Character/       // BaseCharacter, PlayerCharacter, Camera/SpringArm tuning',
      'Source/Game/Components/      // HealthComponent, CombatComponent, FootstepComponent',
      'Source/Game/AI/              // AIController, BehaviorTree Tasks/Services, EQS',
      'Source/Game/Data/            // PrimaryDataAssets para Armas, Habilidades e Inimigos',
      'Source/Game/UI/              // CommonUI / UMG ViewModels orientados a Delegates'
    ],
    antiPatterns: [
      'Usar `GetAllActorsOfClass` dentro do `Tick`.',
      'Hardcodar assets com `ConstructorHelpers` em vez de referências configuráveis em Blueprint subclasses ou DataAssets.'
    ]
  },

  roblox: {
    id: 'roblox',
    name: 'Roblox Studio (Luau Strict)',
    languages: ['Luau (`--!strict`)'],
    architecturePattern: 'Server-Authoritative Architecture + ModuleScripts + Knit/Service-Controller Pattern',
    nonNegotiableRules: [
      'Use `--!strict` no topo de TODOS os scripts Luau.',
      'REGRA DE OURO DE SEGURANÇA: Nunca confie no Cliente! O Cliente pede ação via `RemoteEvent` e faz predição visual/efeitos imediatos (responsividade), mas o Servidor valida distância, cooldown, munição e aplica dano real.',
      'Organize lógica compartilhada em `ReplicatedStorage/Shared` (ModuleScripts), código exclusivo do servidor em `ServerScriptService` e código de input/câmera/VFX em `StarterPlayerScripts`.',
      'Limpe conexões (`RBXScriptConnection:Disconnect()`) usando um padrão `Maid` ou `Trove` para evitar vazamento de memória quando jogadores morrem ou saem.'
    ],
    recommendedFolderTree: [
      'src/ServerScriptService/Services/CombatService.luau    // Validação server-side, hitbox e dano',
      'src/ServerScriptService/Services/EnemyService.luau     // IA centralizada otimizada no servidor',
      'src/ReplicatedStorage/Shared/Configs/WeaponSpecs.luau  // Tabelas tipadas de atributos',
      'src/ReplicatedStorage/Shared/Utils/Trove.luau          // Limpeza determinística de conexões/instâncias',
      'src/StarterPlayerScripts/Controllers/InputController.luau',
      'src/StarterPlayerScripts/Controllers/VFXController.luau // Efeitos locais a 60fps sem sobrecarregar rede'
    ],
    antiPatterns: [
      'Deixar um `LocalScript` enviar `DealDamageRemote:FireServer(target, 999999)` e o servidor aceitar o valor de dano vindo do cliente.',
      'Colocar centenas de `Script` individuais clonados dentro de cada modelo de inimigo/arma em vez de um serviço centralizado com `CollectionService` tags.'
    ]
  }
};

const GENRE_PLAYBOOKS = {
  action_combat_vr: {
    id: 'action_combat_vr',
    name: 'Combate Visceral / VR / Slasher / Shooter (Estilo Blade & Sorcery, GORN, Blood Trail, SUPERHOT)',
    corePillars: [
      'Peso Físico Real: Armas e golpes precisam ter velocidade mínima de impacto, inércia e reação localizada no corpo do inimigo (cabeça, tronco, membros).',
      'Feedback Visceral Imediato: Cada acerto precisa de confirmação visual (faísca/sangue direcional, decalque, recuo do membro atingido), sonora (variação de pitch +/-15% para nunca soar robótico) e tátil (vibração/hitstop).',
      'Telegrafia Clara de Inimigos: Antes de atacar, o inimigo deve puxar o golpe (wind-up claro de 350-600ms + sinal sonoro/visual) dando chance justa de esquiva, bloqueio ou parry.',
      'Conforto + Adrenalina: Em VR ou 1ª pessoa, mantenha framerate cravado, ofereça indicadores espaciais 3D (munição/vida na própria arma/pulso ou HUD minimalista) e arenas com cobertura e perigos ambientais.'
    ],
    mandatoryJuice: [
      'Hitstop / Freeze-frame microscópico (30ms a 65ms em golpes pesados/críticos) ou micro slow-motion em abates decisivos.',
      'Partículas direcionais alinhadas com a normal/vetor do golpe (não uma nuvem redonda genérica).',
      'Knockback proporcional + reação física (stagger/ragdoll parcial) que interrompe ataques inimigos se o golpe for forte.',
      'Variação dinâmica de áudio (pitch randômico entre 0.88 e 1.12 + camadas de som: corte + impacto + reação).',
      'Escalada de tensão por ondas com pelo menos 3 arquétipos de inimigos que forçam decisões diferentes (ex.: Rusher agressivo, Bruiser com escudo/armadura, Ranged que força movimento).'
    ]
  },

  fps_tps_shooter: {
    id: 'fps_tps_shooter',
    name: 'FPS / TPS / Arena Shooter (Estilo DOOM, ULTRAKILL, Apex, Resident Evil)',
    corePillars: [
      'Gunfeel Inesquecível: Recuo procedural na arma + recuperação suave, muzzle flash de 1-2 frames, ejeção de cápsula, marca de impacto e hitmarker distinto para corpo vs. headshot.',
      'Movimento Expressivo: Aceleração rápida, atrito calibrado, slide/dash ou strafe responsivo que recompensa o jogador por nunca ficar parado ("Push-Forward Combat").',
      'Economia de Risco-Recompensa: Recursos (vida/escudo/munição especial) obtidos através de agressividade inteligente ou precisão, evitando gameplay passivo atrás de uma porta.'
    ],
    mandatoryJuice: [
      'FOV Kick sutil ao correr/dar dash (+6° a +10° com interpolação suave).',
      'Trauma Screen Shake rotacional (baseado em Perlin Noise ou seno amortecido, nunca tremida aleatória brusca).',
      'Indicador direcional de dano recebido + áudio espacial claro de passos/projéteis.',
      'Hitmarker com som crocante + confirmação distinta de abate (kill confirm chime).'
    ]
  },

  platformer_metroidvania: {
    id: 'platformer_metroidvania',
    name: 'Plataforma 2D/3D / Metroidvania / Action-Platformer (Estilo Celeste, Hollow Knight, Dead Cells)',
    corePillars: [
      'Controle Cirúrgico no Ar e no Chão: Curva de pulo assimétrica (subida rápida, ápice com gravidade reduzida em 30% para controle fino, queda firme).',
      'Generosidade Invisível ao Jogador: Coyote Time (100ms), Jump Buffer (120ms) e Corner Correction (empurrar 4-6px se a cabeça raspar na quina da plataforma ao subir).',
      'Combate/Obstáculos com Ritmo: Janelas claras de ataque, invencibilidade curta pós-dano (i-frames com piscar visual) e checkpoints rápidos sem telas lentas de Game Over.'
    ],
    mandatoryJuice: [
      'Squash & Stretch procedural no sprite/malha ao pular (estica Y, comprime X) e ao aterrissar (achata Y, alarga X + poeira nos pés).',
      'Câmera com Look-Ahead suave na direção do movimento e Deadzone vertical para não marear em pulos pequenos.',
      'Hitstop de 40ms + recuo curto na arma/personagem ao acertar inimigos (estilo pogo/corte de Hollow Knight).'
    ]
  },

  roguelike_survivor: {
    id: 'roguelike_survivor',
    name: 'Roguelike / Bullet Heaven / Action RPG (Estilo Hades, Vampire Survivors, Brotato)',
    corePillars: [
      'Sinergias Explosivas (Não +5% Chato!): Upgrades devem mudar comportamento mecânico (ex.: "Tiros ricocheteiam em inimigos queimando e soltam estilhaços"), não apenas "+5% de dano".',
      'Clareza Visual no Caos: Hierarquia rigorosa de cores/brilho — Perigos mortais inimigos em cores quentes/saturadas com contorno claro; efeitos do jogador levemente translúcidos para nunca esconder projéteis inimigos.',
      'Curva de Poder Viciante: Ciclo curto de combate -> escolha significativa entre 3 builds distintas -> pico de poder -> mini-boss que testa a build.'
    ],
    mandatoryJuice: [
      'Números de dano flutuantes com escala maior e cor especial para Críticos + agrupamento para não poluir a tela.',
      ' Gemas/XP com efeito magnético elástico (recua 15px para trás antes de voar acelerando até o jogador!).',
      'Baús/Level-Up com pausa dramática, fanfarra sonora e cartões de escolha com raridades claras.'
    ]
  },

  strategy_sim_puzzle: {
    id: 'strategy_sim_puzzle',
    name: 'Estratégia / Simulação / Tower Defense / Puzzle Tático (Estilo Into the Breach, Balatro, Kingdom Rush)',
    corePillars: [
      'Informação Perfeita, Decisão Difícil: O jogador nunca deve perder porque não entendeu a interface; mostre preview exato do resultado/trajetória antes de confirmar a jogada.',
      'Efeito Dominó Gratificante: Permita combos em cadeia onde uma boa decisão resolve 3 problemas de uma vez com feedback escalonado.',
      'UI Tátil ("Juicy UI"): Cartas, peças e torres devem inclinar com o mouse, fazer pop ao encaixar no grid, emitir cliques mecânicos satisfatórios e sacudir quando uma ação é inválida.'
    ],
    mandatoryJuice: [
      'Animação sequencial de combos com pitch sonoro subindo a cada elo da cadeia (Dó -> Ré -> Mi -> Fá -> Sol!).',
      'Preview fantasma (ghost preview) de alcance, linha de tiro e dano previsto ao passar o mouse.',
      'Botão de Undo/Reset instantâneo ou velocidade 1x/2x sem travar a simulação.'
    ]
  }
};

const UNIVERSAL_DECISION_PROTOCOL = [
  {
    step: 1,
    code: 'PILLARS_AND_LOOP',
    title: 'Definir os 3 Pilares de Sensação & Core Loop de 30 Segundos',
    question: 'O que o jogador faz a cada 5 segundos, a cada 30 segundos e a cada 3 minutos? Por que essa ação básica é gostosa mesmo em uma sala vazia ("Toy First")?'
  },
  {
    step: 2,
    code: 'CONTROLS_AND_FEEL',
    title: 'Especificar Física, Câmera e Controles com Números Reais',
    question: 'Quais são as velocidades exatas, aceleração, gravidade, FOV, Coyote Time, recuo, cooldowns e resposta tátil? Proibido chutar valores mágicos sem relação entre si.'
  },
  {
    step: 3,
    code: 'MODULAR_ARCHITECTURE',
    title: 'Desenhar o Contrato de Módulos e Estado (Anti-Espaguete)',
    question: 'Quais são os sistemas independentes, quem é dono de qual estado e quais eventos comunicam um módulo com o outro sem criar dependências circulares?'
  },
  {
    step: 4,
    code: 'ENEMY_AND_CHALLENGE_DESIGN',
    title: 'Projetar Oposição Inteligente (Telegrafia -> Janela -> Reação)',
    question: 'Como os inimigos/obstáculos forçam o jogador a se mover, priorizar alvos e usar todas as mecânicas em vez de apertar só um botão parado?'
  },
  {
    step: 5,
    code: 'JUICE_AND_POLISH_BUDGET',
    title: 'Injetar Game Feel ("Juice") Nativo desde o Slice 1',
    question: 'Onde estão o hitstop, partículas direcionais, variação de áudio, trauma shake, animações procedurais e feedback de UI? Juice NÃO fica "para depois"!'
  },
  {
    step: 6,
    code: 'VERTICAL_SLICE_ROADMAP',
    title: 'Dividir em Marcos Jogáveis e Testáveis (Vertical Slices)',
    question: 'Qual é o Slice 1 (Brinquedo Físico + Sala de Teste), Slice 2 (Combate/Desafio + Inimigos), Slice 3 (Loop Completo, Ondas/Progressão, HUD & Polimento)? Nunca despeje código incompleto com `// TODO`!'
  }
];

const AI_FAILURE_DETECTORS = [
  {
    id: 'todo_placeholders',
    name: 'Placeholders Preguiçosos (`// TODO`, `// implement later`, `...rest of code`)',
    severity: 'critical',
    regex: /(\/\/\s*(?:TODO|FIXME|implementar depois|adicione aqui|rest of code|resto do c[óo]digo|\.\.\.\s*c[óo]digo))/gi,
    fixAdvice: 'Proibido omitir lógica com comentários preguiçosos. Entregue o módulo 100% funcional ou divida a entrega em Vertical Slices completos.'
  },
  {
    id: 'unscaled_frame_movement',
    name: 'Movimento Dependente de Taxa de Quadros (Sem DeltaTime)',
    severity: 'high',
    regex: /(?:\.position\.[xyz]\s*[+-]=\s*\d+(\.\d+)?\s*;)/g,
    fixAdvice: 'Multiplicar toda velocidade/aceleração por `deltaTime` (com clamp máximo de 0.05s) para funcionar igual em 60Hz, 90Hz (VR) e 144Hz.'
  },
  {
    id: 'three_alloc_in_loop',
    name: 'Alocação Pesada de Objetos 3D/Vetores em Funções de Loop',
    severity: 'medium',
    regex: /function\s+(?:animate|update|tick|render)\b[\s\S]{0,1200}?new\s+THREE\.(?:BoxGeometry|SphereGeometry|MeshStandardMaterial|Vector3|Quaternion|Matrix4)\s*\(/g,
    fixAdvice: 'Pré-aloque geometrias, materiais e vetores auxiliares (`const _tmpVec = new THREE.Vector3()`) fora do loop de animação para evitar travamentos de Garbage Collector.'
  },
  {
    id: 'unity_find_in_update',
    name: 'Busca Lenta (`GameObject.Find` / `GetComponent`) dentro do `Update()` na Unity',
    severity: 'high',
    regex: /void\s+Update\s*\(\s*\)\s*\{[\s\S]{0,900}?(?:GameObject\.Find|FindObjectOfType|GetComponent\s*<)/g,
    fixAdvice: 'Faça cache das referências no `Awake()` ou `Start()` e use eventos/interfaces em vez de varrer a cena todo frame.'
  },
  {
    id: 'setinterval_gamelogic',
    name: 'Uso de `setInterval` para Loop ou Cooldown de Jogo',
    severity: 'medium',
    regex: /\bsetInterval\s*\(/g,
    fixAdvice: 'Substitua `setInterval` por acumuladores de tempo dentro do `update(dt)` principal — assim o jogo respeita Pause, Slow-Motion (Hitstop) e troca de aba.'
  },
  {
    id: 'missing_audio_or_feedback',
    name: 'Ausência Total de Sistema de Feedback Sonoro / Visual (Jogo Mudo e Seco)',
    severity: 'medium',
    customCheck: (code) => {
      if (code.length < 400) return false;
      const hasFeedback = /(AudioContext|AudioSource|AudioStreamPlayer|playSound|Sound|shake|hitstop|particle|Particle|haptic|vibrate)/i.test(code);
      return !hasFeedback;
    },
    fixAdvice: 'O código parece não ter nenhum gancho de Áudio, Partículas ou Screen-Shake/Hitstop. Adicione feedback multissensorial (mesmo que via sintetizador WebAudio procedural).'
  }
];

function detectBestEngine(ideaText = '') {
  const text = ideaText.toLowerCase();
  if (/\b(unity|c#|monobehaviour|scriptableobject|cinemachine)\b/.test(text)) return 'unity';
  if (/\b(godot|gdscript|characterbody|node2d|node3d|\.tscn)\b/.test(text)) return 'godot';
  if (/\b(unreal|ue5|blueprint|uactorcomponent|c\+\+)\b/.test(text)) return 'unreal';
  if (/\b(roblox|luau|remoteevent|replicatedstorage)\b/.test(text)) return 'roblox';
  if (/\b(vr|webxr|3d|three\.?js|babylon|fps|primeira pessoa|1a pessoa|espada|blood|arena 3d)\b/.test(text)) return 'web_3d_vr';
  if (/\b(2d|canvas|phaser|pixi|plataforma|pixel|top-down|metroidvania|cartas)\b/.test(text)) return 'web_2d';
  return 'web_3d_vr';
}

function detectBestGenre(ideaText = '') {
  const text = ideaText.toLowerCase();
  if (/\b(vr|espada|katana|blood|sangue|melee|luta|slasher|gladiador|boxe|combate corpo)\b/.test(text)) return 'action_combat_vr';
  if (/\b(fps|tps|tiro|shooter|arma|zumbi|sniper|doom)\b/.test(text)) return 'fps_tps_shooter';
  if (/\b(plataforma|pulo|metroidvania|celeste|hollow|side-scroller|2d action)\b/.test(text)) return 'platformer_metroidvania';
  if (/\b(roguelike|roguelite|survivor|horda|ondas infinitas|builds|upgrades|rpg)\b/.test(text)) return 'roguelike_survivor';
  if (/\b(estrat[ée]gia|tower defense|cartas|deck|puzzle|t[áa]tico|turno|simula[çc][ãa]o)\b/.test(text)) return 'strategy_sim_puzzle';
  return 'action_combat_vr';
}

module.exports = {
  ENGINES,
  GENRE_PLAYBOOKS,
  UNIVERSAL_DECISION_PROTOCOL,
  AI_FAILURE_DETECTORS,
  detectBestEngine,
  detectBestGenre
};
