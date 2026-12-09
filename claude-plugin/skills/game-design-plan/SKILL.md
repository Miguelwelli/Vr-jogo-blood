---
name: game-design-plan
description: >
  Planeja o jogo antes do código: pilares de sensação, core loop de 5 s / 30 s / 3 min,
  tabela de parâmetros físicos com números justificados, escopo em 3 Vertical Slices,
  arquétipos de inimigo/desafio e critério de "pronto" por slice — e valida a coerência
  desses números. Use para "que jogo fazer", "por onde começar", GDD técnico, balanceamento
  inicial, altura do pulo, física do personagem, curva de dificuldade, corte de escopo,
  protótipo de uma mecânica, ou antes de pedir código a qualquer IA.
  Não use para implementar o slice (gameforge-cortex → arquitetura), calibrar impacto
  audiovisual (game-feel-juice) nem revisar código pronto (game-code-audit).
---

# Planejamento de Game Design

O planejamento existe para **matar escopo ruim antes que ele vire código**. Saída desta skill é uma decisão escrita e numérica — não uma lista de desejos.

## Quando usar

- Ideia nova, "que jogo da para fazer?", "vale a pena esta mecânica?".
- Precisa de parâmetros iniciais coerentes para a IA implementar sem chutar.
- Escopo crescendo: cortar para um Vertical Slice jogável.
- Balanceamento inicial de armas, inimigos, ondas, upgrades.

**Não é esta skill:** code review (`game-code-audit`), juice/hitstop (`game-feel-juice`), estrutura de pastas e contratos (`game-architecture`).

## Workflow

1. **Uma frase de jogo:** `você é <papel> que <verbo principal> para <objetivo>` — se precisar de 3 frases, o escopo está indefinido.
2. **Pilares de sensação (3):** cada pilar precisa de **insight testável** ("golpe pesado = dano só acima de 1.8 m/s"), não de adjetivo ("divertido").
3. **Core loop em três escalas:** 5 s (verbo), 30 s (desafio), 3 min (recompensa). Se o loop de 5 s não é gostoso numa sala vazia, o jogo não existe ainda.
4. **Toy First:** descreva a arena de teste e o que o jogador aperta — tudo mais é secundário.
5. **Tabela de números** (§2) com justificativa por linha; rodar `node scripts/tuning-audit.js params.json` para checar coerência.
6. **Oposição:** 3 arquétipos que exigem decisões **diferentes** (ex.: rusher / guarda / ranged).
7. **Slices** (§3) com critério de "pronto" observável.
8. **Cortes:** o que fica fora e por quê (é parte da entrega).

## 1. Regras de decisão

- **Toda ameaça tem telegraph ≥ 350 ms** (reação humana ≈ 250 ms) e toda janela "justa" fica entre 150–200 ms.
- **Toy antes de sistema:** nenhuma meta-progressão compensa verbo ruim.
- **Uma decisão por slice:** o Slice 1 responde "é gostoso controlar?", o 2 "é justo?", o 3 "vale repetir?".
- **Números relacionados:** altura do pulo `h = v²/(2g)`; alcance do dash `d ≈ v·t`; DPS `= dano · cadência`.
- **Escopo honesto:** 1 mecânica + 3 inimigos + 1 arena > 5 mecânicas + 0 polimento.

## 2. Tabela de parâmetros (preencher antes de codar)

| Parâmetro | Valor | Justificativa (1 linha) |
| --- | ---: | --- |
| Velocidade de corrida | | |
| Aceleração / atrito | | |
| Gravidade (subida / queda) | | queda ≈ 1.8x para peso |
| Altura do pulo · tempo no ar | | derivar de `h = v²/(2g)` |
| Coyote time / jump buffer | 100 / 120 ms | generosidade invisível |
| Alcance e cooldown do dash | | |
| i-frames pós-dano | 700–900 ms | evita stun-lock |
| Telegraph do inimigo | 400–650 ms | acima da reação humana |
| Janela de parry | 150–200 ms | justa, não gratuita |
| Hitstop | 35 / 65 ms | ver `game-feel-juice` |
| DPS do jogador vs TTK do inimigo | | TTK alvo por arquétipo |

Valores de referência por engine/gênero: `references/tuning-tables.md`.
Template de documento: `assets/gdd-template.md`.

## 3. Vertical Slices (escopo padrão)

| Slice | Pergunta | Entregável | Pronto quando |
| --- | --- | --- | --- |
| **1 — Brinquedo** | controlar é gostoso? | loop com delta seguro, movimento, câmera, ação principal, arena de teste, áudio/VFX mínimos | 30 s na sala vazia já divertem; nenhum `// TODO` |
| **2 — Oposição** | é justo? | FSM de inimigo (Idle→Chase→Telegraph→Attack→Recover→Stagger), 3 arquétipos, defesa do jogador, pooling | jogador morre por erro legível, nunca por dano invisível |
| **3 — Loop** | vale repetir? | ondas/progressão, upgrades que mudam comportamento, HUD reativa, pause/restart < 0.5 s | sessão de 10 min tem início, pico e fim |

## 4. Protótipo timebox (quando a pergunta é só "é divertido?")

Uma pergunta, greybox, HUD de debug com os valores julgados, 1 hora, decisão escrita **manter / matar / reajustar** em `prototypes/<ideia>/BRIEF.md`. Protótipo é descartável por padrão; promoção a código de produção é decisão explícita.

## 5. Verificação

1. Todo pilar tem um teste observável ("o jogador sente peso quando...")?
2. O loop de 5 s existe sem inimigos?
3. Cada número da tabela está conectado a outro (nada de valor órfão)?
4. `node scripts/tuning-audit.js <arquivo>` sem `ERRO`?
5. Os 3 slices têm critério de "pronto" que outra pessoa consegue checar?

## 6. Saída obrigatória

Frase de jogo · 3 pilares testáveis · loop 5 s/30 s/3 min · tabela de números justificada · 3 arquétipos · slices com critério de pronto · cortes explícitos · próximo passo.

## Gotchas

- Pilares genéricos ("imersivo", "divertido") não decidem nada — troque por regra numérica.
- Planejar 12 fases antes de validar o verbo principal é o jeito mais rápido de abandonar o projeto.
- Copiar números de outro jogo sem converter escala (metros vs pixels, 60 vs 90 Hz) quebra a física.
- Meta-progressão (XP, loja) no Slice 1 esconde o defeito do core loop.
