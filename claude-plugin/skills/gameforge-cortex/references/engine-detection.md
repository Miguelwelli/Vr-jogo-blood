# Detecção de engine e versão

## Ordem de confiança

1. Arquivo de projeto exclusivo da engine (`project.godot`, `*.uproject`, `ProjectSettings/ProjectVersion.txt`, `*.rbxlx`, `default.project.json`).
2. Dependência declarada (`package.json`, `go.mod`, `Cargo.toml`, `*.csproj` com `Unity`).
3. Código-fonte com chamadas exclusivas (`extends CharacterBody2D`, `MonoBehaviour`, `love.`, `import pygame`).
4. Texto do usuário ("quero na Godot") — vale, mas confirme contra o projeto se ele existir.
5. Nenhum sinal → projeto novo: escolha pelo gênero + plataforma e justifique.

## Desambiguações comuns

| Ambiguidade | Como decidir |
| --- | --- |
| Godot 3 vs 4 | `config/features` no `project.godot`; `KinematicBody2D` = 3.x, `CharacterBody2D` = 4.x |
| Unity 2D vs 3D | presença de `Tilemap`/`Physics2D` vs `Rigidbody` 3D; não é "engine diferente", muda só o kit de física |
| three.js como site vs jogo | existe loop (`setAnimationLoop`/`requestAnimationFrame`) + input + câmera de jogo |
| Phaser vs PixiJS | `phaser` traz física/input/cena; `pixi.js` é só renderização |
| Roblox com Rojo vs Studio puro | `default.project.json` = Rojo (arquivos `.luau` no disco); senão, scripts vivem no place |
| Monorepo com vários jogos | detectar pelo diretório do projeto alvo, não pela raiz do monorepo |

## Leitura de versão (obrigatória antes de escolher API)

| Engine | Onde ler |
| --- | --- |
| Godot | `project.godot` → `config/features=PackedStringArray("4.x", ...)` |
| Unity | `ProjectSettings/ProjectVersion.txt` → `m_EditorVersion` |
| Unreal | `*.uproject` → `"EngineAssociation": "5.4"` |
| three.js | `package.json` → `dependencies.three` |
| Phaser | `package.json` → `dependencies.phaser` |
| Bevy | `Cargo.toml` → `bevy = "0.x"` |
| Roblox | `rokit.toml`/`aftman.toml` ou `ROBLOX_VERSION` no CI |

Projeto existente **mantém** a versão travada. Atualizar é tarefa separada, com plano de migração.

## Saída esperada da detecção

```
engine: godot 4.3 (project.godot)
motivo: config/features "4.3" + CharacterBody2D no player
confiança: alta
lacuna: nenhuma
```

Se a confiança for baixa, diga o que falta (ex.: "não encontrei `.uproject`; o projeto está vazio").
