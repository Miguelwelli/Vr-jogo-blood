extends Node3D
## Guila Tag — a mobile port of the Gorilla Tag infection mode.
## One gorilla is the Lava Monkey; tag others to infect them.
## Last survivor wins the round. First to 3 rounds wins the match.

const AI_COUNT := 7
const ROUND_TIME := 90.0
const WIN_SCORE := 3
const MAP_HALF := 32.0

const AI_NAMES = ["MonkePro", "BananaBoy", "ReiSelva", "Gorilao", "MacacoLouco", "TarzanBR", "UghUgh", "SelvaKing"]
const AI_COLORS = [
	Color(0.15, 0.15, 0.18), Color(0.45, 0.3, 0.18), Color(0.2, 0.35, 0.7),
	Color(0.85, 0.5, 0.65), Color(0.25, 0.6, 0.3), Color(0.55, 0.35, 0.75),
	Color(0.85, 0.85, 0.85), Color(0.9, 0.6, 0.15),
]

const SPAWN_POINTS = [
	Vector3(0, 0.2, 6), Vector3(18, 0.2, 6), Vector3(-18, 0.2, 6), Vector3(20, 0.2, -8),
	Vector3(-20, 0.2, -8), Vector3(8, 0.2, 18), Vector3(-8, 0.2, -18), Vector3(16, 0.2, 0),
]

var gorillas: Array[Gorilla] = []
var player: Player = null
var hud: HUD = null
var controls: TouchControls = null
var audio: AudioManager = null

var scores: Dictionary = {}
var round_state: String = "menu"
var round_timer: float = ROUND_TIME
var _menu_time: float = 0.0
var _rng := RandomNumberGenerator.new()
var _high_points: Array[Vector3] = []


func _ready() -> void:
	_rng.randomize()
	_build_world()
	_spawn_gorillas()
	_build_ui()
	hud.show_menu()
	round_state = "menu"


# ---------------------------------------------------------------- world build

func _build_world() -> void:
	# Environment / sky
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color(0.25, 0.5, 0.85)
	sm.sky_horizon_color = Color(0.7, 0.82, 0.95)
	sm.ground_bottom_color = Color(0.3, 0.35, 0.3)
	sm.ground_horizon_color = Color(0.7, 0.82, 0.95)
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.6
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52.0, -35.0, 0.0)
	sun.light_energy = 1.15
	sun.shadow_enabled = true
	add_child(sun)

	var world := Node3D.new()
	world.name = "World"
	add_child(world)

	# Ground + plaza cross + grass patches
	_make_box(world, Vector3(80, 1, 80), Vector3(0, -0.5, 0), Color(0.52, 0.54, 0.56))
	_make_box(world, Vector3(80, 0.06, 7), Vector3(0, 0.03, 0), Color(0.38, 0.38, 0.4))
	_make_box(world, Vector3(7, 0.06, 80), Vector3(0, 0.03, 0), Color(0.38, 0.38, 0.4))
	_make_box(world, Vector3(14, 0.08, 14), Vector3(-20, 0.04, 20), Color(0.35, 0.62, 0.3))
	_make_box(world, Vector3(12, 0.08, 12), Vector3(20, 0.04, -20), Color(0.35, 0.62, 0.3))
	_make_box(world, Vector3(10, 0.08, 10), Vector3(-22, 0.04, -20), Color(0.4, 0.65, 0.32))
	_make_box(world, Vector3(10, 0.08, 10), Vector3(22, 0.04, 20), Color(0.4, 0.65, 0.32))

	# Buildings (City map vibe)
	_make_building(world, Vector3(12, 0, 12), Vector3(7, 5, 7), Color(0.95, 0.7, 0.55))
	_make_building(world, Vector3(-13, 0, 11), Vector3(8, 7, 8), Color(0.6, 0.85, 0.7))
	_make_building(world, Vector3(13, 0, -13), Vector3(9, 8, 7), Color(0.55, 0.7, 0.9))
	_make_building(world, Vector3(-12, 0, -12), Vector3(7, 6, 9), Color(0.75, 0.65, 0.85))
	_make_building(world, Vector3(0, 0, 20), Vector3(10, 4, 6), Color(0.92, 0.85, 0.7))
	_make_building(world, Vector3(0, 0, -21), Vector3(8, 9, 8), Color(0.9, 0.55, 0.5))
	_make_building(world, Vector3(22, 0, 0), Vector3(6, 6, 10), Color(0.4, 0.75, 0.75))
	_make_building(world, Vector3(-22, 0, 2), Vector3(6, 5, 10), Color(0.85, 0.75, 0.55))

	# Floating platforms
	_make_platform(world, Vector3(6, 4, 6), Vector3(4, 0.4, 4))
	_make_platform(world, Vector3(-6, 5, -5), Vector3(4, 0.4, 4))
	_make_platform(world, Vector3(6, 6, -6), Vector3(4, 0.4, 4))
	_make_platform(world, Vector3(-7, 3.5, 7), Vector3(4, 0.4, 4))
	_make_platform(world, Vector3(18, 4, 16), Vector3(5, 0.4, 5))
	_make_platform(world, Vector3(-18, 4.5, -16), Vector3(5, 0.4, 5))

	# Ramps up to some roofs
	_make_ramp(world, Vector3(12, 2.5, 5.25), Vector3(3, 0.3, 8.2), Vector3(-37, 0, 0))
	_make_ramp(world, Vector3(0, 2, 13.5), Vector3(3, 0.3, 8.2), Vector3(-29.7, 0, 0))
	_make_ramp(world, Vector3(-20.5, 3.5, 11), Vector3(9.9, 0.3, 3), Vector3(0, 0, 45))
	_make_ramp(world, Vector3(-5.25, 3, -12), Vector3(8.85, 0.3, 3), Vector3(0, 0, -42.7))

	# Big central tree (Forest vibe)
	_make_big_tree(world)

	# Regular trees
	for p in [Vector3(8, 0, -4), Vector3(-8, 0, 4), Vector3(18, 0, 8), Vector3(-18, 0, -8),
			Vector3(4, 0, 14), Vector3(-4, 0, -14), Vector3(24, 0, -6), Vector3(-24, 0, 6),
			Vector3(10, 0, 24), Vector3(-10, 0, -24)]:
		_make_tree(world, p, 1.0)

	# Crate stacks (stepping stones)
	_make_crate_stack(world, Vector3(8.5, 0, 8.5), 2)
	_make_crate_stack(world, Vector3(-9, 0, -8), 3)
	_make_crate_stack(world, Vector3(17, 0, -9), 2)
	_make_crate_stack(world, Vector3(-17, 0, 9), 2)
	_make_crate_stack(world, Vector3(3, 0, -17), 2)

	# Lamps + clouds (visual only)
	for p in [Vector3(5, 0, 5), Vector3(-5, 0, 5), Vector3(5, 0, -5), Vector3(-5, 0, -5)]:
		_make_lamp(world, p)
	_make_cloud(world, Vector3(10, 26, -10), 1.2)
	_make_cloud(world, Vector3(-14, 28, 6), 1.5)
	_make_cloud(world, Vector3(4, 30, 16), 1.0)
	_make_cloud(world, Vector3(-6, 27, -18), 1.3)

	# Boundary walls
	var wall_col := Color(0.28, 0.28, 0.33)
	_make_box(world, Vector3(80, 14, 1), Vector3(0, 7, -34), wall_col)
	_make_box(world, Vector3(80, 14, 1), Vector3(0, 7, 34), wall_col)
	_make_box(world, Vector3(1, 14, 80), Vector3(-34, 7, 0), wall_col)
	_make_box(world, Vector3(1, 14, 80), Vector3(34, 7, 0), wall_col)


func _make_box(parent: Node3D, size: Vector3, pos: Vector3, color: Color) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.position = pos
	var mesh := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mesh.mesh = bm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.9
	mesh.material_override = mat
	body.add_child(mesh)
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	col.shape = shape
	body.add_child(col)
	parent.add_child(body)
	return body


func _make_building(parent: Node3D, pos: Vector3, size: Vector3, color: Color) -> void:
	_make_box(parent, size, Vector3(pos.x, size.y * 0.5, pos.z), color)
	_make_box(parent, Vector3(size.x + 0.4, 0.3, size.z + 0.4), Vector3(pos.x, size.y + 0.15, pos.z), color.darkened(0.25))
	_high_points.append(Vector3(pos.x, size.y + 0.3, pos.z))
	if _rng.randf() < 0.7:
		_make_box(parent, Vector3(1.4, 0.9, 1.4), Vector3(pos.x + size.x * 0.25, size.y + 0.75, pos.z - size.z * 0.2), Color(0.6, 0.6, 0.62))


func _make_platform(parent: Node3D, pos: Vector3, size: Vector3) -> void:
	_make_box(parent, size, pos, Color(0.6, 0.42, 0.25))
	_high_points.append(Vector3(pos.x, pos.y + size.y * 0.5, pos.z))


func _make_ramp(parent: Node3D, center: Vector3, size: Vector3, rot_deg: Vector3) -> void:
	var body := _make_box(parent, size, center, Color(0.62, 0.45, 0.28))
	body.rotation_degrees = rot_deg


func _make_big_tree(parent: Node3D) -> void:
	var trunk := StaticBody3D.new()
	trunk.position = Vector3(0, 3.5, 0)
	var tm := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.9
	cyl.bottom_radius = 1.3
	cyl.height = 7.0
	tm.mesh = cyl
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color(0.4, 0.28, 0.16)
	tm.material_override = tmat
	trunk.add_child(tm)
	var tc := CollisionShape3D.new()
	var cs := CylinderShape3D.new()
	cs.radius = 1.2
	cs.height = 7.0
	tc.shape = cs
	trunk.add_child(tc)
	parent.add_child(trunk)
	# Platform ring around the trunk
	_make_box(parent, Vector3(5.5, 0.4, 5.5), Vector3(0, 4.5, 0), Color(0.6, 0.42, 0.25))
	_high_points.append(Vector3(0, 4.7, 0))
	# Canopy (visual)
	for off in [Vector3(0, 8.6, 0), Vector3(1.8, 7.8, 0.6), Vector3(-1.8, 7.9, -0.5), Vector3(0.4, 7.7, 1.8)]:
		var c := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 2.6
		sph.height = 5.2
		c.mesh = sph
		c.position = off
		var cmat := StandardMaterial3D.new()
		cmat.albedo_color = Color(0.25, 0.55, 0.25)
		c.material_override = cmat
		parent.add_child(c)


func _make_tree(parent: Node3D, pos: Vector3, s: float) -> void:
	var trunk := StaticBody3D.new()
	trunk.position = Vector3(pos.x, 1.5 * s, pos.z)
	var tm := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.25 * s
	cyl.bottom_radius = 0.4 * s
	cyl.height = 3.0 * s
	tm.mesh = cyl
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color(0.42, 0.3, 0.18)
	tm.material_override = tmat
	trunk.add_child(tm)
	var tc := CollisionShape3D.new()
	var cs := CylinderShape3D.new()
	cs.radius = 0.35 * s
	cs.height = 3.0 * s
	tc.shape = cs
	trunk.add_child(tc)
	parent.add_child(trunk)
	# Canopy (visual)
	var c := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 1.6 * s
	sph.height = 3.2 * s
	c.mesh = sph
	c.position = Vector3(pos.x, 3.6 * s, pos.z)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color(0.28, 0.58, 0.27)
	c.material_override = cmat
	parent.add_child(c)


func _make_crate_stack(parent: Node3D, pos: Vector3, levels: int) -> void:
	for i in levels:
		_make_box(parent, Vector3(1.3, 1.3, 1.3), Vector3(pos.x, 0.65 + i * 1.3, pos.z), Color(0.7, 0.52, 0.3))


func _make_lamp(parent: Node3D, pos: Vector3) -> void:
	var pole := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.06
	cyl.bottom_radius = 0.08
	cyl.height = 3.2
	pole.mesh = cyl
	pole.position = Vector3(pos.x, 1.6, pos.z)
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color(0.2, 0.2, 0.22)
	pole.material_override = pmat
	parent.add_child(pole)
	var bulb := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.22
	sph.height = 0.44
	bulb.mesh = sph
	bulb.position = Vector3(pos.x, 3.3, pos.z)
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color(1.0, 0.9, 0.6)
	bmat.emission_enabled = true
	bmat.emission = Color(1.0, 0.85, 0.5)
	bmat.emission_energy_multiplier = 2.0
	bulb.material_override = bmat
	parent.add_child(bulb)


func _make_cloud(parent: Node3D, pos: Vector3, s: float) -> void:
	var c := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 2.0 * s
	sph.height = 2.0 * s
	c.mesh = sph
	c.position = pos
	c.scale = Vector3(1.6, 0.55, 1.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1, 1, 1, 0.9)
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	c.material_override = mat
	parent.add_child(c)


# ------------------------------------------------------------------- spawning

func _spawn_gorillas() -> void:
	player = Player.new()
	player.gorilla_color = Color(0.2, 0.2, 0.24)
	player.display_name = "Você"
	player.global_position = SPAWN_POINTS[0]
	add_child(player)
	gorillas.append(player)
	scores[player] = 0
	for i in AI_COUNT:
		var ai := AIGorilla.new()
		ai.game = self
		ai.gorilla_color = AI_COLORS[i % AI_COLORS.size()]
		ai.display_name = AI_NAMES[i % AI_NAMES.size()]
		ai.global_position = SPAWN_POINTS[(i + 1) % SPAWN_POINTS.size()]
		add_child(ai)
		gorillas.append(ai)
		scores[ai] = 0


func _build_ui() -> void:
	audio = AudioManager.new()
	add_child(audio)
	hud = HUD.new()
	add_child(hud)
	controls = TouchControls.new()
	add_child(controls)
	controls.visible = false
	player.controls = controls
	controls.jump_requested.connect(_on_jump_requested)
	controls.look_moved.connect(_on_look_moved)
	hud.play_pressed.connect(_on_play_pressed)
	hud.restart_pressed.connect(_on_restart_pressed)


# ------------------------------------------------------------------ game flow

func _on_play_pressed() -> void:
	audio.play("click")
	hud.hide_menu()
	controls.visible = true
	player.camera_active = true
	for g in gorillas:
		scores[g] = 0
	start_round()


func _on_restart_pressed() -> void:
	audio.play("click")
	hud.hide_match_end()
	controls.visible = true
	player.camera_active = true
	for g in gorillas:
		scores[g] = 0
	start_round()


func _on_jump_requested() -> void:
	if round_state == "playing":
		player.want_jump = true
		if player.is_on_floor() or player.is_on_wall():
			audio.play("jump")


func _on_look_moved(relative: Vector2) -> void:
	player.apply_look(relative)


func start_round() -> void:
	round_state = "playing"
	round_timer = ROUND_TIME
	for i in gorillas.size():
		var g := gorillas[i]
		g.global_position = SPAWN_POINTS[i % SPAWN_POINTS.size()]
		g.velocity = Vector3.ZERO
		g.set_infected(false)
		g.is_stunned = false
		g.wish_dir = Vector3.ZERO
		g.wish_strength = 0.0
	var lava := gorillas[_rng.randi_range(0, gorillas.size() - 1)]
	lava.set_infected(true)
	# Face the player toward the map center
	var to_center := Vector3.ZERO - player.global_position
	player.cam_yaw = atan2(-to_center.x, -to_center.z)
	player.cam_pitch = -0.3
	if lava == player:
		hud.announce("VOCÊ É O LAVA MONKEY!", Color(1.0, 0.45, 0.1))
		hud.set_player_lava(true)
	else:
		hud.announce("FUJA DO LAVA MONKEY!", Color.WHITE)
		hud.set_player_lava(false)
	audio.play("start")
	_update_hud()


func _process(delta: float) -> void:
	if round_state == "menu" or round_state == "match_end":
		_menu_time += delta
		var a := _menu_time * 0.12
		var pos := Vector3(cos(a) * 20.0, 10.0, sin(a) * 20.0)
		var dir := Vector3.ZERO - pos
		var yaw := atan2(-dir.x, -dir.z)
		player.set_free_camera(pos, yaw, -0.38)
		return
	if round_state != "playing":
		return
	round_timer -= delta
	if round_timer <= 0.0:
		_on_round_timeout()
		return
	_check_tags()
	_update_speed_balance()
	_update_hud()
	# Safety clamp inside the map
	for g in gorillas:
		var p := g.global_position
		p.x = clampf(p.x, -MAP_HALF - 1.0, MAP_HALF + 1.0)
		p.z = clampf(p.z, -MAP_HALF - 1.0, MAP_HALF + 1.0)
		g.global_position = p


func _update_speed_balance() -> void:
	# Like Gorilla Tag: speed is shared between infected and survivors.
	var infected := 0
	for g in gorillas:
		if g.is_infected:
			infected += 1
	var frac := float(infected) / float(gorillas.size())
	for g in gorillas:
		if g.is_infected:
			g.speed_scale = lerpf(1.15, 0.95, frac)
		else:
			g.speed_scale = lerpf(0.95, 1.15, frac)


func _check_tags() -> void:
	for g in gorillas:
		if not g.is_infected:
			continue
		for v in gorillas:
			if v == g or v.is_infected:
				continue
			if g.global_position.distance_to(v.global_position) < Gorilla.TAG_RADIUS:
				_tag(g, v)
				return  # one tag per frame is enough


func _tag(tagger: Gorilla, victim: Gorilla) -> void:
	victim.set_infected(true)
	victim.stun(0.8)
	_spawn_tag_particles(victim.global_position)
	if victim == player:
		audio.play("tagged")
		hud.announce("VOCÊ FOI PEGO!", Color(1.0, 0.4, 0.1))
		hud.set_player_lava(true)
	elif tagger == player:
		audio.play("tag")
		hud.announce("PEGUEI!", Color(1.0, 0.7, 0.2))
	else:
		audio.play("tag")
	_update_hud()
	if _survivor_count() == 0:
		_end_round(victim)  # last survivor (just tagged) wins the round


func _survivor_count() -> int:
	var n := 0
	for g in gorillas:
		if not g.is_infected:
			n += 1
	return n


func _end_round(winner: Gorilla) -> void:
	if round_state != "playing":
		return
	round_state = "round_end"
	scores[winner] = int(scores[winner]) + 1
	hud.set_player_lava(false)
	if winner == player:
		hud.announce("VOCÊ VENCEU A ROUND!", Color(0.4, 1.0, 0.4))
		audio.play("win")
	else:
		hud.announce("%s VENCEU A ROUND!" % winner.display_name, Color.WHITE)
		audio.play("lose")
	_update_hud()
	await get_tree().create_timer(3.0).timeout
	if round_state != "round_end":
		return
	if int(scores[winner]) >= WIN_SCORE:
		_end_match(winner)
	else:
		start_round()


func _on_round_timeout() -> void:
	var survivors: Array[Gorilla] = []
	for g in gorillas:
		if not g.is_infected:
			survivors.append(g)
	if survivors.is_empty():
		return
	# The survivor farthest from any lava monkey wins
	var best: Gorilla = survivors[0]
	var best_d := -1.0
	for s in survivors:
		var d := _dist_to_nearest_lava(s)
		if d > best_d:
			best_d = d
			best = s
	_end_round(best)


func _end_match(winner: Gorilla) -> void:
	round_state = "match_end"
	controls.visible = false
	player.camera_active = false
	if winner == player:
		hud.show_match_end("VOCÊ VENCEU!", "Você é o Rei dos Gorilas!")
		audio.play("win")
	else:
		hud.show_match_end("%s VENCEU" % winner.display_name.to_upper(), "O lava monkey dominou a selva...")
		audio.play("lose")


# ---------------------------------------------------------------------- HUD

func _update_hud() -> void:
	var infected := 0
	for g in gorillas:
		if g.is_infected:
			infected += 1
	hud.set_status(infected, gorillas.size() - infected)
	hud.set_timer(maxf(round_timer, 0.0))
	var sorted := gorillas.duplicate()
	sorted.sort_custom(func(a: Gorilla, b: Gorilla) -> bool: return int(scores[a]) > int(scores[b]))
	var lines := PackedStringArray()
	for g in sorted:
		var prefix := ">> " if g == player else "   "
		lines.append("%s%s: %d" % [prefix, g.display_name, int(scores[g])])
	hud.set_scores(lines)


# ------------------------------------------------------------------ helpers

func get_gorillas() -> Array[Gorilla]:
	return gorillas


func get_random_high_point() -> Vector3:
	if _high_points.is_empty():
		return Vector3.ZERO
	var p: Vector3 = _high_points[_rng.randi_range(0, _high_points.size() - 1)]
	return p + Vector3(_rng.randf_range(-2.0, 2.0), 0.0, _rng.randf_range(-2.0, 2.0))


func clamp_to_map(p: Vector3) -> Vector3:
	p.x = clampf(p.x, -MAP_HALF + 3.0, MAP_HALF - 3.0)
	p.z = clampf(p.z, -MAP_HALF + 3.0, MAP_HALF - 3.0)
	return p


func _dist_to_nearest_lava(g: Gorilla) -> float:
	var best := INF
	for o in gorillas:
		if o != g and o.is_infected:
			best = minf(best, g.global_position.distance_to(o.global_position))
	return best


func _spawn_tag_particles(pos: Vector3) -> void:
	var p := CPUParticles3D.new()
	p.amount = 26
	p.lifetime = 0.7
	p.one_shot = true
	p.explosiveness = 0.9
	p.direction = Vector3(0, 1, 0)
	p.spread = 180.0
	p.initial_velocity_min = 3.0
	p.initial_velocity_max = 6.5
	p.gravity = Vector3(0, -10, 0)
	p.scale_amount_min = 0.07
	p.scale_amount_max = 0.15
	var mesh := BoxMesh.new()
	mesh.size = Vector3.ONE
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(1.0, 0.5, 0.1)
	mat.emission_enabled = true
	mat.emission = Color(1.0, 0.4, 0.05)
	mat.emission_energy_multiplier = 2.0
	mesh.material = mat
	p.draw_pass_1 = mesh
	add_child(p)
	p.global_position = pos + Vector3(0, 1.3, 0)
	p.emitting = true
	get_tree().create_timer(1.4).timeout.connect(p.queue_free)
