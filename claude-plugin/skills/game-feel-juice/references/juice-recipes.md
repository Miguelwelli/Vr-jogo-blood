# Receitas de juice por engine

Sempre em cima de eventos discretos (`hit`, `landed`, `picked_up`). Escolha 2–3 canais e suba até "ler".

## 1. Squash & stretch (pulo/aterrissagem)

```js
// three.js: escala visual apenas; colisor intacto
function squash(mesh, { sx = 1.25, sy = 0.75, ms = 120 } = {}) {
  const t0 = performance.now();
  const start = { x: mesh.scale.x, y: mesh.scale.y };
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);              // ease-out cubic
    mesh.scale.x = lerp(start.x * sx, 1, e);
    mesh.scale.y = lerp(start.y * sy, 1, e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
```

```gdscript
# Godot 4: tween com overshoot para "pop"
func pop(node: Node2D) -> void:
	var t := create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	t.tween_property(node, "scale", Vector2(1.25, 0.78), 0.06)
	t.tween_property(node, "scale", Vector2.ONE, 0.10)
```

## 2. Flash de dano (1–2 frames)

```js
// emissivo branco por 2 frames, sem trocar material
function flash(mesh) {
  const mat = mesh.material;
  const original = mat.emissive ? mat.emissive.clone() : null;
  if (mat.emissive) mat.emissive.setRGB(1, 1, 1);
  setTimeout(() => { if (original && mat.emissive) mat.emissive.copy(original); }, 33);
}
```

Acessibilidade: com "reduce flashing", usar alpha 0.35 e frame único.

## 3. Partículas direcionais no impacto

```js
// direção = normal do hit ou vetor do golpe; nunca nuvem esférica genérica
function burst(pool, { position, normal, count = 10, speed = 4 }) {
  for (let i = 0; i < count; i++) {
    const p = pool.acquire();
    p.position.copy(position);
    const spread = new THREE.Vector3(
      normal.x + (Math.random() - 0.5) * 0.8,
      normal.y + (Math.random() - 0.5) * 0.8,
      normal.z + (Math.random() - 0.5) * 0.8
    ).normalize();
    p.velocity.copy(spread).multiplyScalar(speed * (0.6 + Math.random() * 0.8));
    p.life = 0.25 + Math.random() * 0.2;            // 0.25–0.45 s
    p.gravity = -9.8;
    p.size = 0.03 + Math.random() * 0.03;
  }
}
```

## 4. Áudio com variação (sem assets)

```js
// WebAudio: 3 camadas (corte, impacto, reação)
function impact(ctx, { pitch = 1, gain = 0.35 } = {}) {
  const r = 0.90 + Math.random() * 0.22;             // 0.90–1.12
  const t = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 0.12);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = 900 * r * pitch; bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  noise.connect(bp).connect(g).connect(ctx.destination);
  noise.start(t); noise.stop(t + 0.13);
}
// variação de pitch por golpe: r = 0.9 + Math.random()*0.22 — repetição nunca soa "metralhadora robótica"
```

## 5. Números de dano flutuantes

- Sobem 24–40 px em 500–700 ms com ease-out; fade nos últimos 30 %.
- Crítico: escala 1.4x, cor quente, leve shake local.
- Limite de ~12 simultâneos; agrupe dano contínuo (DoT) em um número que atualiza.

## 6. Recuo de arma (gunfeel)

```js
// recuo com recuperação: sobe rápido, volta suave — a mira não fica inutilizável
weapon.recoil += 2.5;                     // graus
function updateWeapon(realDt) {
  weapon.recoil = Math.max(0, weapon.recoil - realDt * 9);      // recuperação ~280 ms
  weapon.model.rotation.x = -deg2rad(weapon.recoil);
}
```

## 7. FOV kick (corrida/dash)

`fovAlvo = base + 8` durante o dash, interpolação de 150 ms, retorno em 250 ms. Desligar em "reduce motion".

## 8. Combos sequenciais com pitch crescente

Tocar Dó→Ré→Mi→Fá→Sol a cada elo da cadeia (incremento de 2 semitons), resetando após 1.2 s sem novo elo.
