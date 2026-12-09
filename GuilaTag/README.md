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

1. Extraia o ZIP **em uma pasta nova**.
2. Abra o **Godot 4.2+** → *Importar* → selecione o arquivo `GuilaTag/project.godot`.
3. Execute o projeto (F5 no computador) e toque em **JOGAR**.

Também é possível selecionar o ZIP no importador do Godot: escolha uma pasta
de destino **nova, vazia e com permissão de escrita**. Não reutilize a pasta
da tentativa de extração que falhou.

## Atualização 1.0.2 — extração do ZIP

- Incluídas entradas explícitas para as pastas no ZIP, antes dos arquivos.
  O importador do Godot 4.2 cria as pastas a partir dessas entradas; apenas
  conferir a integridade do ZIP não detectava a ausência delas.
- Removida a pasta `tests/` do pacote de distribuição. Esses arquivos são
  opcionais, continuam no repositório para desenvolvimento e não são necessários
  para abrir ou jogar.
- Mantida a correção de toque do botão **JOGAR** da versão 1.0.1.

**Para atualizar:** extraia o novo ZIP em uma pasta nova e importe o novo
`GuilaTag/project.godot`. Confirme **v1.0.2** no rodapé do menu. Se já tinha
exportado um APK, é preciso exportá-lo novamente a partir do projeto corrigido.

## Atualização 1.0.1 — botão JOGAR

- Corrigido o toque nos botões **JOGAR** e **JOGAR NOVAMENTE**. A opção
  `input_devices/pointing/emulate_mouse_from_touch` precisa estar ativada para
  que os botões padrão do Godot recebam os toques do celular como cliques.
  A emulação inversa continua ativada para testar com mouse no computador.
- Corrigida a propriedade da malha das partículas do primeiro contágio.
- Adicionados testes de regressão com eventos reais de toque e mouse, incluindo
  iniciar, reiniciar, joystick, câmera e pulo com múltiplos dedos.

## Testes (somente no repositório)

Os testes não são incluídos no ZIP de distribuição. Para executá-los, use o
checkout completo do repositório Git. Com o Godot 4 no PATH, a partir da pasta
que contém `GuilaTag/`:

```sh
godot --headless --path GuilaTag --editor --import --quit
godot --path GuilaTag --rendering-method gl_compatibility --script res://tests/test_menu_input.gd
```

No repositório, `python3 tools/test_godot.py` também executa os dois passos e
reprova caso o Godot registre erros de script, mesmo se retornar código zero.
O teste de entrada usa uma janela real (no Linux sem monitor, use
`python3 tools/test_godot.py --xvfb`). O workflow do GitHub usa Godot 4.2.2
com Xvfb para testar a entrada sem depender de um celular conectado.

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
