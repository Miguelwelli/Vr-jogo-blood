# Detectores da auditoria (o que procurar e como confirmar)

Cada linha traz o **sinal**, o **motivo real** e como **confirmar** antes de reportar (detector estático sempre pede confirmação humana).

| ID | Severidade | Sinal | Por que quebra | Confirmar |
| --- | --- | --- | --- | --- |
| `placeholder` | 🔴 | `// TODO`, "implementar depois", "resto igual" | entrega incompleta, runtime quebrado | o trecho realmente falta lógica? |
| `no-deltatime` | 🔴 | `x += 5` sem `dt` em loop | velocidade varia com FPS (2.4x de 60→144 Hz) | existe `dt` com outro nome (`elapsed`, `_delta`)? |
| `alloc-in-loop` | 🟠 | `new THREE.Vector3()`/geometria no tick | GC spike a cada poucos segundos | a alocação está mesmo dentro do loop? |
| `find-in-update` | 🟠 | `GameObject.Find`/`GetComponent` em `Update` | varre cena todo frame, custo O(n) | é chamada única em `Start`? |
| `client-authority` | 🔴 | servidor usa dano/munição do cliente | exploit trivial (kill em 1 pacote) | o valor é recalculado no servidor? |
| `frame-coupled-input` | 🟠 | input lido no render sem buffer | pulo perdido em frame perdido | há fila com janela (100–150 ms)? |
| `gameplay-timer` | 🟡 | `setInterval` p/ cooldown/spawn | quebra com pause/hitstop/aba oculta | o timer é de UI/relógio (falso positivo)? |
| `silent-game` | 🟡 | nenhum gancho de áudio/partícula/shake | jogo não confirma ações | é ferramenta/CLI (ignorar)? |
| `duplicate-state` | 🟠 | HP/score escrito em vários módulos | bug de estado "voltando" | existe um dono único documentado? |
| `no-pool` | 🟡 | `Instantiate`/`clone` por disparo | stutter em rajada | há pool em outro arquivo? |
| `magic-numbers` | ⚪ | dezenas de números soltos | impossível balancear/traduzir unidade | algum é trivially geométrico (0.5, 2)? |
| `missing-verification` | 🟡 | nenhum teste/checagem no projeto | regressão silenciosa | existe teste manual documentado? |

## Padrões de código correto (para citar no reparo)

```js
// delta clampado + timeScale de hitstop
const dt = Math.min(rawDt, 0.05) * timeScale;
```

```csharp
// Unity: cache no Awake, física no FixedUpdate
void Awake() { _rb = GetComponent<Rigidbody>(); _anim = GetComponent<Animator>(); _running = Animator.StringToHash("isRunning"); }
void FixedUpdate() { _rb.MovePosition(_rb.position + _move * (speed * Time.fixedDeltaTime)); }
```

```lua
-- Luau: servidor valida; cliente só prediz
CombatService.hit = function(player, targetId)
    local target = resolveTarget(targetId)
    if not target or (player.Character.HumanoidRootPart.Position - target.Position).Magnitude > MAX_RANGE then return end
    if os.clock() - lastAttack[player] < COOLDOWN then return end
    lastAttack[player] = os.clock()
    target.Humanoid:TakeDamage(DAMAGE)  -- dano calculado no servidor
end
```

```gdscript
# Godot 4: composição + signal (call down, signal up)
func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity += get_gravity() * delta
	move_and_slide()
```

## Falsos positivos comuns

- `setInterval` de relógio de UI, contador de sessão, polling de rede fora do gameplay.
- `+= 1` em índice de array/contador de partículas (não é movimento).
- `GetComponent` em `Awake`/`Start` (correto).
- Números como `0.5`, `2`, `Math.PI` (não são mágicos).
- Ferramentas/CLI marcadas como "jogo mudo".

## Ordem de correção recomendada

1. Críticas que quebram execução (placeholder, sem delta, autoridade do cliente).
2. Altas que causam bug intermitente (estado duplicado, alocação no loop, input).
3. Médias que afetam sensação (timers, pooling, ausência de feedback).
4. Cosméticos por último — e separados do relatório principal.
