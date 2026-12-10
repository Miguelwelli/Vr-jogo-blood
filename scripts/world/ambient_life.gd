class_name AmbientLife
extends Node3D
## AmbientLife — cheap "living world" detail for mobile:
##   * birds circling the island (one node, a few instanced quads)
##   * a wind-blown flag on the tower and the factory (proves the pipeline is live)
##   * drifting clouds built from instanced flat ellipsoids
##   * water sparkle particles disabled by default (particle budget)

@export var terrain: TerrainGenerator
@export var bird_count := 14
@export var cloud_count := 10

var _birds: Array[Node3D] = []
var _clouds: Node3D
var _flags: Array[Node3D] = []
var _time := 0.0
var _wind := 0.0


func _ready() -> void:
	_build_clouds()
	_build_birds()
	_build_flags()


func _build_clouds() -> void:
	_clouds = Node3D.new()
	_clouds.name = "Clouds"
	add_child(_clouds)
	var rng := RandomNumberGenerator.new()
	rng.seed = 777
	var batch := MeshBatcher.new()
	for i in cloud_count:
		var center := Vector3(rng.randf_range(-170, 170), rng.randf_range(52, 74), rng.randf_range(-170, 170))
		var puffs := rng.randi_range(2, 4)
		for p in puffs:
			var off := Vector3(rng.randf_range(-9, 9), rng.randf_range(-2, 2), rng.randf_range(-6, 6))
			var r := rng.randf_range(5.0, 10.0)
			batch.add_icosphere(Transform3D(Basis(), center + off), Vector3.ZERO, r, Color(0.96, 0.98, 1.0, 0.9), 0.06)
	var mesh := batch.commit()
	if mesh == null:
		return
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(1, 1, 1, 0.82)
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_clouds.add_child(mi)


func _build_birds() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 913
	for i in bird_count:
		var bird := MeshInstance3D.new()
		var b := MeshBatcher.new()
		var wing := Color(0.18, 0.22, 0.28)
		b.add_tri(Transform3D.IDENTITY, Vector3(0, 0, 0.3), Vector3(-0.9, 0.18, -0.25), Vector3(-0.1, 0.05, -0.1), wing)
		b.add_tri(Transform3D.IDENTITY, Vector3(0, 0, 0.3), Vector3(0.1, 0.05, -0.1), Vector3(0.9, 0.18, -0.25), wing)
		b.add_tri(Transform3D.IDENTITY, Vector3(0, 0.02, 0.42), Vector3(-0.12, 0.02, -0.18), Vector3(0.12, 0.02, -0.18), wing.lightened(0.1))
		bird.mesh = b.commit()
		bird.material_override = LowPolyMesh.flat_material()
		bird.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		bird.set_meta("radius", rng.randf_range(40.0, 120.0))
		bird.set_meta("height", rng.randf_range(26.0, 44.0))
		bird.set_meta("speed", rng.randf_range(0.10, 0.26) * (1.0 if rng.randf() > 0.5 else -1.0))
		bird.set_meta("phase", rng.randf_range(0.0, TAU))
		add_child(bird)
		_birds.append(bird)


func _build_flags() -> void:
	var spots := [
		Vector3(-88, 0, 64),
		Vector3(96, 0, 78),
	]
	var colors := [Color(0.95, 0.45, 0.2), Color(0.3, 0.85, 0.75)]
	var index := 0
	for spot in spots:
		var y := terrain.sample_height(spot.x, spot.z) if terrain != null else 0.0
		var pole := MeshInstance3D.new()
		var b := MeshBatcher.new()
		b.add_cylinder(Transform3D.IDENTITY, Vector3(0, 5.0, 0), 0.07, 0.07, 10.0, 5, Color(0.6, 0.62, 0.66))
		pole.mesh = b.commit()
		pole.material_override = LowPolyMesh.flat_material()
		pole.position = Vector3(spot.x, y, spot.z)
		add_child(pole)
		var flag := MeshInstance3D.new()
		var fb := MeshBatcher.new()
		var c: Color = colors[index % colors.size()]
		fb.add_quad(Transform3D.IDENTITY, Vector3(0, 0, -1.1), Vector3(0, 0, 0), Vector3(0, -1.1, 0), Vector3(0, -1.1, -1.1), c)
		fb.add_quad(Transform3D.IDENTITY, Vector3(0, 0, 0), Vector3(0, 0, -1.1), Vector3(0, -1.1, -1.1), Vector3(0, -1.1, 0), c)
		flag.mesh = fb.commit()
		flag.material_override = LowPolyMesh.flat_material()
		flag.position = Vector3(spot.x, y + 9.6, spot.z)
		flag.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(flag)
		_flags.append(flag)
		index += 1


func _process(delta: float) -> void:
	_time += delta
	_wind = sin(_time * 0.7) * 0.35 + 0.55
	for bird in _birds:
		var radius: float = bird.get_meta("radius")
		var height: float = bird.get_meta("height")
		var speed: float = bird.get_meta("speed")
		var phase: float = bird.get_meta("phase")
		var a := phase + _time * speed
		var pos := Vector3(cos(a) * radius, height + sin(_time * 0.9 + phase) * 2.0, sin(a) * radius)
		bird.position = pos
		var dir := Vector3(-sin(a), 0, cos(a)) * signf(speed)
		bird.look_at(pos + dir, Vector3.UP)
		bird.rotate_object_local(Vector3.RIGHT, 0.18)
	for flag in _flags:
		flag.rotation.y = sin(_time * 2.1 + _wind * 3.0) * 0.22 + 0.3
		flag.rotation.z = sin(_time * 3.3) * 0.08
