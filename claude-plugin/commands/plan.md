---
description: Gera o GDD técnico de estúdio sênior (pilares, números validados, arquitetura, slices) sem escrever código
argument-hint: <ideia do jogo em linguagem natural>
---

Use a skill **game-design-plan** (e `gameforge-cortex` para detectar a engine) para o pedido abaixo.

Pedido: $ARGUMENTS

Entregue, sem código de jogo:

1. **Frase de jogo** em uma linha (`você é … que … para …`).
2. **3 pilares testáveis** — cada um com a regra observável, não adjetivo.
3. **Core loop 5 s / 30 s / 3 min** + o teste "Toy First" da sala vazia.
4. **Tabela de parâmetros** com unidade e justificativa por linha; rode
   `node skills/game-design-plan/scripts/tuning-audit.js params.json` e mostre o resultado (0 erros).
5. **3 arquétipos de oposição** que exigem decisões diferentes (com telegraph em ms).
6. **3 Vertical Slices** com critério de "pronto" observável.
7. **Cortes explícitos**: o que fica fora e por quê.

Finalize com "🧭 PRÓXIMO PASSO DO ESTÚDIO" e aguarde aprovação antes de codificar.
