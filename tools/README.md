# tools

Scripts de desenvolvimento (não fazem parte do jogo exportado).

| Script       | Descrição |
|--------------|-----------|
| `check.sh`   | Valida a sintaxe de **todos** os `.gd` e roda o lint do projeto. |
| `package.sh` | Gera `dist/AuroraRoyale-Godot.zip` com o projeto pronto para abrir no Godot. |

## check.sh

```bash
sudo apt install python3-pip
python3 -m pip install --user gdtoolkit==4.2.2
./tools/check.sh
```

O script usa `gdparse` (sintaxe) e `gdlint` (regras de estilo definidas em `.gdlintrc`).
Para uma validação ainda mais completa use o próprio Godot:

```bash
godot --headless --path . --import            # importa recursos
godot --headless --path . res://tests/smoke_test.tscn   # testes de fumaça
```

## package.sh

```bash
./tools/package.sh
```

Gera o ZIP de entrega excluindo `.git/`, `.godot/` e artefactos temporários.
