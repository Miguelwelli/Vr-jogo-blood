# Tabelas de Calibração (números reais, com justificativa)

Use estes valores como ponto de partida **e justifique qualquer desvio**. Tempo de reação humana ≈ 250 ms; por isso toda ameaça precisa de telegraph ≥ 350 ms e toda janela "justa" fica entre 150–200 ms.

## Universais

| Parâmetro | Valor | Por quê |
| --- | --- | --- |
| Delta clamp máximo | `0.05 s` | Evita teletransporte ao voltar de aba inativa |
| Hitstop leve | `35 ms` | Perceptível, não engasga o ritmo |
| Hitstop pesado/crítico | `65 ms` | Peso do impacto sem quebrar responsividade |
| Pitch randômico de áudio | `0.90 – 1.12` | Repetição não soa robótica |
| Wind-up de inimigo | `400 – 650 ms` | Acima do tempo de reação humano |
| i-frames pós-dano | `700 – 900 ms` | Evita morte por stun-lock |
| Restart / pause | `< 0.5 s` | Fricção zero para "mais uma tentativa" |

## Web 3D / VR

| Parâmetro | Valor |
| --- | --- |
| Target framerate | 72/90 Hz (VR) · 60+ FPS (desktop) |
| Velocidade mínima de golpe p/ dano | `1.8 m/s` (evita "wiggle" sem peso) |
| Janela de parry perfeito | `180 ms` |
| Zonas de hitbox | Cabeça 2.0x (crítico + stagger) · Tronco 1.0x · Membros 0.75x (desarme/lentidão) |
| Snap turn | `30°` ou `45°` |
| Conforto | `PlayerRig` desacoplado + vignette opcional em locomoção suave |
| Movimento | `4.5 m/s` corrida · aceleração `12 m/s²` · gravidade `-19.6 m/s²` |

## Plataforma 2D

| Parâmetro | Valor |
| --- | --- |
| Coyote Time | `100 ms` |
| Jump Buffer | `120 ms` |
| Gravidade de subida | `2400 px/s²` |
| Multiplicador de queda | `1.85x` (queda firme, zero "lua") |
| Duração do dash | `140 ms` |
| Corner correction | `4 – 6 px` |
| Velocidade horizontal | `260 – 320 px/s` |

## Ação / Shooter (2D ou 3D)

| Parâmetro | Valor |
| --- | --- |
| Tempo de aceleração | `90 ms` |
| Tempo de desaceleração | `75 ms` |
| Cooldown de dash | `1.1 s` |
| Decaimento de trauma shake | `trauma²` linear a `2.4/s` |
| FOV kick ao correr | `+6° a +10°`, interpolação `~150 ms` |

## Regras de coerência (o que a IA costuma errar)

1. **Escala do mundo define a física:** se o personagem tem 1.8 m, um pulo de 2 quadros de 1 m é absurdo. Sempre relacione altura do pulo ↔ gravidade: `h = v² / (2g)`.
2. **Janelas de input antes do feedback:** registre o input no buffer, responda no próximo frame de física — nunca dependa do frame de render.
3. **Um único dono por estado:** HP só muda no sistema de dano; HUD só lê (evento). Se dois módulos escrevem, é bug garantido.
4. **Cooldowns em tempo de jogo:** acumuladores dentro de `update(dt)` — nunca `setInterval`/`setTimeout`, para respeitar pause e slow-motion.
5. **Spawn nunca em rajada síncrona:** pools pré-aquecidos no início do nível (ex.: 32 partículas, 16 inimigos, 24 projéteis) evitam GC spikes em picos de combate.
