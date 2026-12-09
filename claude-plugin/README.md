# GameForge Cortex — Plugin para Claude (v2.0)

Estúdio sênior de jogos dentro do Claude: **roteador por engine + 4 skills especialistas + 3 scripts executáveis + 5 comandos + MCP remoto**.

## Por que v2

A v1 era uma skill monolítica. A v2 adota o que as coleções de skills mais bem avaliadas do ecossistema fazem: **roteamento** (carregar só o necessário), **skills focadas com cláusula de exclusão**, **scripts que provam o diagnóstico** e **evals de trigger** para garantir que a skill certa dispare.

## Estrutura

```
.claude-plugin/plugin.json     manifesto (5 skills, 5 comandos, MCP)
.mcp.json                      MCP remoto: https://gameforge-cortex.vercel.app/mcp
skills/
  gameforge-cortex/            ROTEADOR: fingerprint de engine + despacho
    references/engine-rules.md     armadilhas por engine (sintoma → causa → correção)
    references/engine-detection.md ordem de confiança, versão travada, desambiguação
    references/genres.md           6 playbooks de gênero
    scripts/engine-detect.js       detecta engine/versão de um projeto
    assets/session-brief.md        template de memória de sessão
  game-design-plan/            GDD técnico + números justificados
    references/tuning-tables.md    calibração por engine/gênero
    scripts/tuning-audit.js        valida coerência da física (v²/2g, janelas, TTK)
    assets/gdd-template.md
  game-feel-juice/             juice com tiers, hitstop e acessibilidade
    references/juice-recipes.md    receitas três.js/Godot/WebAudio
    references/accessibility.md    toggles obrigatórios
  game-code-audit/             auditoria de código de IA
    references/detectors.md        12 detectores + falsos positivos
    scripts/audit.js               nota S/A/B/C/D sobre arquivos/pastas
    assets/report-template.md
  game-architecture/           anti-espaguete, dono de estado, pooling, memória
    references/module-contracts.md
commands/                      /plan /build /audit /juice /memory
evals/triggers.json            13 casos de trigger (should / near-miss / none)
```

## Instalação

1. **claude.ai:** Plugins → Adicionar → **Enviar um plugin** → arraste `gameforge-cortex-claude-plugin.zip`.
2. **Claude Code:** `claude plugin install <caminho>/gameforge-cortex-claude-plugin.zip`.

## Comandos

| Comando | Para quê |
| --- | --- |
| `/gameforge-cortex:plan <ideia>` | GDD técnico com números validados, sem código |
| `/gameforge-cortex:build <pedido>` | Vertical Slice completo com arquitetura + juice |
| `/gameforge-cortex:audit <alvo>` | Nota, falhas, correção cirúrgica e prompt de reparo |
| `/gameforge-cortex:juice <alvo>` | Tiers de feedback, patches e acessibilidade |
| `/gameforge-cortex:memory <módulo>` | Trava módulos/decisões na memória do projeto |

## Scripts (rodam sem dependências)

```bash
node skills/gameforge-cortex/scripts/engine-detect.js <projeto>   # engine + versão + confiança
node skills/game-design-plan/scripts/tuning-audit.js params.json  # coerência da física
node skills/game-code-audit/scripts/audit.js <arquivo|pasta>      # nota + falhas
```

## Qualidade

- `scripts/validate-plugin.js`: frontmatter, tamanho, links, comandos, ZIP.
- `scripts/eval-triggers.js`: 13 casos medindo se a descrição certa dispara (100 % atual).

## MCP remoto

`https://gameforge-cortex.vercel.app/mcp` — ferramentas `architect_game_blueprint`, `compile_studio_prompt`, `audit_game_code`, `manage_project_memory`.

> Memória em produção na Vercel é efêmera (`/tmp`). Para persistência, rode o backend local (`npm start`) e aponte o `.mcp.json` para `http://localhost:3000/mcp`.

MIT.
