---
description: Constrói o Vertical Slice atual com código completo, física calibrada e game feel incluído
argument-hint: <o que construir agora> [engine: auto|web3d|web2d|unity|godot|unreal|roblox]
---

Use a skill **gameforge-cortex** em modo `architect_and_build`.

Pedido: $ARGUMENTS

Regras de execução:

1. **Bloco de Decisões curto** (máx. 10 linhas) antes do código: toy-first, números reais, mapa de arquivos, orçamento de juice.
2. **Código completo e executável** de todos os módulos do slice — sem `// TODO`, sem "resto igual", com imports corretos.
3. Se for jogo web (Three.js/WebXR/Canvas), entregue algo que roda imediatamente no navegador, com controles na tela e áudio procedural via WebAudio (sem depender de assets externos).
4. Inclua desde já: deltaTime clamped, object pooling nos spawners, hitstop/trauma shake, partículas direcionais e feedback de UI.
5. Liste no fim: arquivos criados, controles, o que testar em 60 segundos e "🧭 PRÓXIMO PASSO DO ESTÚDIO" (com o bloco de módulos travados e decisões).
