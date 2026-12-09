---
name: game-feel-juice
description: >
  Adiciona e calibra game feel num jogo que já funciona: hitstop/freeze-frame, trauma screen
  shake, squash & stretch, tweens com overshoot, knockback, flash, partículas direcionais,
  número de dano e áudio com variação de pitch — com toggles de acessibilidade e regra explícita
  do que roda em tempo real vs tempo escalado. Use quando o jogo está "murcho", "flutuante",
  "sem impacto", "sem peso", a aterrissagem não tem poeira nem squash, ou quando acertos, pulos,
  dano e coletas precisam ser satisfatórios.
  Não use para ensinar API de engine (gameforge-cortex), decidir números de design
  (game-design-plan) nem revisar código alheio (game-code-audit).
---

# Game Feel (juice)

Juice é **feedback exagerado, breve e proporcional** disparado no mesmo evento do gameplay. Esta skill **não muda a simulação**: shake move a câmera (offset visual), hitstop escala o tempo, flash muda material — nenhum deles move corpos nem decide dano.

## Quando usar

- A ação funciona mas não "lê": tiro seco, pulo sem peso, impacto sem confirmação.
- Calibrar shake/hitstop/partículas que estão exagerados, nauseantes ou atrasando o input.
- Adicionar acessibilidade de feedback (reduzir shake, flash, motion).

**Não é esta skill:** matemática do pulo/coyote (`game-design-plan`), arquitetura de eventos (`game-architecture`), API de partículas/tween por engine (`gameforge-cortex` → engine-rules).

## Workflow

1. **Achar os hooks de evento.** Juice pendura em eventos discretos: `hit`, `crit`, `landed`, `jumped`, `picked_up`, `died`, `blocked`. Se a mecânica não emite eventos, crie-os primeiro (signal/event/CustomEvent) — **nunca** faça polling para detectar "acabou de acontecer".
2. **Classificar cada evento num tier** (tabela abaixo) e disparar o bundle por **uma** função `feedback(tier, pos)`, para o jogo inteiro ficar proporcional.
3. **Começar com 2–3 canais** (som + partículas + shake) e adicionar até o evento "ler". Hitstop e shake são os mais fortes e os mais abusados: reserve para impacto.
4. **Easing em tudo que se move:** `back`/overshoot para pop, `ease-out` para assentar, `ease-in` só em antecipação. Nada de linear em UI.
5. **Decidir o que roda durante o hitstop** (§4) — o erro clássico é congelar a câmera fora do centro ou travar o input.
6. **Entregar acessibilidade:** shake 0–100 %, reduzir flash, reduzir motion, e nunca depender só de cor.
7. **Verificar** (§6) e pedir o playtest de 30 segundos.

## 1. Tiers de feedback

| Tier | Trauma | Hitstop | Partículas | Extra | Exemplos |
| --- | :---: | :---: | :---: | --- | --- |
| **Pequeno** | 0.10–0.20 | 0 | 0–4 | tick de SFX | passo, moeda, hover de UI |
| **Médio** | 0.30–0.50 | 40–60 ms | 6–12 | flash branco 1 frame | acerto normal, aterrissagem, coleta |
| **Grande** | 0.70–1.00 | 80–150 ms | 20–40 | flash + zoom + número | crítico, morte, explosão, boss |

## 2. Trauma screen shake (padrão correto)

`shake = trauma²` (leve quase não move, pesado soca), decaimento **em tempo real**, offset aplicado na câmera — nunca no corpo do jogador.

```js
// three.js / Canvas: trauma com decaimento exponencial e ruído suave
class CameraShake {
  constructor({ decay = 2.4, maxOffset = 0.12, maxRoll = 0.03, strength = 1 } = {}) {
    this.trauma = 0; this.decay = decay; this.maxOffset = maxOffset;
    this.maxRoll = maxRoll; this.strength = strength; this.t = 0;
  }
  add(amount) { this.trauma = Math.min(1, this.trauma + amount); }   // soma, nunca reseta
  update(realDt) {                                                    // REAL dt, não o escalado
    this.t += realDt;
    this.trauma = Math.max(0, this.trauma - this.decay * realDt);
    const s = this.trauma * this.trauma * this.strength;
    return {
      offsetX: this.maxOffset * s * Math.sin(this.t * 47.3),
      offsetY: this.maxOffset * s * Math.sin(this.t * 61.7 + 1.3),
      roll: this.maxRoll * s * Math.sin(this.t * 39.1)
    };
  }
}
```

```gdscript
# Godot 4: Camera2D com trauma (ignore_rotation = false para o roll funcionar)
extends Camera2D
@export var decay := 1.2
@export var max_offset := Vector2(12, 8)
@export var max_roll := 0.1
@export var strength := 1.0
var trauma := 0.0
var _t := 0.0

func add_trauma(amount: float) -> void:
	trauma = clampf(trauma + amount, 0.0, 1.0)

func _process(delta: float) -> void:
	_t += delta
	trauma = maxf(trauma - decay * delta, 0.0)
	var s := trauma * trauma * strength
	offset = Vector2(
		max_offset.x * s * sin(_t * 47.3),
		max_offset.y * s * sin(_t * 61.7 + 1.3))
	rotation = max_roll * s * sin(_t * 39.1)
```

## 3. Hitstop (freeze-frame) sem travar o jogo

```js
// Loop central: dt lógico escalado, dt real para feedback/UI
let timeScale = 1, hitstopLeft = 0;

function update(rawDt) {
  const realDt = Math.min(rawDt, 0.05);
  if (hitstopLeft > 0) { hitstopLeft -= realDt; timeScale = 0.02; }  // 2%: quase congelado, não zero
  else timeScale = 1;
  const dt = realDt * timeScale;
  world.update(dt);                 // gameplay
  shake.update(realDt);             // câmera e juice em tempo REAL
  ui.update(realDt);                // HUD e tweens de UI em tempo real
  render();
}
export function hitstop(ms) { hitstopLeft = Math.max(hitstopLeft, ms / 1000); }
```

**Nunca** use `timeScale = 0` (divisões por zero e áudio travado), nem `setTimeout` para voltar (quebra pause). `Engine.time_scale` na Godot: sempre restaurar com segurança (`create_timer(t, true, false, true)`).

## 4. O que roda em tempo real vs escalado

| Sistema | Relógio | Por quê |
| --- | --- | --- |
| Física, IA, cooldowns, animação de gameplay | **escalado** | devem congelar junto com o impacto |
| Shake, decay de trauma, VFX de partícula, áudio | **real** | evitar câmera parada fora do centro e som mudo |
| HUD, menus, tweens de UI, números de dano subindo | **real** | leitura do jogador não pode travar |
| Input | **sempre lido** | buffer registra durante o freeze |

## 5. Resto do kit (receitas em `references/juice-recipes.md`)

- **Squash & stretch:** escala inversa em X/Y ao pular/aterrissar, 80–140 ms, `ease-out`.
- **Partículas direcionais:** orientadas pela normal do impacto, herde a velocidade do golpe, vida 0.2–0.5 s.
- **Knockback:** impulso proporcional ao tier + breve stagger; em armas, recuo no braço/arma (não na câmera).
- **Flash:** 1–2 frames de emissivo branco/saturado; nunca mais de 3 frames (fadiga).
- **Áudio:** 3 camadas (corte + impacto + reação), pitch aleatório 0.90–1.12, variação de ganho ±2 dB, WebAudio sintetizado se não houver asset.
- **Números de dano:** crítico maior, cor distinta, escalonamento vertical e limite de ~12 simultâneos.

## 6. Acessibilidade (obrigatório)

- Shake 0–100 % (padrão 100), **reduce flashing** (limita flash a 1 frame de alpha ≤ 0.35), **reduce motion** (desliga FOV kick e zoom).
- Nunca depender só de cor para perigo (usar forma/contorno/som).
- Hitstop máximo recomendado: 150 ms; acima disso o input parece "travado".
- Ver `references/accessibility.md` para o checklist e a ordem de toggle.

## 7. Verificação antes de entregar

1. Dispare o mesmo evento 2x com 30 ms de diferença: o `timeScale` deve voltar a 1.0 depois do maior hitstop e o trauma chegar a 0 em ≈ `1/decay` s.
2. Congele com hitstop e confirme: input ainda registra, shake continua decaindo, HUD continua animando.
3. Toda escala/tween termina exatamente no valor de repouso (sem 1.001 residual).
4. Rode com shake 0 %, flash reduzido e motion reduzido: o evento ainda precisa "ler" (som + partícula).
5. Peça o playtest: "o acerto parece forte? algo dá enjoo? o input responde durante o freeze?"

## Gotchas

- Aplicar shake no **pai** do jogador → colisão passa a tremer junto. Shake é visual.
- `trauma = amount` em vez de `+=` → hits encadeados não somam.
- Hitstop com `timeScale = 0` → áudio/partículas congelam e o jogo "trava".
- Partículas com vida longa (2 s) em combate rápido → tela vira sopa ilegível.
- Juice em cima de mecânica quebrada não salva a mecânica: conserte primeiro.
