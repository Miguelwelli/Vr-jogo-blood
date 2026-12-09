# Regras Sênior por Engine (GameForge Cortex)

Cada engine tem seus modos de falha típicos quando a IA gera código. Aplique as regras abaixo **antes** de escrever qualquer arquivo.

---

## 🥽 Web 3D / VR — Three.js, WebXR, Babylon.js

**Arquitetura:** GameLoop desacoplado (`Core`, `World`, `Physics`, `Input`, `VFX`, `Audio`, `UI`) ou ECS leve.

**Regras inegociáveis**
1. Nunca instancie geometrias, materiais, `new THREE.Vector3()`/`Quaternion`/`Matrix4` dentro de `requestAnimationFrame` / `setAnimationLoop`. Pré-aloque vetores temporários (`const _tmp = new THREE.Vector3()`) e use Object Pooling.
2. Use `renderer.setAnimationLoop(tick)` quando houver XR (obrigatório para 72/90/120 Hz).
3. Todo movimento/física multiplicado por delta clamped: `const dt = Math.min(clock.getDelta(), 0.05)`.
4. VR: nunca mova/rotacione a câmera do jogador à força (cinetose). Use `PlayerRig`, ofereça Snap Turn (30°/45°), smooth locomotion com vignette opcional, mãos físicas com colisão e `gamepad.hapticActuators`.
5. Separe Estado Lógico (HP, munição, FSM de IA, colisores) da Representação (`THREE.Mesh`/`Group`).
6. Legibilidade: `ACESFilmicToneMapping`, sombra com frustum curto ao redor do jogador, alvos com feedback emissivo.

**Árvore recomendada**
```
src/core/GameEngine.js        // loop, clock, timeScale, ciclo de vida
src/core/InputManager.js      // teclado, mouse, gamepad e WebXR unificados
src/core/EventBus.js          // comunicação desacoplada
src/world/SceneBuilder.js     // luz, arena, colisão estática
src/entities/Player.js        // locomoção, rig, estados
src/entities/EnemyManager.js  // pool + FSM + ondas
src/combat/WeaponSystem.js    // hitscan/projétil, recuo, hitstop, dano
src/fx/JuiceManager.js        // trauma shake, slow-mo, partículas, áudio 3D
src/ui/HUDController.js       // HUD DOM ou diegética em VR
```

**Anti-padrões:** 1.500 linhas misturando HTML+CSS+Three+IA+UI; `setInterval` para cooldowns; colisão só por distância central.

---

## 🕹️ Web 2D — HTML5 Canvas, Phaser 3, PixiJS, Kaboom

**Arquitetura:** State Machine + sistemas modulares (`Input`, `Physics/AABB`, `Renderer`, `ParticlePool`, `AudioSynth`).

**Regras inegociáveis**
1. Fixed timestep ou delta clamped (`dt = Math.min((now - last) / 1000, 0.033)`) — física determinística em 60/144/240 Hz.
2. Responsividade obrigatória: Jump Buffer (100–150 ms) + Coyote Time (80–120 ms).
3. `update(dt)` puro (sem desenhar e sem mutar estado de render) ≠ `render(ctx, alpha)`.
4. Object Pool para projéteis, partículas, números de dano e inimigos.
5. Sem assets externos? Gere sprites procedurais ricos (gradientes, silhueta composta, squash & stretch) e áudio com Web Audio API — nunca bonecos cinza mudos.

**Árvore recomendada**
```
src/core/Loop.js            // timestep + timeScale (hitstop)
src/core/Input.js           // buffer de ações, remapeamento
src/physics/Collision.js    // AABB resolvido em X depois Y + raycast
src/entities/Player.js      // FSM: Idle, Run, Jump, Dash, Attack, Hurt
src/entities/EnemyFactory.js// arquétipos com telegrafia
src/fx/Camera2D.js          // look-ahead, trauma shake, zoom dinâmico
src/fx/ParticleSystem.js    // pool com gravidade, fricção, fade
src/audio/SoundFX.js        // sintetizador WebAudio zero dependência
```

**Anti-padrões:** mover X e Y juntos e inverter velocidade (jogador gruda nas quinas); gravidade única (pulo "lunar") — use `fallMultiplier ≈ 1.8x` e corte da velocidade Y ao soltar o botão.

---

## 🎲 Unity — C# (2D, 3D, VR com XR Interaction Toolkit)

**Arquitetura:** ScriptableObject Architecture + composição de componentes + Event Channels (zero singleton espaguete).

**Regras inegociáveis**
1. Nunca `GameObject.Find`, `FindObjectOfType` ou `GetComponent<>()` repetido dentro de `Update`. Cache no `Awake()`.
2. `Update()` = input (New Input System) e timers visuais; `FixedUpdate()` = forças e `Rigidbody`.
3. Balanceamento em `ScriptableObject` (dano, vida, curvas de recuo, ondas) para iterar sem recompilar.
4. Desacople UI/áudio/conquistas com `event Action<float> OnHealthChanged` ou ScriptableObject Event Channels.
5. Sem `Instantiate`/`Destroy` em rajada: `UnityEngine.Pool.ObjectPool<T>`.

**Árvore recomendada**
```
Assets/_Project/Scripts/Core/     // GameStateManager, pools, service locator leve
Assets/_Project/Scripts/Data/     // ScriptableObjects (WeaponData, EnemyStats, WaveConfig)
Assets/_Project/Scripts/Player/   // PlayerLocomotion, PlayerCombat, PlayerHealth (separados)
Assets/_Project/Scripts/AI/       // StateMachine, EnemyBrain, Sensors
Assets/_Project/Scripts/Combat/   // IDamageable, Hitbox, KnockbackHandler
Assets/_Project/Scripts/Juice/    // HitStopController, CinemachineImpulse, VFXPool
Assets/_Project/Scripts/UI/       // HUDView escutando eventos, zero lógica de jogo
```

**Anti-padrões:** `PlayerController.cs` com 2.000 linhas; `CompareTag("Enemy")`/`Animator.SetBool("...")` com strings literais em vez de `Animator.StringToHash`.

---

## 🤖 Godot 4.x — GDScript 2.0 / C#

**Arquitetura:** composição de nós + `signal` ("Call Down, Signal Up") + `Resource` customizado.

**Regras inegociáveis**
1. Tipagem estática em todo GDScript: `var speed: float = 240.0`, `func apply_damage(amount: int) -> void:`.
2. Filho nunca sobe a árvore (`get_parent().get_parent()`); emita `signal` e deixe o pai conectar.
3. Componentes reutilizáveis: `HealthComponent`, `HitboxComponent`, `HurtboxComponent`, `VelocityComponent`, `StateMachine`.
4. Dados em `class_name WeaponResource extends Resource` (arquivos `.tres`).
5. `CharacterBody2D/3D` move em `_physics_process(delta)` terminando com `move_and_slide()`.

**Árvore recomendada**
```
res://autoload/events.gd            // signal bus só para eventos cross-scene
res://components/health_component.gd
res://components/hitbox_hurtbox/    // CollisionLayers/Masks limpos
res://entities/player/              // player.tscn + StateMachine em nós
res://entities/enemies/
res://resources/weapons/            // .tres de stats
res://vfx/juice_manager.gd          // Engine.time_scale, trauma shake, GPUParticles
```

**Anti-padrões:** `get_node("../../../UI/HealthBar")` (quebra ao mover nó); misturar sintaxe Godot 3 (`KinematicBody2D`, `yield`, `connect("sig", self, "fn")`) com Godot 4 (`CharacterBody2D`, `await`, `sig.connect(fn)`).

---

## 🔥 Unreal Engine 5 — C++ / Blueprints

**Arquitetura:** Gameplay Framework + `ActorComponents` + `PrimaryDataAssets` + Enhanced Input.

**Regras inegociáveis**
1. `PrimaryActorTick.bCanEverTick = false` por padrão; prefira Timers e Delegates orientados a eventos.
2. Componentes (`UHealthComponent`, `UStaminaComponent`) + interfaces (`IDamageableInterface`) em vez de herança profunda.
3. Enhanced Input (`UInputAction`, `UInputMappingContext`) — nunca o Input legado.
4. Balanceamento em `UDataAsset` com `UPROPERTY(EditDefaultsOnly, BlueprintReadOnly)`.
5. `TObjectPtr<T>` em headers UE5 e `IsValid()` antes de usar ponteiros.

**Árvore recomendada**
```
Source/Game/Core/        // GameMode, GameState, UGameInstanceSubsystem
Source/Game/Character/   // BaseCharacter, PlayerCharacter, câmera/SpringArm
Source/Game/Components/  // Health, Combat, Footstep
Source/Game/AI/          // AIController, Behavior Tree Tasks/Services, EQS
Source/Game/Data/        // PrimaryDataAssets (armas, habilidades, inimigos)
Source/Game/UI/          // CommonUI/UMG ViewModels orientados a Delegates
```

**Anti-padrões:** `GetAllActorsOfClass` dentro de `Tick`; `ConstructorHelpers` hardcodando assets em vez de referências configuráveis.

---

## 🧱 Roblox Studio — Luau `--!strict`

**Arquitetura:** server-authoritative + ModuleScripts + padrão Service/Controller (Knit-like).

**Regras inegociáveis**
1. `--!strict` no topo de todos os scripts.
2. **Nunca confie no cliente:** cliente pede via `RemoteEvent` e prediz VFX/input para responsividade; servidor valida distância, cooldown, munição e aplica dano real.
3. Compartilhado em `ReplicatedStorage/Shared`, servidor em `ServerScriptService`, input/câmera/VFX em `StarterPlayerScripts`.
4. Desconecte `RBXScriptConnection` com `Trove`/`Maid` para não vazar memória quando o jogador morre/sai.

**Árvore recomendada**
```
src/ServerScriptService/Services/CombatService.luau
src/ServerScriptService/Services/EnemyService.luau
src/ReplicatedStorage/Shared/Configs/WeaponSpecs.luau
src/ReplicatedStorage/Shared/Utils/Trove.luau
src/StarterPlayerScripts/Controllers/InputController.luau
src/StarterPlayerScripts/Controllers/VFXController.luau
```

**Anti-padrões:** `DealDamageRemote:FireServer(target, 999999)` aceito no servidor; centenas de `Script` clonados dentro de cada modelo em vez de um serviço central com `CollectionService` tags.
