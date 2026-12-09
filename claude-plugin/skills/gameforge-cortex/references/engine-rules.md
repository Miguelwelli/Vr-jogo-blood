# Regras por Engine — armadilhas reais

> Aplique a seção da engine do projeto. Se a engine não estiver aqui, use os invariantes genéricos (delta time, dono único de estado, pooling) e declare a lacuna em vez de inventar API.

---

## <a id="web3d"></a>🥽 Web 3D / VR — Three.js, WebXR, Babylon.js

**Invariantes**
1. Delta clamped: `const dt = Math.min(clock.getDelta(), 0.05)` em todo movimento, física e timer.
2. `renderer.setAnimationLoop(tick)` quando houver XR (72/90/120 Hz); `requestAnimationFrame` só fora de XR.
3. Zero alocação no loop: vetores/quaternions/matrizes temporários pré-alocados; geometria e material criados uma vez.
4. Estado lógico separado da representação (`THREE.Mesh` é visual, não dono de HP).
5. VR: câmera nunca movida/rotacionada à força — `PlayerRig` + Snap Turn (30°/45°) + vignette opcional.

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| Engasgo a cada ~2 s | GC por `new Vector3()`/geometria no tick | temporários estáticos + pool |
| Jogador atravessa parede após trocar de aba | delta gigante | clamp 0.05 s + swept raycast |
| VR "escorrega" e dá enjoo | câmera movida direto / sem snap | rig desacoplado + snap turn + vignette |
| Sombras cintilam e fps cai | shadow map grande + frustum distante | frustum curto ao redor do jogador |

```
src/core/{GameEngine,InputManager,EventBus}.js
src/world/SceneBuilder.js   src/entities/{Player,EnemyManager}.js
src/combat/WeaponSystem.js  src/fx/JuiceManager.js  src/ui/HUDController.js
```

---

## <a id="web2d"></a>🕹️ Web 2D — Canvas, Phaser 3, PixiJS, Kaboom

**Invariantes**
1. Timestep fixo ou delta clampado (`Math.min(dt, 0.033)`) — física igual em 60/144/240 Hz.
2. `update(dt)` puro (sem desenhar) ≠ `render(ctx)`; render nunca muta estado.
3. Colisão AABB resolvida em **X primeiro, depois Y** (evita grudar nas quinas).
4. Generosidade: Coyote Time 100 ms, Jump Buffer 120 ms, corner correction 4–6 px.
5. Sem assets externos? Sprites procedurais + WebAudio sintetizado (nunca bonecos cinza mudos).

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| Gruda na parede / "treme" em quinas | X e Y resolvidos juntos | resolver eixo por eixo |
| Pulo "lunar" e sem controle | gravidade única | `fallMultiplier ≈ 1.8x`, cortar `vy` ao soltar |
| Input perdido ao aterrissar | sem buffer | fila de ações com janela de 120 ms |
| Sprites tremem em câmera lenta | arredondamento no render | desenhar com subpixel / `imageSmoothing` |

---

## <a id="unity"></a>🎲 Unity — C#, 2D/3D, XR Interaction Toolkit

**Invariantes**
1. Cache de referências no `Awake()`; proibido `GameObject.Find`, `FindObjectOfType` e `GetComponent<>` em `Update`.
2. Input no `Update` (New Input System); física e `Rigidbody` só no `FixedUpdate`.
3. Balanceamento em `ScriptableObject` (armas, inimigos, ondas) — sem recompilar para balancear.
4. Eventos (`event Action<float> OnHealthChanged`) ou Event Channels; UI nunca muta gameplay.
5. `UnityEngine.Pool.ObjectPool<T>` em spawners; `Animator.StringToHash`, `CompareTag`.

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| Física "explode" em FPS alto | física em `Update` | `FixedUpdate` + `Interpolate` |
| Travadas ao atirar | `Instantiate/Destroy` em rajada | pool + `SetActive` |
| Personagem atravessa collider | `MovePosition` em velocidade alta sem CCD | `CollisionDetectionMode.Continuous` |
| Bug ao trocar de cena | singleton persistente com estado sujo | `DontDestroyOnLoad` explícito + reset |

---

## <a id="godot"></a>🤖 Godot 4.x — GDScript 2.0 tipado / C#

**Invariantes**
1. Tipagem estática sempre: `var speed: float = 240.0`, `-> void`.
2. "Call Down, Signal Up": filho emite `signal`, nunca `get_parent().get_parent()`.
3. Composição: `HealthComponent`, `HitboxComponent`, `StateMachine`; dados em `Resource` (`.tres`).
4. `CharacterBody2D/3D`: `_physics_process(delta)` + `move_and_slide()` (sem argumento no Godot 4.2+).
5. Pause/slow-motion via `Engine.time_scale`; timers de gameplay no `_process`, não `Timer` de HUD.

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| `is_on_floor()` sempre `false` | `move_and_slide()` sem velocity / `up_direction` errado | setar `velocity`, chamar 1x por physics frame |
| Movimento depende do FPS | delta usado errado / física em `_process` | mover para `_physics_process` |
| Caminho quebra ao mover nó | `get_node("../../UI/...")` | `@export` + signal |
| Hitstop "trava" o jogo | `time_scale` 0 sem restore | `await get_tree().create_timer(t, true, false, true)` |

---

## <a id="unreal"></a>🔥 Unreal Engine 5 — C++ / Blueprints

**Invariantes**
1. `PrimaryActorTick.bCanEverTick = false` por padrão; Timers/Delegates em vez de Tick.
2. `UActorComponent` + `UInterface` (`IDamageable`) no lugar de herança profunda.
3. Enhanced Input (`UInputAction`/`UInputMappingContext`) — Input legado nunca.
4. Balanceamento em `UDataAsset`/`PrimaryDataAsset` com `UPROPERTY(EditDefaultsOnly)`.
5. `TObjectPtr<T>` + `IsValid()`; nada de `GetAllActorsOfClass` em Tick.

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| FPS cai com muitos atores | Tick em tudo | desabilitar tick, usar Timers/eventos |
| Dano não aplica | interface não implementada / canal errado | `UInterface` + `ApplyDamage` consistente |
| Input some no PIE | Input legado misturado | migrar para Enhanced Input |
| Build empacotado sem asset | caminho hardcoded (`ConstructorHelpers`) | referência em DataAsset/Blueprint |

---

## <a id="roblox"></a>🧱 Roblox — Luau `--!strict`

**Invariantes**
1. `--!strict` no topo de todo script; tipos em ModuleScripts compartilhados.
2. **Servidor é autoridade:** cliente prediz VFX/input; servidor valida distância, cooldown, munição e dano.
3. Estrutura: `ReplicatedStorage/Shared`, `ServerScriptService`, `StarterPlayerScripts/Controllers`.
4. Toda conexão desconectada via `Trove`/`Maid` (jogador morre/sai).
5. Remotes com nome claro e payload mínimo; nunca trafegar estado inteiro a 60 Hz.

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| Exploit de dano | servidor aceita valor do cliente | validar e calcular no servidor |
| Lag spikes | muitos `RemoteEvent` por frame | agrupar/bufferizar + predição local |
| Memória cresce | conexões não desconectadas | Trove por jogador/instância |
| Hitbox "fantasma" | detecção só no cliente | hitbox no servidor + reconciliação |

---

## <a id="outras"></a>Outras engines

- **Bevy (Rust):** sistemas pequenos, `Query` filtrada, sem lógica em `Startup` que dependa de assets carregados (usar `States`).
- **LÖVE (Lua):** `love.update(dt)` com dt do engine; amor entre estado e desenho; `love.graphics.push/pop`.
- **pygame:** `Clock.tick(60)` e tempo em segundos; nada de `while True` na lógica de UI.
- **GameMaker:** `delta_time` em microssegundos; `Step` ≠ `Draw`; superfícies para efeitos caros.

**Regra final:** se a API exata não estiver documentada aqui e você não puder verificar no projeto, **declare a suposição** em uma linha e prefira a construção mais conservadora.
