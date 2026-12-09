---
description: Audita código de jogo gerado por IA (nota, falhas, correções cirúrgicas e prompt de reparo)
argument-hint: <cole o código, ou informe o caminho do arquivo/pasta>
---

Use a skill **gameforge-cortex** (seção 5 e `references/audit-checklist.md`) para auditar:

$ARGUMENTS

Se o argumento for um caminho, leia os arquivos antes de responder.

Entregue exatamente:

1. `🎯 NOTA: 0-100 · CONCEITO: S/A/B/C/D · APROVADO: sim/não`
2. **Falhas** agrupadas por severidade (🔴 crítica −30 · 🟠 alta −18 · 🟡 média −10), cada uma com trecho, consequência real no jogo e correção.
3. **Pontos fortes** detectados (deltaTime, FSM, pooling, juice, XR…).
4. **Prompt de reparo** pronto para colar na IA que gerou o código: numerado, proibindo `// TODO` e exigindo módulos completos sem regressão.
5. **Veredito de engenharia** em 2 linhas: o jogo vai rodar? vai parecer bom? qual o risco de quebrar na próxima iteração?

Não reescreva o código por conta própria nesta etapa — só audite, a menos que o usuário peça o patch.
