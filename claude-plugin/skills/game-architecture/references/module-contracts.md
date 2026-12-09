# Contratos de módulo e dono de estado

## Tabela de propriedade (preencher antes de codar)

| Estado | Dono (único escritor) | Leitores | Como é notificado |
| --- | --- | --- | --- |
| Vida / HP | `HealthComponent` | HUD, IA, VFX | evento `health_changed {cur, max}` |
| Munição | `WeaponSystem` | HUD, áudio | evento `ammo_changed {cur, max}` |
| Posição/velocidade do jogador | `PlayerController` | câmera, IA, áudio | leitura direta (somente leitura) |
| Estado da IA | `EnemyBrain` (FSM) | VFX, áudio, HUD de debug | evento `enemy_state {id, state}` |
| Pontuação / progressão | `GameState` | HUD, save | evento `score_changed` |
| Tempo (timeScale/hitstop) | `Clock` | todos os sistemas | leitura de `dt` escalado |

Regra: **dois escritores = bug garantido**. Se precisar de escrita cruzada, crie um comando/evento que o dono processa.

## Fluxo unidirecional

```
Input → Intenção → Simulação (dono do estado) → Eventos → Apresentação (render/áudio/UI)
                                                   ↘ Persistência (save/telemetria)
```

A apresentação **nunca** escreve no estado; no máximo emite intenção (ex.: `pause_requested`).

## Interface mínima de componente (exemplo genérico)

```
interface Damageable { applyDamage(amount, zone, dir): void; isAlive(): boolean }
interface Poolable    { reset(): void; deactivate(): void }
interface Tickable    { update(dt: number): void }
```

## Contrato de evento

- Nome no passado (`hit_taken`, `wave_cleared`), payload pequeno e tipado.
- Sem referência a objetos da engine no payload (passe `id`, `amount`, `position`).
- Um evento não deve disparar outro evento em cascata profunda (máx. 2 níveis) — se precisar de 5, o fluxo está errado.

## Checklist de arquitetura

- [ ] Cada estado tem exatamente um escritor.
- [ ] `core` não importa `render`/`ui`.
- [ ] Remover a apresentação não quebra a simulação.
- [ ] Pools pré-aquecidos e com `reset()` no `release`.
- [ ] Feature nova toca ≤ 3 arquivos existentes.
- [ ] Nenhum import circular.
- [ ] Módulos travados documentados na memória do projeto.

## Extensão segura (feature nova)

1. Liste os módulos existentes que a feature **lê**.
2. Defina o novo módulo e seu dono de estado.
3. Escolha o ponto de integração **mínimo** (1 evento de entrada, 1 de saída).
4. Entregue o módulo novo completo + os trechos cirúrgicos dos arquivos existentes (com contexto de 5 linhas).
5. Rode o jogo no caminho antigo (regressão) **e** no novo.
