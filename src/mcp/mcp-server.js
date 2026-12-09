/**
 * GameForge Cortex — Servidor MCP (Model Context Protocol) Oficial
 * Suporta:
 *  1) STDIO local (`node src/mcp/mcp-server.js`) para Claude Desktop / Claude Code / Gemini CLI / Cursor
 *  2) JSON-RPC HTTP (`handleMcpJsonRpc`) integrado ao `server.js` para conexões remotas (ex: Vercel / HTTP MCP)
 */

const {
  ENGINES,
  GENRE_PLAYBOOKS,
  buildArchitectureBlueprint,
  compilePromptForModel,
  reviewGeneratedGameCode,
  listProjects,
  createProject,
  updateProjectMemory
} = require('../core/cortex-engine');

const MCP_SERVER_INFO = {
  name: 'gameforge-cortex-mcp',
  version: '1.0.0'
};

const MCP_TOOLS = [
  {
    name: 'architect_game_blueprint',
    description: 'OBRIGATÓRIO ANTES DE CRIAR QUALQUER JOGO: Gera a Arquitetura Sênior completa do jogo (Pilares, Core Loop de 30s, Parâmetros Físicos Calibrados, Regras Inegociáveis da Engine, Orçamento de Game Feel/Juice e divisão em 3 Vertical Slices) para Unity, Godot, Unreal, Roblox, Web 3D/VR (Three.js/WebXR) ou Web 2D.',
    inputSchema: {
      type: 'object',
      properties: {
        concept: {
          type: 'string',
          description: 'Descrição da ideia ou pedido de jogo do usuário.'
        },
        engineId: {
          type: 'string',
          enum: ['auto', 'web_3d_vr', 'web_2d', 'unity', 'godot', 'unreal', 'roblox'],
          description: 'Engine alvo (use "auto" para o Cortex detectar a melhor).'
        },
        genreId: {
          type: 'string',
          enum: ['auto', 'action_combat_vr', 'fps_tps_shooter', 'platformer_metroidvania', 'roguelike_survivor', 'strategy_sim_puzzle'],
          description: 'Playbook de gênero do jogo.'
        }
      },
      required: ['concept']
    }
  },
  {
    name: 'compile_studio_prompt',
    description: 'Transforma um pedido curto de jogo em uma Especificação de Diretor de Jogo otimizada para Claude, ChatGPT ou Gemini, injetando memória dos módulos já travados para nunca quebrar código anterior.',
    inputSchema: {
      type: 'object',
      properties: {
        userRequest: { type: 'string', description: 'O pedido atual do usuário.' },
        targetAI: { type: 'string', enum: ['claude', 'chatgpt', 'gemini', 'universal'] },
        engineId: { type: 'string', enum: ['auto', 'web_3d_vr', 'web_2d', 'unity', 'godot', 'unreal', 'roblox'] },
        genreId: { type: 'string', enum: ['auto', 'action_combat_vr', 'fps_tps_shooter', 'platformer_metroidvania', 'roguelike_survivor', 'strategy_sim_puzzle'] },
        activeSlice: { type: 'string', enum: ['slice_1_toy', 'slice_2_combat_ai', 'slice_3_progression_polish'] },
        mode: { type: 'string', enum: ['plan_only', 'architect_and_build', 'extend_feature', 'refactor_fix'] },
        projectId: { type: 'string', description: 'ID opcional do projeto salvo na Memória Cortex.' }
      },
      required: ['userRequest']
    }
  },
  {
    name: 'audit_game_code',
    description: 'Audita o código do jogo para detectar falhas clássicas de IA (falta de deltaTime, GC spikes em loops 3D/VR, GameObject.Find no Update, ausência de Game Feel/áudio, ou comentários // TODO preguiçosos) e retorna nota + instruções cirúrgicas de reparo.',
    inputSchema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Código-fonte gerado para o jogo.' },
        engineId: { type: 'string', enum: ['auto', 'web_3d_vr', 'web_2d', 'unity', 'godot', 'unreal', 'roblox'] },
        concept: { type: 'string', description: 'Contexto opcional do jogo.' }
      },
      required: ['code']
    }
  },
  {
    name: 'manage_project_memory',
    description: 'Gerencia a Memória Anti-Amnésia do jogo: cria projeto, lista projetos ou trava módulos prontos e decisões arquiteturais para que a IA não esqueça nem quebre sistemas nas próximas mensagens.',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'create', 'lock_module', 'log_decision'],
          description: 'Ação na memória do projeto.'
        },
        projectId: { type: 'string', description: 'ID do projeto (para lock_module ou log_decision).' },
        name: { type: 'string', description: 'Nome do projeto (para create) ou nome do arquivo/módulo (para lock_module).' },
        concept: { type: 'string', description: 'Conceito do jogo (para create) ou resumo do módulo/decisão.' },
        engineId: { type: 'string' },
        topic: { type: 'string', description: 'Tópico da decisão técnica/design.' },
        decision: { type: 'string', description: 'Decisão tomada.' }
      },
      required: ['action']
    }
  }
];

async function executeMcpTool(name, args = {}) {
  switch (name) {
    case 'architect_game_blueprint': {
      const bp = buildArchitectureBlueprint(args);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(bp, null, 2)
          }
        ]
      };
    }

    case 'compile_studio_prompt': {
      const compiled = compilePromptForModel(args);
      return {
        content: [
          {
            type: 'text',
            text: compiled.compiledPrompt
          }
        ]
      };
    }

    case 'audit_game_code': {
      const report = reviewGeneratedGameCode(args);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(report, null, 2)
          }
        ]
      };
    }

    case 'manage_project_memory': {
      const { action } = args;
      if (action === 'list') {
        return { content: [{ type: 'text', text: JSON.stringify(listProjects(), null, 2) }] };
      }
      if (action === 'create') {
        const created = createProject({
          name: args.name || 'Novo Projeto de Jogo',
          concept: args.concept || '',
          engineId: args.engineId || 'auto'
        });
        return { content: [{ type: 'text', text: JSON.stringify(created, null, 2) }] };
      }
      if (action === 'lock_module') {
        const updated = updateProjectMemory(args.projectId, {
          lockModule: { name: args.name, summary: args.concept }
        });
        return { content: [{ type: 'text', text: JSON.stringify(updated || { error: 'Projeto não encontrado' }, null, 2) }] };
      }
      if (action === 'log_decision') {
        const updated = updateProjectMemory(args.projectId, {
          addDecision: { topic: args.topic || 'Decisão', decision: args.decision || args.concept || '' }
        });
        return { content: [{ type: 'text', text: JSON.stringify(updated || { error: 'Projeto não encontrado' }, null, 2) }] };
      }
      throw new Error(`Ação desconhecida em manage_project_memory: ${action}`);
    }

    default:
      throw new Error(`Ferramenta MCP não reconhecida: ${name}`);
  }
}

async function handleMcpJsonRpc(rpcRequest) {
  if (!rpcRequest || typeof rpcRequest !== 'object') {
    return {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32600, message: 'Invalid JSON-RPC Request' }
    };
  }

  const { id, method, params } = rpcRequest;

  // Notificações sem ID não exigem resposta
  if (method === 'notifications/initialized') {
    return null;
  }

  try {
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: {},
            resources: {}
          },
          serverInfo: MCP_SERVER_INFO
        }
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS
        }
      };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const toolResult = await executeMcpTool(toolName, toolArgs);
      return {
        jsonrpc: '2.0',
        id,
        result: toolResult
      };
    }

    if (method === 'resources/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: [
            {
              uri: 'cortex://knowledge/engines',
              name: 'Regras Sênior de Engines (WebXR/Three.js, Unity, Godot, Unreal, Roblox, 2D)',
              mimeType: 'application/json'
            },
            {
              uri: 'cortex://knowledge/genres',
              name: 'Playbooks de Gênero & Game Feel Obrigatório',
              mimeType: 'application/json'
            }
          ]
        }
      };
    }

    if (method === 'resources/read') {
      const uri = params?.uri;
      const data = uri === 'cortex://knowledge/genres' ? GENRE_PLAYBOOKS : ENGINES;
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(data, null, 2)
            }
          ]
        }
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32000, message: err.message || 'Erro interno no MCP GameForge Cortex' }
    };
  }
}

// Modo STDIO caso executado diretamente via linha de comando (Claude Desktop / Gemini CLI / Cursor)
if (require.main === module) {
  let buffer = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', async (chunk) => {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const msg = JSON.parse(trimmed);
        const res = await handleMcpJsonRpc(msg);
        if (res) {
          process.stdout.write(JSON.stringify(res) + '\n');
        }
      } catch (e) {
        process.stdout.write(
          JSON.stringify({
            jsonrpc: '2.0',
            id: null,
            error: { code: -32700, message: 'Parse error: ' + e.message }
          }) + '\n'
        );
      }
    }
  });
}

module.exports = {
  MCP_SERVER_INFO,
  MCP_TOOLS,
  handleMcpJsonRpc
};
