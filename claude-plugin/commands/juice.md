---
description: Passa o jogo pelo orçamento de Game Feel (tiers, hitstop, shake, partículas, áudio) com patches e acessibilidade
argument-hint: <arquivo/trecho ou "no jogo atual">
---

Use a skill **game-feel-juice**. Alvo: $ARGUMENTS

Entregue:

1. **Diagnóstico de sensação** — onde está "seco" hoje (impacto, movimento, câmera, áudio, UI), por evento (`hit`, `landed`, `picked_up`).
2. **Tiers aplicados** (pequeno/médio/grande) com valores de trauma, hitstop e partículas por evento.
3. **Patches completos** para os itens P0: hitstop com `timeScale` + relógio real, trauma shake (`trauma²`, decaimento real), partículas direcionais, áudio com pitch 0.90–1.12, squash & stretch/recuo quando couber.
4. **Tabela antes/depois** dos parâmetros (ex.: hitstop 0 → 45 ms; trauma 0 → 0.35 a 2.4/s).
5. **Acessibilidade**: toggles de shake/flash/motion e o que continua legível com tudo reduzido.
6. **Teste de 30 s**: o que o jogador deve sentir e o que ainda falta.
