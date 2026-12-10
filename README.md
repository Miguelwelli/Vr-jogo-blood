# AURORA ROYALE — Sandbox Mobile de Construção e Combate

![Godot](https://img.shields.io/badge/Godot-4.3-478CBF?logo=godotengine&logoColor=white)
![GDScript](https://img.shields.io/badge/GDScript-100%25-355570)
![Platform](https://img.shields.io/badge/Android%20%7C%20iOS%20%7C%20Desktop-mobile%20first-38e8c0)

Protótipo jogável de **Battle Royale mobile** feito em **Godot 4.3 (GDScript)**,
renderer **Compatibility**, com construção modular em tempo real, combate em
terceira pessoa, controles touchscreen/gamepad e arte low-poly **100% procedural**
(nenhum modelo ou textura externos — o projeto inteiro tem poucos MB e abre
direto no Godot).

Ao iniciar, o jogador já nasce no mapa: não há menu inicial.

---

## 1. Como abrir e jogar

1. Instale o **Godot 4.3** (ou 4.x compatível) — versão *standard*, não é necessário .NET.
2. Extraia o ZIP e abra `project.godot` no Godot.
3. Execute o projeto (`F5`). O `main_scene` está configurado em `scenes/main.tscn`.

### Controles desktop (para testar rápido)

| Ação | Tecla / Mouse |
|------|---------------|
| Mover | `W A S D` / setas |
| Câmera | Mouse (clique para capturar) |
| Pular | `Espaço` |
| Correr/sprint | `Shift` |
| Agachar | `Ctrl` / `C` |
| Atirar / mirar | Botão esquerdo / direito |
| Recarregar | `R` |
| Trocar arma | `Tab` |
| Modo construção | `B` |
| Selecionar peça | `Z` parede · `X` piso · `V` rampa · `N` telhado |
| Rotacionar peça | `T` |
| Confirmar construção | `Enter` |
| Remover peça (na mira) | `X` com modo construção ativo |
| Inventário | `1` … `5` |
| Pausa / configurações | `Esc` |

> No modo construção os botões touch (parede/piso/rampa/telhado/rotacionar/confirmar)
> aparecem acima do hotbar, exatamente como no mobile.

---

## 2. O que está implementado (e verificado)

| Sistema | Estado | Detalhes |
|---|---|---|
| **Movimentação 3ª pessoa** | ✅ | walk / run / sprint / crouch, aceleração e desaceleração separadas de solo/ar, coyote time, jump buffer, pulo de altura variável, controle aéreo, gravidade com multiplicador de queda, aterrissagem com impacto, detecção de chão (raycast do `CharacterBody3D`), colisão funcional. |
| **Animação procedural** | ✅ | Rig humanoide hierárquico (sem skinning, barato em mobile) com idle, caminhada, corrida, sprint, pulo, queda, aterrissagem, agachamento, mira, disparo, recarga e construção. O ciclo de passos é dirigido pela **velocidade real** (sem deslizar) e as transições usam lerps limitados por tempo. |
| **Câmera** | ✅ | SpringArm com colisão, yaw/pitch com limites, sensibilidade por dispositivo, zoom/ombro na mira, FOV dinâmico em sprint e controle de trauma (shake). |
| **Construção modular** | ✅ | Parede, piso, rampa e telhado em grade de 2 m; ghost holográfico com shader de scanline (verde = válido, vermelho = inválido); rotação em 90°; edição (substituir peça); remoção pela mira; construção em alturas diferentes; colisão trimesh idêntica ao visual (dá para subir em rampas e andar sobre pisos); colocar e segurar para construir em sequência; `costs_enabled` + `material_currency` prontos para materiais. |
| **Combate** | ✅ | 7 armas originais com personalidade própria (auto, semi, rajada, pump), hitscan com dispersão, bloom, penalidade de movimento, recoil por arma, recarga com timer, munição por arma, headshot com multiplicador, hit marker, tracers leves, muzzle flash, impactos, vibração e sons procedurais. |
| **Inventário** | ✅ | 5 slots com troca rápida, seleção por tecla, botão, hotbar touch e gatilhos do gamepad. |
| **Mapa** | ✅ | Ilha 420 m com colinas, planaltos, praia, floresta instanciada, vila habitável (casas com porta e interior), torre com rampas em espiral, fábrica com passarela, ruínas, pontes, oceano com shader e ring de tempestade que encolhe. O player nasce dentro do mapa. |
| **Alvos de treino** | ✅ | Stand de tiro com 5 alvos + divisórias de cobertura; alvos têm hitbox de cabeça, morrem, contam para MatchState e respawnam. |
| **Mobile / touch** | ✅ | Joystick virtual flutuante, área de câmera multitoque no lado direito, 8 botões de ação com ícones vetoriais, hotbar, paleta de construção, layout responsivo (escala por lado curto), opção canhota e escala de UI. Sem sobreposição: o layout é recalculado por resolução. |
| **Gamepad** | ✅ | Mapeamento completo (sticks, gatilhos, ombros, face, dpad), detecção de conexão/desconexão e troca de modo de entrada automática. |
| **Otimização** | ✅ | Compatibility renderer, materiais com vertex color + `SHADING_MODE_PER_VERTEX` em touch, MultiMesh para vegetação com chunks de distância, meshes fundidos para a vila, sombras configuráveis, 3 presets gráficos (Baixa/Média/Alta), limitador de FPS, `PerformanceMonitor` com downgrade adaptativo, object pooling de vozes de áudio e tracers. |
| **Persistência** | ✅ | Configurações salvas em `user://settings.cfg`. |

### Fora do escopo desta versão (por pedido)
Multiplayer online, battle royale completo, loja, passe, contas, lobby, cosméticos e monetização.

---

## 3. Estrutura do projeto

```
res://
├── project.godot                # Compatibility, autoloads, layers, input
├── export_presets.cfg           # presets Android / iOS / Web / Linux
├── scenes/
│   ├── main.tscn                # cena inicial (mundo + pause, sem menus)
│   ├── world/world.tscn
│   ├── player/player.tscn
│   ├── building/built_structure.tscn
│   ├── targets/training_target.tscn
│   └── ui/pause_menu.tscn
├── scripts/
│   ├── main.gd
│   ├── autoload/                # input_bindings, game_settings, performance_monitor,
│   │                            # haptics, sfx, match_state
│   ├── player/player_controller.gd
│   ├── camera/third_person_camera.gd
│   ├── combat/                  # weapon_data, weapon_database, weapon_model,
│   │                            # weapon_holder, training_target
│   ├── building/                # structure_library, built_structure, building_grid,
│   │                            # building_system
│   ├── inventory/weapon_inventory.gd
│   ├── mobile/                  # touch_button, virtual_joystick, touch_look_area
│   ├── ui/                      # hud, hotbar, build_palette, crosshair, compass,
│   │                            # vitals, weapon_card, objective_panel, pause_menu
│   ├── world/                   # terrain_generator, scenery_builder, prop_library,
│   │                            # building_blockouts, world_environment, world
│   ├── optimization/distance_streamer.gd
│   └── util/                    # lowpoly_mesh, mesh_batcher, humanoid_rig
├── assets/
│   ├── materials/world_environment.tres
│   ├── ui/{theme.tres, icon.svg}
│   └── sounds/default_bus_layout.tres
├── tests/                      # 3 suítes automáticas headless (+ cenas .tscn)
├── tools/{check.sh, test.sh, package.sh}
└── docs/
```

Tudo é construído por código **na inicialização** (terreno, props, casas, armas,
personagem, sons). Isso mantém o pacote minúsculo e permite mudar o mapa sem
reimportar assets — a arquitetura é modular: cada sistema é uma cena/script
independente ligado em `world.gd`.

---

## 4. Testes

Quatro suítes headless (não precisam de GPU, rodam em CI e no próprio celular
via ADB) — **176 verificações, todas passando**. Todas instanciam **o jogo real**,
não mocks:

```bash
# roda todas as suítes (exit code != 0 se alguma falhar)
GODOT=/caminho/para/godot ./tools/test.sh

# ou individualmente
godot --headless --path . res://tests/smoke_test.tscn    # 86 checks
godot --headless --path . res://tests/input_test.tscn    # 37 checks
godot --headless --path . res://tests/layout_test.tscn   # 30 checks
godot --headless --path . res://tests/gameplay_test.tscn # 23 checks
```

| Suíte | Cobre |
| --- | --- |
| `smoke_test` | terreno/colisão do heightfield, spawn, movimento+sprint+pulo+controle aéreo, câmera (limites, mira e alinhamento do crosshair no alvo), 7 armas (mesh e disparo em todos os modos), dano hitscan **e headshot pela Area3D**, recarga, inventário de 5 slots, colocação/remoção das 4 estruturas com colisão, escalada de rampa pelo próprio jogador, morte/respawn de alvos, `MatchState`. |
| `input_test` | todas as 29 ações existem; cobertura de teclado e o esquema completo de gamepad (sticks, gatilhos, ombros, face, d-pad); eixos normalizados com deadzone; troca automática touch <-> gamepad. |
| `layout_test` | o HUD real em 5 proporções de tela (16:9, 19.5:9, 20:9, 4:3 tablet): todo alvo de toque dentro da tela, >= 40 px, **zero sobreposição**, área de câmera livre do joystick e hotbar dentro da tela. |
| `gameplay_test` | integração ponta a ponta pelos **mesmos caminhos da UI**: seleção de slot na hotbar, botão de construção (entrar/sair), 4 peças na paleta, confirmar/rotacionar/apagar, joystick movendo o jogador, botões de sprint/pulo/atirar/recarregar/trocar arma. |

Cada suíte imprime `*_TEST_RESULT: PASS|FAIL` e sai com código 0/1.

### Lint / sintaxe

```bash
./tools/check.sh      # gdparse + gdlint em todos os scripts
```

---

## 5. Gerar o ZIP de entrega

```bash
./tools/package.sh    # -> dist/AuroraRoyale-Godot.zip
```

O ZIP contém só fontes (sem `.godot/`, caches ou binários): extraia e abra a
pasta com o Godot 4.3 (*Import → project.godot → Play*).

> **Por que as entradas de diretório importam.** O instalador do Godot
> (`editor/project_manager/project_dialog.cpp`) cria pastas com `make_dir()`
> **só para entradas que terminam em `/`** e, para arquivos, abre direto — ele
> nunca cria o diretório-pai de um arquivo. Um ZIP gerado como lista de nomes
> (`zip -@`) não tem essas entradas, então todo arquivo em subpasta falha com
> *"Os arquivos a seguir falharam ao serem extraídos do pacote"*. Por isso o
> `tools/package.sh` usa `zip -r` (que grava os diretórios) e valida o resultado.

Verificação do pacote (roda também no `tools/test.sh`):

```bash
python3 tools/verify_zip.py dist/AuroraRoyale-Godot.zip
```

O script replica o laço de extração do Godot 4.3 arquivo por arquivo, sem
`mkdir -p`, e falha se qualquer entrada não puder ser escrita.

---

## 6. Exportar para Android

1. No Godot: *Editor → Manage Export Templates → Download* (templates 4.3).
2. *Project → Install Android Build Template* (requer Android SDK + JDK, configurados em
   *Editor Settings → Export → Android*).
3. *Project → Export → Android* com o preset já incluído (`export_presets.cfg`):
   - pacote: `com.aurorastudio.auroraroyale`
   - arquiteturas: `arm64-v8a` e `armeabi-v7a` (aparelhos modestos)
   - permissões: vibração/wake lock
   - tela imersiva; orientação paisagem.
4. iOS: preset incluído (requer macOS + Xcode para assinar).
5. Web/Linux: presets incluídos para testes rápidos.

### Recomendações para celulares de entrada
- Preset **Baixa** (padrão em mobile): sem sombras, render distance 110 m, 30 FPS,
  shader per-vertex, props reduzidos — o alvo é 30 FPS estáveis.
- O `PerformanceMonitor` derruba a qualidade sozinho se o frame time ficar 18% acima
  do alvo por 90 frames.
- **Média/Alta** habilitam sombras, mais distância e grama para aparelhos melhores.

---

## 7. Arquitetura e extensão

- **Autoloads** são serviços globais enxutos: `InputBindings` (ações + camada touch),
  `GameSettings` (persistência/presets), `PerformanceMonitor`, `Haptics`, `Sfx`
  (síntese procedural), `MatchState` (vida/escudo/storm/desafios).
- **Sistemas desacoplados**: o HUD conversa com `WeaponHolder`/`BuildingSystem` via
  sinais; o `PlayerController` lê somente `InputBindings`, então qualquer novo
  dispositivo (ex.: teclado virtual) só precisa alimentar as mesmas ações.
- **Construção**: `StructureLibrary` descreve geometria e faces de colisão; adicionar
  uma peça nova = adicionar um `_build_*` e um item no enum. `BuildingSystem` cuida de
  snapping, validação, ghost, rotação, edição, remoção e custos.
- **Armas**: `WeaponData` é um `Resource`; `WeaponDatabase` cria as instâncias e
  `WeaponModel` gera o visual procedural. Novas armas = uma entrada na database.
- **Mundo**: `TerrainGenerator.sample_height()` é a única fonte de verdade de altura,
  usada por props, spawn e build. `BuildingBlockouts` registra planaltos antes de
  reconstruir o terreno.

### Próximos passos sugeridos
1. Materiais de construção com coleta (madeira/pedra/metal) — os hooks já existem.
2. IA de bots treinados nos alvos; dano de tempestade por zona.
3. Substituir a grama/props por GLTF otimizado quando houver arte final (o sistema de
   instancing já está pronto).
4. Networking: `MatchState` e o combate já são centralizados, facilitando replicação.

---

## 8. Créditos

Projeto original criado para este repositório. Sem recursos visuais ou sonoros de
terceiros: todos os meshes, materiais, shaders e sons são gerados por código.
A composição da interface de construção holográfica foi inspirada em jogos de
construção do gênero, sem reproduzir assets protegidos.
