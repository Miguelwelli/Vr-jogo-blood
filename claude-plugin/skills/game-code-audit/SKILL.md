---
name: game-code-audit
description: >
  Audita código de jogo (gerado por IA ou herdado) e devolve nota 0–100, conceito S/A/B/C/D,
  falhas por severidade com correção cirúrgica e um prompt de reparo pronto para colar na IA
  que escreveu o código. Detecta falta de delta time, alocação no loop, travamento e stutter,
  busca por nome no Update, autoridade do cliente em multiplayer, timers de gameplay, jogo mudo
  e estado duplicado — com um script executável que varre arquivos e produz o relatório. Use
  para "audite/review este jogo", "revisar o código antes de lançar", "por que trava", "o código
  presta?", "me dá um diagnóstico com nota".
  Não use para recalibrar feel (game-feel-juice), reescrever arquitetura
  (game-architecture) nem para planejar um jogo novo (game-design-plan).
---

# Auditoria de código de jogo

Auditoria é **diagnóstico com evidência**, não opinião. Toda falha precisa de trecho, consequência real e correção mínima. Auditoria **não reescreve** o jogo por conta própria.

## Quando usar

- Código veio de outra IA/modelo e você quer saber se presta.
- Jogo "funciona" mas dá stutter, bug físico ou comportamento dependente de FPS.
- Pré-entrega: decidir se dá para avançar de slice.

**Não é esta skill:** dar mais impacto audiovisual (`game-feel-juice`), reorganizar módulos (`game-architecture`), decidir escopo (`game-design-plan`).

## Workflow

1. **Ler o projeto antes de julgar:** engine + versão (rode `node ../gameforge-cortex/scripts/engine-detect.js .`), entry point, loop principal, onde o estado é dono.
2. **Rodar o analisador:** `node scripts/audit.js <arquivo|pasta>` — ele lista detectores, severidade e nota inicial.
3. **Confirmar manualmente cada achado** (falso positivo existe: um `setInterval` de relógio de UI não é bug de gameplay).
4. **Aplicar o rubric** (§2) e escrever o relatório (§3).
5. **Gerar o prompt de reparo** (§4) — numerado, proibindo `// TODO` e exigindo módulos completos.
6. **Reauditar** depois do reparo e comparar notas.

## 1. Detectores (detalhes e regex em `references/detectors.md`)

| ID | Severidade | O que é |
| --- | --- | --- |
| `placeholder` | 🔴 crítica | `// TODO`, "resto do código", função vazia |
| `no-deltatime` | 🔴 crítica | movimento/física sem `dt`, `+=` constante no loop |
| `alloc-in-loop` | 🟠 alta | `new Vector3/BoxGeometry/Mesh` dentro do tick |
| `find-in-update` | 🟠 alta | `GameObject.Find`/`GetComponent` no `Update` |
| `client-authority` | 🔴 crítica | servidor aceita dano/munição do cliente |
| `frame-coupled-input` | 🟠 alta | input lido só no render, sem buffer, pulo perdido |
| `gameplay-timer` | 🟡 média | `setInterval`/`setTimeout` para cooldown/spawn |
| `silent-game` | 🟡 média | nenhum gancho de áudio/partícula/shake |
| `duplicate-state` | 🟠 alta | HP/score escritos em dois módulos |
| `magic-numbers` | 🟡 média | valores soltos sem unidade/justificativa |
| `no-pool` | 🟡 média | `Instantiate`/`new` por disparo |
| `missing-verification` | 🟡 média | nenhum teste/checagem executável no projeto |

## 2. Rubric de nota

| Item | Peso |
| --- | ---: |
| Base | 88 |
| 🔴 crítica | −30 cada |
| 🟠 alta | −18 cada |
| 🟡 média | −10 cada |
| ✅ delta time, FSM explícita, pooling, juice, XR/multiplayer correto | +4 cada (máx +12) |

`S ≥ 90 · A ≥ 80 · B ≥ 68 · C ≥ 50 · D < 50`. **Aprovado** exige `nota ≥ 75` **e** zero críticas.
Piso 5, teto 100.

## 3. Formato do relatório

```md
🎯 NOTA: 62/100 · CONCEITO: C · APROVADO: não

🔴 CRÍTICAS
1. Movimento sem deltaTime — `player.x += 5;`
   - Quebra em: 144 Hz o jogador anda 2.4x mais rápido; em 30 Hz fica travado.
   - Correção: acumular `dt` clampado em 0.05 s e multiplicar por velocidade (m/s).

🟠 ALTAS
2. `new THREE.Vector3()` no tick → GC stop a cada ~2 s. Correção: temporário estático.

✅ FORTES
- FSM de inimigo explícita; pooling de projéteis já presente.

🔧 PROMPT DE REPARO
1) Corrija os itens 1 e 2 sem alterar a API pública de Player.
2) Proibido `// TODO`; entregue os arquivos completos.
3) Ao final, liste o que mudou e como testar em 60 s.
```

Template pronto: `assets/report-template.md`.

## 4. Prompt de reparo (regras)

- Numerar por severidade; uma correção por causa-raiz (sem "gambiarra empírica").
- Exigir **preservação de contratos**: nomes públicos, eventos, formato de save.
- Proibir placeholders e exigir arquivos completos.
- Pedir o teste de 60 s e o diff conceitual (o que mudou e por quê).
- Se o código for irrecuperável, dizer isso com números (ex.: 8 críticas em 400 linhas) e propor o menor rewrite viável — não um rewrite total por vaidade.

## 5. Verificação

1. Todo achado cita trecho real (sem inventar linha).
2. Nenhum crítico ficou sem correção proposta.
3. Nota recalculada após reparo, com o mesmo rubric.
4. O relatório cabe numa tela e termina com ação.

## Gotchas

- Auditar estilo (aspas, tabs) junto com bug real dilui o relatório — separe "cosmético".
- `setInterval` de relógio de UI é falso positivo; valide o contexto.
- Regex de "sem delta" erra em código que já usa `dt` em outra variável: confirme lendo.
- Não confunda "código feio" com "código quebrado"; o usuário precisa saber qual é qual.
