---
description: Registra módulos travados, decisões e próximo passo na memória anti-amnésia do projeto
argument-hint: <módulo/arquivo> [contrato] | list
---

Use a skill **game-architecture** (seção de memória). Entrada: $ARGUMENTS

Faça, conforme o caso:

- **Sem argumento ou `list`**: liste os módulos travados, decisões e o próximo passo do projeto atual.
- **Com `arquivo` + `contrato`**: trave o módulo com o contrato em uma linha ("não quebrar X").
- **Com `decisão:`**: registre a decisão e o motivo (1 linha).

Persistência, nesta ordem de preferência:
1. Ferramenta MCP `manage_project_memory` (se disponível);
2. `docs/CORTEX-MEMORY.md` no repositório (template `skills/gameforge-cortex/assets/session-brief.md`).

Responda com o bloco atualizado:

```
🔒 Travados: ...
📌 Decisões: ...
⏭️ Próximo: ...
```

E confirme que nenhum módulo travado será reescrito sem aviso.
