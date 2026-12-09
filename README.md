# Vr-jogo-blood

## Guila Tag 🦍

Pega-pega de gorilas inspirado em **Gorilla Tag**, adaptado para **celular** com **Godot 4**.

- 📁 Projeto completo em [`GuilaTag/`](GuilaTag/)
- 📦 ZIP v1.0.2, com a extração e o botão JOGAR corrigidos: [`GuilaTag.zip`](GuilaTag.zip)

Veja o [`GuilaTag/README.md`](GuilaTag/README.md) para instruções de como abrir e exportar para Android.

## Empacotamento e validação

```sh
python3 tools/package_project.py
python3 tools/package_project.py --check
python3 -m unittest discover -s tools -p 'test_package.py' -v
```

O ZIP contém apenas os arquivos do jogo e entradas explícitas para as pastas,
necessárias ao importador do Godot 4.2. Os testes e caches não são distribuídos.
Os testes de extração simulam o importador em uma pasta vazia, sem criar
automaticamente as pastas dos arquivos.

Para os testes de toque e mouse no Godot, use `python3 tools/test_godot.py`
(ou acrescente `--xvfb` em Linux sem monitor).
