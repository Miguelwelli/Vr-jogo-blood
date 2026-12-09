---
description: Passa o jogo pelo orçamento de Game Feel (juice) e devolve os patches de impacto audiovisual
argument-hint: <arquivo/trecho ou "no jogo atual">
---

Use a skill **gameforge-cortex** (seção 3 e `references/genres.md`) para elevar o game feel de:

$ARGUMENTS

Entregue:

1. **Diagnóstico de sensação:** onde o jogo está "seco" hoje (impacto, movimento, câmera, áudio, UI) — seja específico, não genérico.
2. **Orçamento de juice priorizado** (P0/P1/P2) com custo de implementação estimado em linhas/arquivos.
3. **Patches de código completos** para os itens P0, incluindo:
   - hitstop com `timeScale` e recuperação suave;
   - trauma screen shake (Perlin/seno amortecido, nunca aleatório brusco);
   - partículas direcionais alinhadas ao vetor do impacto;
   - áudio procedural com variação de pitch (0.90–1.12) em camadas;
   - squash & stretch / recuo de arma / FOV kick quando aplicável.
4. **Tabela de antes/depois** dos parâmetros ajustados (ex.: hitstop 0 → 45 ms, shake 0 → trauma 0.35 decaindo 2.4/s).
5. **Teste de 30 segundos:** o que o jogador deve sentir ao executar a ação básica — e o que ainda falta.
