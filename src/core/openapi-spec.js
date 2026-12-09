/**
 * OpenAPI 3.1 Specification para conectar o GameForge Cortex
 * diretamente como GPT Action (ChatGPT Custom GPT) ou Gemini Extension/Tool.
 */

function buildOpenApiSpec(baseUrl = 'http://localhost:3000') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'GameForge Cortex — Senior Game Studio Plugin API',
      version: '1.0.0',
      description: 'API que faz ChatGPT, Gemini e Claude pensarem e tomarem decisões de nível Estúdio Sênior antes de programar jogos (Arquitetura, Física, Game Feel/Juice, Anti-Amnésia e Auditoria de Código).'
    },
    servers: [
      {
        url: baseUrl,
        description: 'Servidor Ativo GameForge Cortex'
      }
    ],
    paths: {
      '/api/architect': {
        post: {
          operationId: 'architectGameBlueprint',
          summary: 'Gera a arquitetura técnica, pilares de Game Design, parâmetros físicos e Vertical Slices de um jogo.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['concept'],
                  properties: {
                    concept: {
                      type: 'string',
                      description: 'Ideia ou mecânica do jogo pedida pelo usuário.'
                    },
                    engineId: {
                      type: 'string',
                      enum: ['auto', 'web_3d_vr', 'web_2d', 'unity', 'godot', 'unreal', 'roblox'],
                      default: 'auto'
                    },
                    genreId: {
                      type: 'string',
                      enum: ['auto', 'action_combat_vr', 'fps_tps_shooter', 'platformer_metroidvania', 'roguelike_survivor', 'strategy_sim_puzzle'],
                      default: 'auto'
                    }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Blueprint de engenharia e game design gerado com sucesso.'
            }
          }
        }
      },
      '/api/compile-prompt': {
        post: {
          operationId: 'compileStudioPrompt',
          summary: 'Compila um pedido simples do usuário em uma Diretiva Completa de Estúdio para ChatGPT, Gemini ou Claude.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['userRequest'],
                  properties: {
                    userRequest: { type: 'string' },
                    targetAI: { type: 'string', enum: ['chatgpt', 'gemini', 'claude', 'universal'], default: 'universal' },
                    engineId: { type: 'string', default: 'auto' },
                    genreId: { type: 'string', default: 'auto' },
                    activeSlice: { type: 'string', enum: ['slice_1_toy', 'slice_2_combat_ai', 'slice_3_progression_polish'], default: 'slice_1_toy' },
                    mode: { type: 'string', enum: ['plan_only', 'architect_and_build', 'extend_feature', 'refactor_fix'], default: 'architect_and_build' },
                    projectId: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Prompt de alta precisão compilado com regras da engine e memória.'
            }
          }
        }
      },
      '/api/audit-code': {
        post: {
          operationId: 'auditGameCode',
          summary: 'Audita o código gerado de um jogo contra anti-padrões de IA e falta de Game Feel.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['code'],
                  properties: {
                    code: { type: 'string', description: 'Código gerado do jogo para auditoria.' },
                    engineId: { type: 'string', default: 'auto' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Relatório de auditoria com nota, falhas detectadas e prompt de reparo.'
            }
          }
        }
      },
      '/api/projects': {
        get: {
          operationId: 'listGameProjects',
          summary: 'Lista os projetos de jogos na Memória Anti-Amnésia do Cortex.',
          responses: {
            '200': { description: 'Lista de projetos com módulos travados e decisões tomadas.' }
          }
        },
        post: {
          operationId: 'createGameProject',
          summary: 'Cria um novo projeto persistente de jogo na Memória Cortex.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'concept'],
                  properties: {
                    name: { type: 'string' },
                    concept: { type: 'string' },
                    engineId: { type: 'string', default: 'auto' },
                    genreId: { type: 'string', default: 'auto' }
                  }
                }
              }
            }
          },
          responses: {
            '201': { description: 'Projeto criado com sucesso.' }
          }
        }
      }
    }
  };
}

module.exports = { buildOpenApiSpec };
