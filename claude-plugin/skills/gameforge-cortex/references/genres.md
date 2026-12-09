# Playbooks de gênero (pilares + juice obrigatório)

Cada playbook define o que **não pode faltar** e o erro de design mais comum. O juice detalhado fica na skill `game-feel-juice`; os números, em `game-design-plan/references/tuning-tables.md`.

---

## ⚔️ Combate visceral / VR / slasher
*Blade & Sorcery, GORN, Blood Trail, SUPERHOT*

- **Pilar 1 — Peso físico:** dano só acima de ~1.8 m/s de velocidade de golpe; reação localizada (cabeça 2x, tronco 1x, membros 0.75x com desarme).
- **Pilar 2 — Leitura justa:** wind-up de 350–600 ms + sinal sonoro antes de qualquer dano.
- **Pilar 3 — Conforto:** framerate cravado, HUD diegético (munição na arma/pulso), snap turn e vignette.
- **Juice mínimo:** hitstop 30–65 ms, partículas direcionais na normal do golpe, áudio em camadas com pitch 0.88–1.12, knockback + stagger.
- **Erro comum:** dano instantâneo sem telegraph; inimigos que andam em linha reta; hitbox esférica única.

---

## 🔫 FPS / TPS / arena shooter
*DOOM, ULTRAKILL, Apex*

- **Gunfeel:** recuo procedural com recuperação, muzzle flash 1–2 frames, ejeção de cápsula, hitmarker distinto para headshot.
- **Movimento expressivo:** aceleração alta, atrito curto, slide/dash; recompensa por não ficar parado.
- **Economia de risco:** vida/munição especial vêm de agressividade ou precisão.
- **Juice mínimo:** FOV kick +6–10°, trauma shake, indicador direcional de dano, kill confirm sonoro.
- **Erro comum:** recuo que sobe infinito (mira inutilizável); IA que só corre reto; munição infinita.

---

## 🏃 Plataforma / metroidvania
*Celeste, Hollow Knight, Dead Cells*

- **Controle cirúrgico:** pulo assimétrico (subida rápida, ápice com gravidade ~30% menor, queda firme).
- **Generosidade invisível:** coyote 100 ms, buffer 120 ms, corner correction 4–6 px.
- **Ritmo:** i-frames 700–900 ms com piscar, checkpoints rápidos, restart < 0.5 s.
- **Juice mínimo:** squash & stretch, poeira na aterrissagem, hitstop 40 ms + recuo, look-ahead na câmera.
- **Erro comum:** colisão que trava em quinas; dash sem i-frames; morte com animação longa.

---

## 🔥 Roguelike / bullet heaven / action RPG
*Hades, Vampire Survivors, Brotato*

- **Sinergias que mudam comportamento** ("ricocheteia e queima"), nunca só `+5%`.
- **Clareza no caos:** inimigos saturados com contorno; efeitos do jogador translúcidos.
- **Curva de poder:** combate → 3 escolhas distintas → pico → mini-boss que testa a build.
- **Juice mínimo:** números com cor/escala de crítico, gemas magnéticas, level-up com pausa dramática.
- **Erro comum:** upgrades numéricos; 300 partículas ilegíveis; ondas lineares.

---

## ♟️ Estratégia / deckbuilder / puzzle tático
*Into the Breach, Balatro, Kingdom Rush*

- **Informação perfeita:** preview exato de trajetória/dano antes de confirmar.
- **Efeito dominó:** uma jogada resolve 3 problemas, com feedback escalonado.
- **UI tátil:** cartas inclinam, encaixe com pop, clique mecânico, shake quando ação é inválida.
- **Juice mínimo:** pitch subindo por elo de combo (Dó→Sol), ghost preview, undo instantâneo.
- **Erro comum:** RNG sem mitigação; torres sem papel distinto; tutorial em texto.

---

## 🧪 Protótipo de mecânica (sem gênero definido)

Uma pergunta só ("o pulo é divertido?"), greybox, HUD de debug com os valores julgados, timebox de 1 hora, decisão escrita: **manter / matar / reajustar**. Protótipo mora em `prototypes/<ideia>/` e o jogo principal nunca importa dele.
