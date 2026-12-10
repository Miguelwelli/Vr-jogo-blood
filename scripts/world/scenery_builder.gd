class_name SceneryBuilder
extends Node3D
## SceneryBuilder — instanced forests, rocks, grass and the training range.
##
## Vegetation is placed with a deterministic noise-driven scatter, then drawn
## with MultiMeshInstance3D per mesh variant (typically 20 draw calls for the
## whole island). Density follows the active graphics preset at build time and
## the far chunks are toggled by the DistanceStreamer.

@export var terrain: TerrainGenerator
@export var trees := 620
@export var rocks := 90
@export var bushes := 260
@export var grass_tufts := 900
@export var spawn_origin := Vector2.ZERO

const TREE_VARIANTS := 8

var _rng := RandomNumberGenerator.new()
var _trunks: Node3D


func _ready() -> void:
	_rng.seed = 99001
	if terrain == null:
		terrain = get_parent().find_child("Terrain", true, false) as TerrainGenerator
	_trunks = Node3D.new()
	_trunks.name = "Vegetation"
	add_child(_trunks)
	_build_forests()
	_build_rocks_and_bushes()
	_build_grass()
	_build_field_targets()


func _profile_density() -> float:
	var profile: Dictionary = GameSettings.profile()
	return float(profile["props"])


func forest_positions(count: int, min_dist_from_spawn: float) -> Array[Vector2]:
	var result: Array[Vector2] = []
	var attempts := 0
	var half := terrain.map_size * 0.47
	while result.size() < count and attempts < count * 26:
		attempts += 1
		var p := Vector2(_rng.randf_range(-half, half), _rng.randf_range(-half, half))
		if p.distance_to(spawn_origin) < min_dist_from_spawn:
			continue
		var d := p.length()
		if d > half:
			continue
		if terrain.slope_at(p.x, p.y) < 0.82:
			continue
		var h := terrain.sample_height(p.x, p.y)
		if h < terrain.water_level + 0.7:
			continue
		## Forest clusters from noise; keeps open fields readable.
		var density := terrain._noise_medium.get_noise_2d(p.x * 0.55, p.y * 0.55) * 0.5 + 0.5
		if _rng.randf() > density * 1.15:
			continue
		## Keep the town/landmarks clear.
		if _near_landmark(p):
			continue
		result.append(p)
	return result


func _near_landmark(p: Vector2) -> bool:
	var landmarks := [
		[spawn_origin + Vector2(30, -14), 46.0],
		[spawn_origin, 17.0],
		[Vector2(96, 78), 30.0],
		[Vector2(-88, 64), 16.0],
		[Vector2(-70, -86), 26.0],
		[Vector2(0, -30), 30.0],
	]
	for l in landmarks:
		if p.distance_to(l[0]) < l[1]:
			return true
	return false


func _build_forests() -> void:
	var density := _profile_density()
	var count := int(trees * density)
	var positions := forest_positions(count, 18.0)
	var style_for_variant := [0, 0, 0, 0, 1, 1, 2, 3]
	var mesh_for_variant := [1, 7, 13, 21, 20, 24, 40, 5]
	var buckets: Array = []
	for i in TREE_VARIANTS:
		buckets.append([])
	for p in positions:
		var variant := _rng.randi_range(0, TREE_VARIANTS - 1)
		buckets[variant].append(p)
	for variant in TREE_VARIANTS:
		_add_tree_chunks(variant, int(style_for_variant[variant]), int(mesh_for_variant[variant]), buckets[variant])


## Trees are split into spatial chunks so the DistanceStreamer can cull them.
func _add_tree_chunks(variant: int, style: int, mesh_seed: int, positions: Array) -> void:
	if positions.is_empty():
		return
	var mesh: ArrayMesh
	if style == 0:
		mesh = PropLibrary.pine_tree(mesh_seed)
	elif style == 1:
		mesh = PropLibrary.round_tree(mesh_seed)
	elif style == 2:
		mesh = PropLibrary.palm_tree(mesh_seed)
	else:
		mesh = PropLibrary.dead_tree(mesh_seed)
	var buckets := {}
	var chunk := 64.0
	for p in positions:
		var key := Vector2i(floori(p.x / chunk), floori(p.y / chunk))
		if not buckets.has(key):
			buckets[key] = []
		buckets[key].append(p)
	var index := 0
	for key in buckets:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = mesh
		var list: Array = buckets[key]
		mm.instance_count = list.size()
		for i in list.size():
			var p: Vector2 = list[i]
			var y := terrain.sample_height(p.x, p.y) - 0.15
			var s := _rng.randf_range(0.82, 1.32)
			var basis := Basis(Vector3.UP, _rng.randf_range(0.0, TAU)).scaled(Vector3(s, s * _rng.randf_range(0.92, 1.12), s))
			mm.set_instance_transform(i, Transform3D(basis, Vector3(p.x, y, p.y)))
		var mmi := MultiMeshInstance3D.new()
		mmi.name = "Trees_%d_%d" % [variant, index]
		index += 1
		mmi.multimesh = mm
		mmi.material_override = LowPolyMesh.flat_material()
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		mmi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
		mmi.add_to_group("streamed_prop")
		_trunks.add_child(mmi)


func _build_rocks_and_bushes() -> void:
	var density := _profile_density()
	var half := terrain.map_size * 0.46
	var rock_list: Array[Vector2] = []
	for i in int(rocks * density):
		var p := Vector2(_rng.randf_range(-half, half), _rng.randf_range(-half, half))
		if terrain.sample_height(p.x, p.y) < terrain.water_level + 0.2:
			continue
		if _near_landmark(p):
			continue
		rock_list.append(p)
	var bush_list: Array[Vector2] = []
	for i in int(bushes * density):
		var p := Vector2(_rng.randf_range(-half, half), _rng.randf_range(-half, half))
		if terrain.sample_height(p.x, p.y) < terrain.water_level + 0.5:
			continue
		if p.distance_to(spawn_origin) < 12.0:
			continue
		bush_list.append(p)
	for v in 4:
		var subset: Array[Vector2] = []
		for i in range(v, rock_list.size(), 4):
			subset.append(rock_list[i])
		if subset.is_empty():
			continue
		_add_multimesh(PropLibrary.rock(v + 100), subset, "Rocks", false)
	for v in 3:
		var subset: Array[Vector2] = []
		for i in range(v, bush_list.size(), 3):
			subset.append(bush_list[i])
		if subset.is_empty():
			continue
		_add_multimesh(PropLibrary.bush(v + 200), subset, "Bushes", false)


func _add_multimesh(mesh: ArrayMesh, positions: Array, node_name: String, shadows: bool) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = positions.size()
	for i in positions.size():
		var p: Vector2 = positions[i]
		var y := terrain.sample_height(p.x, p.y) - 0.08
		var basis := Basis(Vector3.UP, _rng.randf_range(0.0, TAU)).scaled(Vector3.ONE * _rng.randf_range(0.75, 1.4))
		mm.set_instance_transform(i, Transform3D(basis, Vector3(p.x, y, p.y)))
	var mmi := MultiMeshInstance3D.new()
	mmi.name = node_name
	mmi.multimesh = mm
	mmi.material_override = LowPolyMesh.flat_material()
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	_trunks.add_child(mmi)


func _build_grass() -> void:
	if not GameSettings.profile()["grass"]:
		return
	var half := terrain.map_size * 0.42
	var list: Array[Vector2] = []
	for i in grass_tufts:
		var p := Vector2(_rng.randf_range(-half, half), _rng.randf_range(-half, half))
		var h := terrain.sample_height(p.x, p.y)
		if h < terrain.water_level + 0.8:
			continue
		if terrain.slope_at(p.x, p.y) < 0.9:
			continue
		list.append(p)
	if list.is_empty():
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = PropLibrary.grass_tuft(7)
	mm.instance_count = list.size()
	for i in list.size():
		var p: Vector2 = list[i]
		var y := terrain.sample_height(p.x, p.y)
		var basis := Basis(Vector3.UP, _rng.randf_range(0.0, TAU)).scaled(Vector3.ONE * _rng.randf_range(0.7, 1.5))
		mm.set_instance_transform(i, Transform3D(basis, Vector3(p.x, y, p.y)))
	var mmi := MultiMeshInstance3D.new()
	mmi.name = "Grass"
	mmi.multimesh = mm
	mmi.material_override = LowPolyMesh.flat_material()
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mmi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	add_child(mmi)


## Training range near the spawn: five lane targets with wooden cover.
func _build_field_targets() -> void:
	var center := spawn_origin + Vector2(0, -30)
	var target_scene := preload("res://scenes/targets/training_target.tscn")
	for lane in 5:
		var x := center.x - 14.0 + lane * 7.0
		var z := center.y - 8.0
		var y := terrain.sample_height(x, z)
		var target := target_scene.instantiate()
		target.position = Vector3(x, y, z)
		target.name = "RangeTarget%d" % (lane + 1)
		add_child(target)
		## Lane divider walls (cover to practise peeking).
		if lane < 4:
			var wx := x + 3.5
			var wy := terrain.sample_height(wx, z + 2.0)
			_add_cover(Vector3(wx, wy, z + 2.0), Vector3(0.4, 1.5, 4.0))
		add_child(_lane_marker(Vector3(x, y + 0.02, center.y + 2.0)))
	## Range sign + ammo crate.
	var sign_x := center.x
	var sign_z := center.y + 6.0
	var sign_y := terrain.sample_height(sign_x, sign_z)
	_add_cover(Vector3(sign_x, sign_y + 2.2, sign_z), Vector3(6.0, 0.25, 0.25))
	_add_cover(Vector3(sign_x - 3.0, sign_y + 1.1, sign_z), Vector3(0.25, 2.2, 0.25))
	_add_cover(Vector3(sign_x + 3.0, sign_y + 1.1, sign_z), Vector3(0.25, 2.2, 0.25))


func _add_cover(pos: Vector3, size: Vector3) -> void:
	var batch := MeshBatcher.new()
	batch.add_box(Transform3D.IDENTITY, Vector3.ZERO, size, Color(0.55, 0.43, 0.30))
	var mi := MeshInstance3D.new()
	mi.mesh = batch.commit()
	mi.material_override = LowPolyMesh.flat_material()
	mi.position = pos
	add_child(mi)
	var body := StaticBody3D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = size
	shape.shape = box
	body.add_child(shape)
	body.position = pos
	add_child(body)


func _lane_marker(pos: Vector3) -> Node3D:
	var batch := MeshBatcher.new()
	batch.add_box(Transform3D.IDENTITY, Vector3(0, 0.05, 0), Vector3(1.6, 0.1, 1.6), Color(0.95, 0.78, 0.24))
	var mi := MeshInstance3D.new()
	mi.mesh = batch.commit()
	mi.material_override = LowPolyMesh.flat_material()
	mi.position = pos
	return mi
