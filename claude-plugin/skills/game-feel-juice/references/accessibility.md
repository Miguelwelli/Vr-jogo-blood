# Acessibilidade de feedback (obrigatório, não opcional)

## Toggles mínimos

| Toggle | Faixa | Padrão | Efeito |
| --- | --- | --- | --- |
| Intensidade de shake | 0–100 % | 100 % | multiplica `trauma` |
| Reduzir flash | on/off | off | 1 frame de alpha ≤ 0.35, sem estroboscópio |
| Reduzir movimento | on/off | off | desliga FOV kick, zoom, roll de câmera |
| Avisos por som | on/off | on | mantém confirmação sonora quando o visual é reduzido |
| Tamanho de HUD | 100–150 % | 100 % | legibilidade |

## Regras

1. **Nunca só cor:** perigo = forma + contorno + som. Daltônico precisa ler a ameaça.
2. **Sem estroboscópio:** nada de flash > 3 Hz; limite 3 flashes por evento.
3. **Hitstop ≤ 150 ms** — acima disso o jogo parece não responder.
4. **Motion sickness em VR/1ª pessoa:** snap turn, vignette, teleport opcional, nada de aceleração de câmera forçada.
5. **Legibilidade:** contraste mínimo 4.5:1 no texto; HUD reescalável; opção de remover screen shake sem perder confirmação de dano.
6. **Áudio:** legendas para sons críticos; opção de reduzir graves de explosões.

## Quando o toggle está ativo, o evento ainda precisa "ler"

Sequência de fallback por canal:
`shake` → `flash` → `zoom` são todos desligáveis. O que **nunca** desliga: confirmação sonora (se "avisos por som" está on), animação do personagem/arma e partícula principal reduzida.

## Checklist de teste

- [ ] Shake 0 %: acerto ainda é reconhecível (som + partícula + recuo).
- [ ] Reduce flash: nenhum frame acima de 0.35 de alpha.
- [ ] Reduce motion: câmera sem roll/FOV kick; movement ainda legível.
- [ ] HUD 150 %: nada cortado ou sobreposto em 16:9 e 21:9.
- [ ] Playtest de 10 min em VR/sessão intensa: sem náusea relatada.
