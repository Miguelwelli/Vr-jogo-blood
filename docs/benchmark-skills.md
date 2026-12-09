# Benchmark — plugins/skills de criação de jogos no GitHub (dez/2026)

Levantamento feito com `gh api search/repositories` + leitura dos arquivos reais (clones rasos) e comparação com o GameForge Cortex v1. O resultado deste relatório é o **plugin v2.0.0**, já publicado.

## O que existe hoje no mercado

| Repositório | Estrelas | O que é | Padrões que valem a pena |
| --- | --- | --- | --- |
| [`gamedev-skills/awesome-gamedev-agent-skills`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | ~14.1k | Coleção de 79 `SKILL.md` + um `router/SKILL.md` | Roteador que detecta engine → tabela de skills → "conjunto mínimo" → ordem de composição; `evals/triggers.json` com casos `should` / `near-miss` e ids anotados "AMBIGUOUS"; `scripts/validate-skills.py` impondo frontmatter só `name`+`description`, `MAX_DESCRIPTION=1024`, `MAX_LINES=500`, exigência de "Not for" na descrição e heading `## Gotchas` |
| [`MRCalderon3D/everything-game-dev-code`](https://github.com/MRCalderon3D/everything-game-dev-code) | ~118 | 244 MB, 42 agentes / 51 comandos / 86 skills, espelhados em `.claude`, `.codex` e `.cursor` | Cobertura multi-engine e multi-IDE; contraponto útil: volume sem roteamento vira contexto desperdiçado |
| [`AlterLab-IEU/AlterLab_GameForge`](https://github.com/AlterLab-IEU/AlterLab_GameForge) | ~65 | 11 subagentes de estúdio (`agents/*.md`), 41 skills, `hooks/` de sessão, `genre-packs/` | Separação papel (agente) × procedimento (skill); hooks `session-start`/`session-end` para estado; genre-packs como camada opcional |
| [`ultiomusic/gamedev-skill`](https://github.com/ultiomusic/gamedev-skill) | ~2 | 1 SKILL.md coordenador + 4 briefs especialistas | Tabelas "starting values and traps" (valor inicial + armadilha em cada linha) e `<10 KB` por SKILL.md — o melhor padrão de *tuning* do grupo |
| `Coding-Solo/godot-mcp` · `IvanMurzak/Unity-MCP` | 7.0k · 4.8k | MCPs de engine | O valor percebido está em *executar* dentro da engine, não em descrever: por isso os scripts precisam ser reais |

## Diagnóstico do nosso v1

Um `SKILL.md` de 6,7 KB que tentava ser roteador, GDD, juice e auditoria ao mesmo tempo; 4 comandos; sem scripts (o Claude precisava aceitar nosso diagnóstico na fé); sem medição de trigger. Comparecia como "enciclopédia", não como estúdio.

## O que adotamos (e de quem)

| Decisão | Origem | Como ficou no v2 |
| --- | --- | --- |
| Roteador + skills focadas | awesome-gamedev-agent-skills | `gameforge-cortex` virou **router** (fingerprint de engine → tabela de skills → conjunto mínimo → ordem); 4 skills especialistas, cada uma ≤ 500 linhas |
| Descrição que dispara, com exclusão | validator do repo de 14k★ | Toda `description` tem gatilho ("Use quando…") **e** "Não use para…"; o validador obriga os dois |
| Frontmatter enxuto | idem | Só `name` + `description`; validador recusa campos extras e nomes fora de kebab-case |
| Progressive disclosure | idem | 8 referências + 3 templates + 3 scripts fora do `SKILL.md`; validador avisa quando um arquivo de `references/` não é citado |
| **Evals de trigger** | `evals/triggers.json` do repo de 14k★ | 13 casos (10 `should`, 2 `near-miss`, 1 `none`) + runner determinístico sem rede: **13/13 (100 %)** |
| Scripts que provam o diagnóstico | `godot-mcp` / `Unity-MCP` (a lição é "ferramenta > prosa") | `engine-detect.js`, `tuning-audit.js` (valida v²/2g, janelas de coyote/jump-buffer, TTK) e `audit.js` (nota S–D com 12 detectores) |
| "Starting values and traps" | ultiomusic | `tuning-tables.md` e `engine-rules.md` em formato **sintoma → causa → correção**, com número inicial em cada linha |
| Diagnóstico de game feel antes do código | ultiomusic | `game-feel-juice` abre com triagem do sintoma ("sem peso", "flutuante", "murcho") antes de receitar tiers |
| Agente × skill, hooks de sessão | AlterLab_GameForge | Sem hooks (nosso ambiente é plugin + MCP), mas adotamos o **estado travado**: comando `/memory` + `session-brief.md` |
| Pooling/anti-espaguete como disciplina própria | AlterLab + our own audit | `game-architecture` separada, com contratos de módulo e dono de estado |
| Cobertura multi-engine | everything-game-dev-code | 6 engines no roteador (three.js/WebXR, 2D canvas, Unity, Godot 4, Unreal 5, Roblox) — mas **sob demanda**, não carregadas de uma vez |

## O que rejeitamos de propósito

- **244 MB de skills clonadas**: sem roteamento, o modelo lê o que não precisa. Mantivemos ~31 KB de `SKILL.md`.
- **Hooks de ciclo de sessão**: dependem de runtime de CLI que o upload no claude.ai não executa; o efeito foi obtido com `/memory` + template.
- **Espelhar em `.codex`/`.cursor`**: duplicação sem ganho — o mesmo conteúdo já é servido como prompt compilado e como MCP.
- **Marketplace.json próprio**: sem distribuição real de terceiros, viraria arquivo morto.

## Antes × depois

| Métrica | v1.0.0 | v2.0.0 |
| --- | --- | --- |
| Skills | 1 (monolítica) | 5 (router + 4 especialistas) |
| Comandos | 4 | 5 (`+ /memory`) |
| Referências / templates | 5 / 0 | 8 / 3 |
| Scripts executáveis | 0 | 3 (engine, física, auditoria) |
| Evals de trigger | 0 | 13 (100 %) |
| Maior SKILL.md | 172 linhas | 153 linhas (todas < 500) |
| ZIP | 36.277 B | 97.489 B (conteúdo dobrou, contexto carregado diminui) |
| Validação | manual | `npm run validate` + `npm test` (6 suítes) + eval |

## Conclusão

O diferencial do GameForge Cortex não é ter mais skills que os outros — é ter **o roteador certo, números que se sustentam em script e medição de trigger**. É exatamente o que os repositórios líderes fazem bem, aplicado a um recorte de estúdio (planejar → construir → auditar → dar feel → organizar) em vez de uma enciclopédia de engines.
