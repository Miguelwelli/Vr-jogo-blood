# Guila Tag 🦍

Pega-pega de gorilas inspirado em **Gorilla Tag**, adaptado para **celular** com **Godot 4** (GDScript).

Um gorila é o **LAVA MONKEY** (laranja e mais rápido). Se ele encostar em você, você vira lava também e passa a caçar os outros. O **último sobrevivente** vence a round — primeiro a **3 rounds** vence a partida!

## Mecânicas (fiéis ao Gorilla Tag original)

- **Movimento por impulso**: gorilas não têm pernas! Você se move *empurrando o chão* com as mãos (o joystick virtual simula os empurrões). Quanto mais ritmo, mais rápido.
- **Escalada (pinch climbing)**: empurre contra uma parede para subir nela; pule no meio da escalada para dar um *wall-jump*.
- **Modo Infection**: quem é tocado vira lava e entra para o time caçador. Velocidade balanceada entre infectados e sobreviventes, igual ao jogo original.
- **Atordoamento ao ser pego** (0,8s), nomes flutuantes sobre cada gorila, cores diferentes e o visual laranja brilhante do lava monkey.

## Controles (toque)

| Ação | Como |
|---|---|
| Mover | Joystick virtual (lado esquerdo da tela) |
| Olhar ao redor | Arrastar o lado direito da tela |
| Pular / wall-jump | Botão **PULAR** |
| Pegar | Encostar no outro gorila (automático) |

No PC, o mouse funciona como toque (emulação ativada no projeto) — dá para testar no editor.

## Como abrir

1. Extraia o ZIP.
2. Abra o **Godot 4.2+** → *Importar* → selecione a pasta `GuilaTag` (onde está o `project.godot`).
3. Aperte **F5** (ou F6 para rodar só a cena) para jogar.

## Exportar para Android

1. No Godot: *Projeto → Exportar...* → adicione o preset **Android**.
2. Instale os **templates de exportação** do Godot 4.2+ (*Editor → Gerenciar templates de exportação*).
3. Configure o **SDK do Android** e a **keystore** em *Editor → Preferências → Exportação → Android*.
4. Exporte o APK e instale no celular. O projeto já está em modo **paisagem** e com o renderer **Mobile**.

## Estrutura

```
GuilaTag/
├── project.godot
├── icon.svg
├── scenes/
│   └── main.tscn          # cena principal (mundo construído via código)
└── scripts/
    ├── main.gd            # gerenciador do jogo: mapa, rounds, tags, placar
    ├── gorilla.gd         # gorila base: física de impulso, escalada, animação
    ├── player.gd          # jogador humano: joystick + câmera em 3ª pessoa
    ├── ai_gorilla.gd      # IA: lava caça, sobrevivente foge e escala
    ├── touch_controls.gd  # joystick virtual, câmera por toque e botão PULAR
    ├── hud.gd             # HUD, menu e tela de fim de partida
    └── audio_manager.gd   # efeitos sonoros sintetizados (sem arquivos)
```

Tudo é procedural (modelos feitos de primitivas e sons gerados em código) — nenhum asset externo é necessário.

> Projeto de fã, sem vínculo com a Another Axiom. "Gorilla Tag" é marca da Another Axiom Inc.
