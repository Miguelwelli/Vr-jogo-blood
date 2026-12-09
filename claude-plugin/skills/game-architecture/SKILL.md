---
name: game-architecture
description: >
  Define e corrige a arquitetura de um jogo: dono único de cada estado, comunicação por
  eventos/interfaces, módulos por responsabilidade, object pooling, ciclo de vida e memória de
  projeto entre iterações (módulos travados que a IA não pode quebrar). Use quando o código está
  "tudo num arquivo", quando uma feature nova ameaça quebrar o que já funciona, quando há bug de
  estado duplicado, ou ao iniciar um projeto que vai crescer. Não use para decidir números de
  design (game-design-plan), adicionar impacto audiovisual (game-feel-juice) ou apenas dar nota
  em código (game-code-audit).
---

# Arquitetura de jogos sem espaguete

O objetivo não é "usar ECS": é **um dono por estado** e **dependências em uma direção**. Toda decisão aqui existe para responder: "eu consigo adicionar uma feature amanhã sem reescrever o jogo?".

## Quando usar

- Arquivo único gigante, lógica de UI dentro da física, singletons por todo lado.
- Nova mecânica vai entrar e você não quer regressão.
- Bug intermitente de estado (HP muda em dois lugares, score duplicado).
- Começo de projeto que sobreviverá ao protótipo.

**Não é esta skill:** escolher parâmetros (`game-design-plan`), polish (`game-feel-juice`), nota de qualidade (`game-code-audit`).

## Workflow

1. **Mapear estado e donos:** tabela `estado → módulo dono → quem pode ler → quem pode escrever`. Se dois escrevem, achou o bug.
2. **Desenhar o fluxo:** Input → Intenção → Simulação → Estado → Eventos → Apresentação (render/áudio/UI). Apresentação **nunca** escreve no estado.
3. **Definir contratos** (métodos públicos + eventos) antes de codar. Documento em `references/module-contracts.md`.
4. **Fatiar por responsabilidade** (árvore por engine em `../gameforge-cortex/references/engine-rules.md`), com dependências apontando para dentro do core.
5. **Aplicar pooling e ciclo de vida** (§3).
6. **Travar o que funciona:** registrar módulos estáveis e decisões (memória §4) antes de seguir.
7. **Verificar** (§5) e só então entregar.

## 1. Regras de dependência

- `core` não conhece `ui`/`render`; `render` conhece `core`.
- Comunicação entre sistemas por **eventos com payload pequeno** (`damage {amount, zone, dir}`), não por referência cruzada.
- Um módulo nunca importa o "manager" de outro para pedir ação: emite evento ou chama a interface.
- Sistemas de gameplay não fazem I/O (save, rede, analytics): adaptadores nas bordas.
- Sem `import` circular; sem singleton mutável global (use serviço injetado).

## 2. Sinais de que a arquitetura está errada

| Sintoma | Diagnóstico | Correção |
| --- | --- | --- |
| "Mexi no HUD e quebrou a física" | UI acoplada ao estado | eventos unidirecionais |
| Bug de HP que "volta" | dois escritores de HP | dono único (`HealthComponent`) |
| Feature nova exige editar 9 arquivos | responsabilidades mal fatiadas | extrair sistema + evento |
| Dificuldade para testar qualquer coisa | lógica presa na engine | separar simulação pura de adapter |
| Stutter em picos | alocação em runtime | pool pré-aquecido |

## 3. Pooling e ciclo de vida

- Pré-aquecer no início do nível: partículas 32–64, projéteis 16–32, inimigos 8–16, números de dano 12.
- `acquire()` reinicia estado e timestamp; `release()` desativa e devolve — nunca `destroy` em jogo.
- Objetos com listeners devem remover listeners no `release` (senão vaza memória e dispara em objeto morto).
- Crescimento do pool é evento de telemetria: se cresce sempre, o pré-aquecimento está errado.

## 4. Memória de projeto (anti-amnésia)

Formato mínimo, mantido no repositório (`docs/CORTEX-MEMORY.md`) ou via MCP `manage_project_memory`:

```md
🔒 Travados: src/core/Loop.js (delta+timeScale), src/combat/Weapon.js (recuo+hitstop)
📌 Decisões: dano por zona; pool 32; eventos por EventBus tipado
🧪 Verificado: acerto com hitstop 45 ms; 60/144 Hz iguais
⏭️ Próximo: Slice 2 — IA com telegraph 450 ms
```

Regra: **nunca** reescrever módulo travado sem avisar o usuário e justificar o custo. Extensão segura: mostrar apenas os módulos novos + os pontos cirúrgicos de integração.

## 5. Verificação

1. Cada estado tem exatamente um escritor (grep pelos setters).
2. Remover a camada de apresentação não quebra a simulação (teste mental ou unitário).
3. Rodar 1 min de combate intenso sem crescimento de memória (profiler) e sem GC spike visível.
4. Nenhum import circular (`madge`/`grep`); core com zero dependência de engine/render.
5. Feature nova toca ≤ 3 arquivos existentes.

## Gotchas

- Criar "ECS" caseiro com 2 entidades é over-engineering: comece por módulos + eventos.
- EventBus sem contrato vira sopa: tipar nomes/payloads e documentar.
- Pool sem reset de estado entrega inimigo "já morto" reaparecendo.
- Passar objeto de jogo para a UI (mesmo por evento) reintroduz acoplamento: passe dados primitivos.
