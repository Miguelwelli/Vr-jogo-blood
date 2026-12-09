# Playbooks de Gênero & Juice Obrigatório (GameForge Cortex)

---

## ⚔️ Combate Visceral / VR / Slasher / Shooter
*Referências: Blade & Sorcery, GORN, Blood Trail, SUPERHOT*

**Pilares**
- **Peso físico real:** velocidade mínima de impacto (`≥ 1.8 m/s` em VR), inércia e reação localizada no corpo (cabeça, tronco, membros).
- **Feedback visceral imediato:** faísca/sangue direcional alinhado à normal do golpe, decalque, recuo do membro atingido, som com variação de pitch e háptico.
- **Telegrafia justa:** wind-up de 350–600 ms + sinal sonoro/visual antes de qualquer dano.
- **Conforto + adrenalina:** framerate cravado; HUD diegético (munição na arma/pulso); arena com cobertura e perigos ambientais.

**Juice obrigatório**
- Hitstop 30–65 ms em golpes pesados/críticos (ou micro slow-mo em abates decisivos).
- Partículas direcionais (não nuvem redonda genérica) + knockback proporcional + stagger/ragdoll parcial.
- Áudio em camadas (corte + impacto + reação) com pitch randômico 0.88–1.12.
- Escalada com ≥ 3 arquétipos que forçam decisões diferentes (Rusher, Bruiser com guarda, Ranged que força movimento).

**Erros típicos:** dano instantâneo sem wind-up; inimigos que andam em linha reta até o jogador; hitbox única esférica no personagem todo.

---

## 🔫 FPS / TPS / Arena Shooter
*Referências: DOOM, ULTRAKILL, Apex, Resident Evil*

**Pilares**
- **Gunfeel:** recuo procedural + recuperação suave, muzzle flash de 1–2 frames, ejeção de cápsula, marca de impacto e hitmarker distinto (corpo vs headshot).
- **Movimento expressivo:** aceleração rápida, atrito calibrado, slide/dash ou strafe responsivo — "push-forward combat".
- **Risco/recompensa:** vida/munição especial obtidas por agressividade inteligente ou precisão, nunca por ficar parado atrás de uma porta.

**Juice obrigatório**
- FOV kick +6° a +10° ao correr/dash com interpolação suave.
- Trauma screen shake (Perlin/seno amortecido, nunca tremida aleatória brusca).
- Indicador direcional de dano + áudio espacial de passos/projéteis.
- Hitmarker "crocante" + kill confirm distinto.

**Erros típicos:** arma sem recuperação de recuo (mira sobe infinitamente); IA que só corre em direção reta; munição infinita sem economia de combate.

---

## 🏃 Plataforma 2D/3D / Metroidvania
*Referências: Celeste, Hollow Knight, Dead Cells*

**Pilares**
- **Controle cirúrgico:** curva de pulo assimétrica — subida rápida, ápice com gravidade ~30% menor para controle fino, queda firme.
- **Generosidade invisível:** Coyote Time 100 ms, Jump Buffer 120 ms, corner correction de 4–6 px ao raspar a cabeça na quina.
- **Ritmo:** janelas claras de ataque, i-frames curtas com piscar visual, checkpoints rápidos (sem tela lenta de Game Over).

**Juice obrigatório**
- Squash & stretch procedural (estica Y no pulo, achata Y + poeira ao aterrissar).
- Câmera com look-ahead na direção do movimento e deadzone vertical.
- Hitstop 40 ms + recuo curto ao acertar (estilo pogo de Hollow Knight).

**Erros típicos:** colisão que trava nas quinas; pulo com gravidade constante; dash sem i-frames nem cooldown legível.

---

## 🔥 Roguelike / Bullet Heaven / Action RPG
*Referências: Hades, Vampire Survivors, Brotato*

**Pilares**
- **Sinergias que mudam comportamento:** "tiros ricocheteiam em inimigos queimando e soltam estilhaços" — não "+5% de dano".
- **Clareza no caos:** hierarquia de cor/brilho; projéteis inimigos saturados com contorno, efeitos do jogador translúcidos.
- **Curva de poder:** ciclo curto combate → escolha entre 3 builds → pico de poder → mini-boss que testa a build.

**Juice obrigatório**
- Números de dano com escala/cor de crítico + agrupamento para não poluir.
- Gemas de XP com efeito magnético elástico (recuo de ~15 px antes de acelerar até o jogador).
- Level-up com pausa dramática, fanfarra e cartões com raridade clara.

**Erros típicos:** upgrades puramente numéricos; tela ilegível com 300 partículas; ondas sem curva de dificuldade (spawn linear).

---

## ♟️ Estratégia / Simulação / Tower Defense / Puzzle Tático
*Referências: Into the Breach, Balatro, Kingdom Rush*

**Pilares**
- **Informação perfeita, decisão difícil:** preview exato de trajetória/resultado antes de confirmar; o jogador nunca perde por não entender a UI.
- **Efeito dominó:** combos em cadeia resolvendo 3 problemas com uma jogada, com feedback escalonado.
- **UI tátil:** cartas/peças inclinam com o mouse, pop ao encaixar no grid, clique mecânico e shake quando a ação é inválida.

**Juice obrigatório**
- Combos sequenciais com pitch subindo a cada elo (Dó→Ré→Mi→Fá→Sol).
- Ghost preview de alcance, linha de tiro e dano previsto.
- Undo/reset instantâneo e velocidade 1x/2x sem travar a simulação.

**Erros típicos:** RNG sem mitigação (derrota decidida pelo dado); torres sem papel distinto; tutorial em texto em vez de affordance visual.
