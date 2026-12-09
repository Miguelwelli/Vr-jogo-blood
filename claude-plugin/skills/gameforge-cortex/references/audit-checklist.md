# Checklist de Auditoria de Código de Jogo (gerado por IA)

Ao receber código pronto, produza um relatório no formato abaixo. Seja cirúrgico: aponte a linha/trecho e a correção — nunca "reescreva tudo".

## Formato de saída

```
🎯 NOTA: <0-100> · CONCEITO: <S/A/B/C/D> · APROVADO: <sim/não>

🔴/🟠/🟡 FALHAS
1. [severidade] <nome da falha>
   - Trecho: `<código>`
   - Por que quebra: <consequência real no jogo>
   - Correção: <patch conceitual + snippet curto>

✅ PONTOS FORTES
- ...

🔧 PROMPT DE REPARO (colar na IA que gerou o código)
<instrução completa, numerada, proibindo // TODO e exigindo módulos completos>
```

## Penalidades de nota

| Severidade | Penalidade | Exemplos |
| --- | --- | --- |
| 🔴 Crítica | −30 | `// TODO`, lógica omitida, dependência inexistente, loop sem `dt`, dano calculado no cliente (Roblox) |
| 🟠 Alta | −18 | `GameObject.Find` no `Update`, alocação de objetos 3D no loop, física em `Update` na Unity, colisão X/Y acoplada |
| 🟡 Média | −10 | `setInterval` para gameplay, ausência total de áudio/VFX, números mágicos sem relação, UI com lógica de jogo |
| ✅ Bônus | +4 (máx +12) | DeltaTime claro, FSM explícita, pooling, ganchos de juice, suporte XR |

Aprovado quando `nota ≥ 75` **e** nenhuma falha crítica.

## Detecções obrigatórias

1. **Placeholders preguiçosos:** `// TODO`, `// implementar depois`, `...resto do código`.
2. **Movimento sem delta:** `.position.x += 5;` sem `dt`; `x += speed` em loop de render.
3. **Alocação em loop (3D):** `new THREE.BoxGeometry`, `new THREE.Vector3` dentro de `animate/update/tick`.
4. **Busca por nome/componente em `Update` (Unity):** `GameObject.Find`, `FindObjectOfType`, `GetComponent<>`.
5. **Timers de gameplay:** `setInterval`/`setTimeout` para cooldown, spawn ou estados.
6. **Jogo mudo e seco:** nenhum gancho de áudio, partícula, shake, hitstop ou háptico (em arquivos > 400 caracteres).
7. **Estado duplicado:** HP/score escritos em dois lugares diferentes; UI mutando estado de jogo.
8. **Autoridade do cliente (Roblox/multiplayer):** dano/munição recebidos do cliente sem validação.
9. **Física acoplada em 2D:** mover X e Y juntos e inverter velocidade ao colidir.
10. **Escopo morto:** `if (true)`/flags nunca usadas, imports não resolvidos, arquivos citados mas inexistentes.

## Princípios de reparo

- **Preserve o que funciona:** corrija o mínimo necessário; não reescreva contratos estáveis.
- **Uma correção = uma causa-raiz:** não empilhe gambiarras (ex.: "adicionei um `+0.01` para parar de tremer").
- **Explique o custo:** diga o impacto de cada correção (performance, feel, legibilidade).
- **Valide de novo:** após corrigir, rodar o checklist completo e confirmar a nota final.
