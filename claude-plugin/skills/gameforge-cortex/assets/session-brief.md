# Briefing de sessão — GameForge Cortex

> Cole no topo de uma sessão longa ou grave em `docs/CORTEX-MEMORY.md`. Mantém a IA orientada entre mensagens.

## Projeto
- **Nome:** <jogo>
- **Engine/versão:** <ex.: Godot 4.3 / three.js 0.16x / Unity 6.2>
- **Gênero/playbook:** <ex.: plataforma metroidvania>
- **Slice atual:** <1 Brinquedo | 2 Oposição | 3 Loop>
- **Pergunta do slice:** <ex.: "o dash é gostoso de usar?">

## Módulos travados (não reescrever sem avisar)
| Arquivo | Contrato |
| --- | --- |
| `src/core/Loop.js` | `update(rawDt)` com clamp 0.05 s + `timeScale` de hitstop |
| | |

## Decisões tomadas
- Hitstop 45 ms (leve 35 / pesado 65).
- Dano por zona: cabeça 2.0x, tronco 1.0x, membros 0.75x.
- Pool: 32 partículas, 16 projéteis, 8 inimigos.

## Parâmetros ativos
| Parâmetro | Valor | Unidade |
| --- | ---: | --- |
| | | |

## Verificado
- [ ] Movimento igual em 60 e 144 Hz
- [ ] Acerto dispara hitstop + partícula + som
- [ ] Nenhum `// TODO` no slice

## Próximo passo
1. ...
2. ...
