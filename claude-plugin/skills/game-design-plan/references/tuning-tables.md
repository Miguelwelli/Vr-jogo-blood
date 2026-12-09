# Tabelas de calibração (com justificativa)

Valores de partida — **desvie com justificativa**, nunca por "achismo". Tempo de reação humana ≈ 250 ms ⇒ telegraph ≥ 350 ms e janelas justas 150–200 ms.

## Universais

| Parâmetro | Valor | Por quê |
| --- | --- | --- |
| Delta clamp | 0.05 s | evita teletransporte após aba inativa |
| Hitstop leve / pesado | 35 / 65 ms | peso sem quebrar responsividade |
| Pitch randômico de áudio | 0.90–1.12 | repetição não soa robótica |
| Telegraph de inimigo | 400–650 ms | acima da reação humana |
| i-frames pós-dano | 700–900 ms | evita stun-lock |
| Restart / pause | < 0.5 s | fricção zero para "mais uma" |
| TTK inimigo comum | 1.0–2.5 s | tempo de leitura + resposta |
| TTK elite / boss | 20–90 s | curva de domínio da mecânica |

## Web 3D / VR

| Parâmetro | Valor |
| --- | --- |
| Framerate alvo | 72/90 Hz (VR) · 60+ FPS (desktop) |
| Corrida / aceleração | 4.5 m/s · 12 m/s² |
| Gravidade | −19.6 m/s² (2g dá resposta "arcade") |
| Velocidade mínima p/ dano (VR) | 1.8 m/s |
| Janela de parry | 180 ms |
| Zonas de hitbox | cabeça 2.0x · tronco 1.0x · membros 0.75x |
| Snap turn | 30° / 45° |
| Altura do pulo (se houver) | 0.9–1.2 m |

## Web 2D / plataforma

| Parâmetro | Valor |
| --- | --- |
| Corrida | 260–320 px/s |
| Gravidade de subida | 2400 px/s² |
| Multiplicador de queda | 1.85x |
| Coyote / buffer | 100 / 120 ms |
| Dash | 140 ms · cooldown 1.1 s |
| Corner correction | 4–6 px |
| Altura do pulo | 80–120 px (≈ 2.5x a altura do personagem) |

## Ação / shooter (2D ou 3D)

| Parâmetro | Valor |
| --- | --- |
| Aceleração / desaceleração | 90 / 75 ms |
| Cooldown de dash | 1.1 s |
| Decaimento de trauma | trauma² a 2.4/s |
| FOV kick | +6° a +10° em ~150 ms |
| Recuo de arma | 2–4° subindo, recuperação 180–260 ms |

## Relações que precisam fechar

1. **Pulo:** `h = v² / (2g)` e `t_ar = 2v / g`. Se declarar 3 m de altura com g = 19.6, `v ≈ 10.8 m/s` (nada de v = 4).
2. **Alcance do dash:** `d ≈ v · t`. Dash de 140 ms a 12 m/s ⇒ 1.68 m.
3. **DPS:** `dano × cadência`. TTK 2 s contra 100 HP ⇒ 50 DPS (ex.: 10 de dano a 5 tiros/s).
4. **Escala do mundo:** personagem de 1.8 m com passo de 0.5 m por frame a 60 Hz = 30 m/s (impossível visualmente).
5. **Cooldowns em tempo de jogo:** acumulador dentro de `update(dt)`, para respeitar pause e hitstop.

## Como registrar

Toda tabela vai para o GDD com **unidade** e **justificativa de 1 linha**. Valide com:

```bash
node scripts/tuning-audit.js params.json
```
