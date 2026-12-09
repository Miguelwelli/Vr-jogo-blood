# GameForge Cortex — Plugin para Claude

Plugin oficial (Skills + Comandos + MCP remoto) que faz o Claude trabalhar como **Diretor de Game Design + Arquiteto Principal de Engine** em vez de gerar protótipos rasos, mudos e espaguetizados.

## O que vem dentro

```
.claude-plugin/plugin.json      # manifesto do plugin
skills/gameforge-cortex/
  SKILL.md                      # protocolo de estúdio sênior (o cérebro)
  references/engines.md         # regras por engine (WebXR, 2D, Unity, Godot 4, UE5, Roblox)
  references/genres.md          # 5 playbooks de gênero + juice obrigatório
  references/tuning-tables.md   # números reais de física, câmera e input
  references/audit-checklist.md # auditoria de código gerado por IA
commands/plan.md                # /plan  → GDD técnico sem código
commands/build.md               # /build → Vertical Slice completo e jogável
commands/audit.md               # /audit → nota + falhas + prompt de reparo
commands/juice.md               # /juice → passe de Game Feel com patches
.mcp.json                       # MCP remoto (ferramentas ao vivo do Cortex)
```

## Instalação

### claude.ai (web/app)
1. **Plugins → Adicionar → Enviar um plugin**
2. Arraste o arquivo `gameforge-cortex-claude-plugin.zip`
3. Pronto — a Skill ativa automaticamente em qualquer pedido de jogo.

### Claude Code
```bash
claude plugin install /caminho/para/gameforge-cortex-claude-plugin.zip
```
Ou copie a pasta deste plugin para `~/.claude/plugins/gameforge-cortex/`.

## Comandos disponíveis

| Comando | Para quê |
| --- | --- |
| `/gameforge-cortex:plan <ideia>` | GDD técnico sênior (pilares, números, arquitetura, slices) sem código |
| `/gameforge-cortex:build <pedido>` | Vertical Slice completo, com física calibrada e juice |
| `/gameforge-cortex:audit <código>` | Nota 0–100, falhas e prompt de reparo cirúrgico |
| `/gameforge-cortex:juice <alvo>` | Orçamento e patches de Game Feel (hitstop, shake, partículas, áudio) |

## MCP remoto (opcional, mas recomendado)

O `.mcp.json` aponta para o servidor do Cortex:

```
https://gameforge-cortex.vercel.app/mcp
```

Ferramentas expostas: `architect_game_blueprint`, `compile_studio_prompt`, `audit_game_code`, `manage_project_memory`.

Se preferir adicionar como **conector personalizado** no claude.ai, use essa mesma URL.

> A memória de projetos em produção na Vercel é efêmera (`/tmp`); para persistência durável rode o backend localmente com `npm start` (porta 3000) e aponte o `.mcp.json` para `http://localhost:3000/mcp`.

## Funciona também com ChatGPT e Gemini

O mesmo servidor publica um `openapi.json` (ChatGPT Actions) e uma extensão de navegador para Chrome/Edge:
**https://gameforge-cortex.vercel.app**

Licença MIT.
