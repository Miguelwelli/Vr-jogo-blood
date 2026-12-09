---
description: Constrói o Vertical Slice atual com código completo, física calibrada, arquitetura limpa e game feel incluído
argument-hint: <o que construir agora> [engine: auto|web3d|web2d|unity|godot|unreal|roblox]
---

Use o roteador **gameforge-cortex** → `game-design-plan` (decisões) → `game-architecture` (módulos) → `game-feel-juice` (juice no Slice 1).

Pedido: $ARGUMENTS

Ordem de execução:

1. **Detectar a engine** (`node skills/gameforge-cortex/scripts/engine-detect.js .` se houver projeto) e declarar versão + confiança.
2. **Bloco de decisões** (máx. 12 linhas): toy-first, números reais, dono de cada estado, orçamento de juice.
3. **Código completo e executável** dos módulos do slice — sem `// TODO`, sem omissão, imports corretos.
   - Jogo web: roda direto no navegador, controles na tela, áudio procedural via WebAudio.
   - Engine nativa: arquivos com caminho correto + instruções de cena/prefab.
4. **Game feel desde já**: hitstop com timeScale e relógio real para câmera/UI, trauma shake, partículas direcionais, som com pitch variável.
5. **Verificação**: liste o teste de 60 s (comando, teclas, resultado esperado).
6. **Fecho**: arquivos criados, tabela de parâmetros aplicada, módulos travados, próximo passo.
