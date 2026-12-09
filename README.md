# 🧠 GameForge Cortex — Plugin Híbrido de Game Design & Engenharia Sênior (ChatGPT, Gemini & Claude)

Quando pedimos para o **ChatGPT**, **Google Gemini** ou **Claude** criarem um jogo, eles normalmente cometem **4 erros clássicos**:
1. **Saem codando sem pensar em Game Design:** não definem Core Loop de 30s, risco/recompensa, telegrafia de inimigos nem números reais de física.
2. **Entregam protótipos rasos e "mortos" (sem Game Feel / Juice):** faltam hitstop, partículas direcionais, screen-shake suave, coyote time, recuo e áudio procedural/espacial.
3. **Código Espaguete & Vícios de Performance:** misturam tudo num arquivo gigante, esquecem `deltaTime` (quebrando em 90Hz VR / 144Hz), alocam objetos dentro do loop de frame ou colocam `// TODO: implementar resto depois`.
4. **Amnésia Progressiva:** na 3ª ou 4ª mensagem, ao pedir uma mecânica nova, eles apagam ou quebram coisas que já funcionavam.

O **GameForge Cortex** resolve todos esses problemas funcionando como um **Córtex de Estúdio Sênior** acoplado às 3 IAs!

---

## 🏗️ Como o Plugin Funciona (Arquitetura Híbrida Completa)

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        GAMEFORGE CORTEX v1.0                               │
├───────────────────────┬──────────────────────────┬─────────────────────────┤
│ 1. EXTENSÃO NAVEGADOR │ 2. SERVIDOR MCP OFICIAL  │ 3. BACKEND API + STUDIO │
│ (Chrome / Edge / MV3) │ (Claude & Gemini Tools)  │ (Node.js / Vercel)      │
│                       │                          │                         │
│ • Botão flutuante em  │ • architect_game_        │ • Painel Web Interativo │
│   chatgpt.com,        │   blueprint              │ • OpenAPI 3.1 p/        │
│   claude.ai e         │ • compile_studio_prompt  │   ChatGPT GPT Actions   │
│   gemini.google.com   │ • audit_game_code        │ • Memória Anti-Amnésia  │
│ • Injeta Arquitetura  │ • manage_project_memory  │ • Auditor de Código     │
│ • Audita blocos de    │                          │ • Download .zip da      │
│   código direto na UI │ (STDIO local + HTTP /mcp)│   Extensão              │
└───────────────────────┴──────────────────────────┴─────────────────────────┘
```

### Engines & Plataformas com Regras Sênior Nativas:
- 🥽 **Web 3D & VR (`Three.js`, `WebXR`, `Babylon.js`)** — `setAnimationLoop`, conforto VR (`PlayerRig`, Snap Turn), Object Pooling zero-GC, hitboxes anatômicas.
- 🕹️ **Web 2D (`HTML5 Canvas`, `Phaser 3`, `PixiJS`)** — Fixed/Clamped timestep, Coyote Time, Jump Buffer, colisão X/Y separada, WebAudio sintetizado.
- 🎲 **Unity (`C#`)** — `ScriptableObjects`, `New Input System`, `ObjectPool<T>`, Event Channels (zero `GameObject.Find` no `Update`).
- 🤖 **Godot 4.x (`GDScript 2.0 Tipado`)** — Composição de Nós (`HealthComponent`, `HitboxComponent`) e regra *"Call Down, Signal Up"*.
- 🔥 **Unreal Engine 5 (`C++ / Blueprints`)** — `ActorComponents`, `Enhanced Input`, `PrimaryDataAssets`, controle estrito de Tick.
- 🧱 **Roblox Studio (`Luau --!strict`)** — Arquitetura Server-Authoritative (anti-exploit) com predição visual no cliente + limpeza `Trove`.

---

## 🌍 Instância Já Publicada (Produção na Vercel)

| Recurso | URL |
| --- | --- |
| 🎛️ Estúdio Web | https://gameforge-cortex.vercel.app |
| 🩺 Health Check | https://gameforge-cortex.vercel.app/api/health |
| 📘 OpenAPI 3.1 (ChatGPT Actions) | https://gameforge-cortex.vercel.app/openapi.json |
| 🧠 MCP HTTP (JSON-RPC 2.0) | https://gameforge-cortex.vercel.app/mcp |
| 🧠 Plugin do Claude (.zip) | https://gameforge-cortex.vercel.app/api/claude-plugin.zip |
| 📋 Validação/stats do Plugin do Claude | https://gameforge-cortex.vercel.app/api/claude-plugin-info |
| 📦 Download da Extensão (.zip) | https://gameforge-cortex.vercel.app/api/extension.zip |
| ✅ Auto-teste ponta a ponta | https://gameforge-cortex.vercel.app/api/self-test |
| 🔎 Diagnóstico de runtime | https://gameforge-cortex.vercel.app/api/self-check |

> ⚠️ **Memória de projetos em produção:** na Vercel o filesystem é efêmero, então a memória anti-amnésia grava em `/tmp` por instância (inclusive as ferramentas MCP `manage_project_memory`). Para persistência durável entre sessões, rode o servidor localmente (`npm start`) ou conecte um banco externo. As respostas de arquitetura, prompts e auditoria são 100% stateless e funcionam perfeitamente na nuvem.

---

## 🚀 Como Rodar Agora

```bash
# Subir o Estúdio Web + API + MCP HTTP + OpenAPI (zero dependências externas!)
npm start

# Rodar a suíte de validação automatizada
npm test

# Gerar os pacotes .zip (Extensão Chrome/Edge e Plugin do Claude) via terminal
npm run pack:extension
npm run pack:claude      # ou: npm run pack:all
```

Acesse **`http://localhost:3000`** (local) ou **https://gameforge-cortex.vercel.app** (produção) para usar o **Estúdio Web**, baixar a extensão `.zip` e testar o **Auditor de Código**.

---

## 🧠 Instalar como Plugin oficial do Claude (recomendado)

Plugin v2.0 em `claude-plugin/`: **roteador por engine + 4 skills especialistas + 3 scripts executáveis + 5 comandos + MCP remoto**, empacotado em `.zip` pronto para upload.

```
gameforge-cortex-claude-plugin.zip
├── .claude-plugin/plugin.json       # manifesto (5 skills, 5 comandos, MCP)
├── .mcp.json                        # MCP remoto
├── skills/
│   ├── gameforge-cortex/            # ROTEADOR: fingerprint de engine + despacho
│   │   ├── references/              # engine-rules (sintoma→causa→correção), detecção, gêneros
│   │   ├── scripts/engine-detect.js # detecta engine + versão de qualquer projeto
│   │   └── assets/session-brief.md  # template de memória
│   ├── game-design-plan/            # GDD técnico + tuning-audit.js (valida v²/2g, janelas, TTK)
│   ├── game-feel-juice/             # tiers de juice, hitstop, trauma², acessibilidade
│   ├── game-code-audit/             # audit.js: nota S/A/B/C/D + 12 detectores
│   └── game-architecture/           # dono de estado, contratos, pooling, memória
├── commands/                        # /plan /build /audit /juice /memory
└── evals/triggers.json              # 13 casos de trigger (should/near-miss/none)
```

**Como instalar**
1. Baixe **[gameforge-cortex-claude-plugin.zip](https://gameforge-cortex.vercel.app/api/claude-plugin.zip)** (ou rode `npm run pack:claude`).
2. No Claude: **Plugins → Adicionar → Enviar um plugin**.
3. Arraste o `.zip`. A skill é ativada automaticamente em pedidos de jogo.
4. Opcional: conector personalizado em `https://gameforge-cortex.vercel.app/mcp` para as ferramentas ao vivo.

**Scripts que provam o diagnóstico** (rodam sem dependências)

```bash
node claude-plugin/skills/gameforge-cortex/scripts/engine-detect.js <projeto>
node claude-plugin/skills/game-design-plan/scripts/tuning-audit.js params.json
node claude-plugin/skills/game-code-audit/scripts/audit.js <arquivo|pasta>
```

**Comandos**

| Comando | Função |
| --- | --- |
| `/gameforge-cortex:plan <ideia>` | GDD técnico sênior com números validados |
| `/gameforge-cortex:build <pedido>` | Vertical Slice completo (arquitetura + juice) |
| `/gameforge-cortex:audit <alvo>` | Nota + falhas + prompt de reparo |
| `/gameforge-cortex:juice <alvo>` | Tiers de feedback e acessibilidade |
| `/gameforge-cortex:memory <módulo>` | Trava módulos e decisões do projeto |

**Qualidade medida:** `npm run validate` (frontmatter, links, ZIP) + `npm run eval:triggers` (13 casos, 100 % de acerto) + `npm test` (6 suítes).

---

## 🔌 Como Conectar nos 3 Modelos

### 1. Extensão Chrome / Edge / Brave (Funciona no ChatGPT, Gemini e Claude ao mesmo tempo!)
1. Baixe o `.zip` no topo do painel Web (ou use diretamente a pasta `extension/` deste repositório).
2. Abra `chrome://extensions` no navegador e ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta `extension/`.
4. Abra `chatgpt.com`, `claude.ai` ou `gemini.google.com` e clique no botão flutuante **🎮 Cortex Estúdio** no canto inferior direito!

### 2. Servidor MCP Nativo (Claude Desktop / Claude Code / Gemini CLI / Cursor)
Adicione ao seu `claude_desktop_config.json` ou `~/.gemini/settings.json`:
```json
{
  "mcpServers": {
    "gameforge-cortex": {
      "command": "node",
      "args": ["/CAMINHO/COMPLETO/Vr-jogo-blood/src/mcp/mcp-server.js"]
    }
  }
}
```

### 3. ChatGPT Custom GPT (GPT Actions via OpenAPI)
1. O projeto já está publicado na **Vercel** (configurado com `vercel.json` + builder `@vercel/node` em `api/index.js`).
2. Ao criar/editar um Custom GPT no ChatGPT, vá em **Actions → Import from URL** e informe:
   `https://gameforge-cortex.vercel.app/openapi.json`
