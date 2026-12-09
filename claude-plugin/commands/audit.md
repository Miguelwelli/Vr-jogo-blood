---
description: Audita código de jogo (nota, falhas por severidade, correções cirúrgicas e prompt de reparo)
argument-hint: <cole o código, ou informe o caminho de arquivo/pasta>
---

Use a skill **game-code-audit**. Se o argumento for caminho/pasta, rode primeiro:

```bash
node skills/game-code-audit/scripts/audit.js <caminho>
```

Alvo: $ARGUMENTS

Entregue exatamente:

1. `🎯 NOTA: 0-100 · CONCEITO: S/A/B/C/D · APROVADO: sim/não`
2. **Falhas** por severidade (🔴 −30 · 🟠 −18 · 🟡 −10), cada uma com trecho real, consequência no jogo e correção mínima.
3. **Falsos positivos descartados** (o script é triagem; diga o que você confirmou no código).
4. **Pontos fortes** detectados.
5. **Prompt de reparo** numerado, proibindo `// TODO` e exigindo arquivos completos com contratos preservados.
6. **Veredito** em 2 linhas: roda? parece bom? o que quebra na próxima iteração?

Não reescreva o código nesta etapa, a menos que o usuário peça o patch.
