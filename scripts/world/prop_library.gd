class_name PropLibrary
extends RefCounted
## PropLibrary — procedural low-poly prop meshes built once and shared.
##
## Every tree/rock/house mesh is generated at boot from primitives and cached.
## SceneryBuilder then bathes them with MultiMeshInstance3D (instancing), which
## is the cheapest way to fill a 420 m map on a low-end device.
##
## All meshes are vertex-coloured and use the single world material.

const STYLE_PINE := 0
const STYLE_ROUND := 1
const STYLE_PALM := 2
const STYLE_BUSH := 3
const STYLE_DEAD := 4

static var _cache: Dictionary = {}


static func _mesh_from(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array) -> ArrayMesh:
	var mesh := LowPolyMesh.from_arrays(v, n, c, uv, idx)
	return mesh


## Stacked cones + trunk. variant adds gentle variation.
static func pine_tree(seed_value: int) -> ArrayMesh:
	var key := "pine_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var trunk_h := rng.randf_range(1.6, 2.4)
	var trunk_c := Color(0.36, 0.24, 0.16)
	LowPolyMesh.push_cylinder(v, n, c, uv, idx, Vector3(0, trunk_h * 0.5, 0), 0.16, 0.12, trunk_h, 5, trunk_c)
	var leaf := Color(0.16, 0.42, 0.24).lerp(Color(0.24, 0.52, 0.28), rng.randf())
	var layers := rng.randi_range(3, 4)
	var y := trunk_h * 0.72
	var radius := rng.randf_range(1.25, 1.7)
	for i in layers:
		var h := rng.randf_range(1.5, 2.0) * (1.0 - 0.13 * i)
		LowPolyMesh.push_cylinder(v, n, c, uv, idx, Vector3(0, y + h * 0.5, 0), radius, 0.02, h, 6, leaf.lerp(Color(0.32, 0.6, 0.3), 0.12 * i), leaf.lightened(0.10))
		y += h * 0.55
		radius *= 0.72
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


## Rounded canopy tree (broadleaf), good for brighter forest areas.
static func round_tree(seed_value: int) -> ArrayMesh:
	var key := "round_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var trunk_h := rng.randf_range(1.9, 2.8)
	LowPolyMesh.push_cylinder(v, n, c, uv, idx, Vector3(0, trunk_h * 0.5, 0), 0.20, 0.15, trunk_h, 5, Color(0.42, 0.29, 0.18))
	var canopy := Color(0.30, 0.56, 0.27).lerp(Color(0.48, 0.66, 0.28), rng.randf())
	var blobs := rng.randi_range(2, 3)
	for i in blobs:
		var offset := Vector3(rng.randf_range(-0.5, 0.5), trunk_h + rng.randf_range(0.2, 0.9) + i * 0.35, rng.randf_range(-0.5, 0.5))
		var radius := rng.randf_range(1.05, 1.55) * (1.0 - i * 0.18)
		LowPolyMesh.push_icosphere(v, n, c, uv, idx, offset, radius, canopy.darkened(0.06 * i), 0.06)
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


## Palm: curved trunk + fan leaves.
static func palm_tree(seed_value: int) -> ArrayMesh:
	var key := "palm_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var trunk_h := rng.randf_range(3.6, 5.2)
	var lean := rng.randf_range(-0.18, 0.18)
	var trunk_c := Color(0.52, 0.40, 0.26)
	var base := Vector3.ZERO
	for i in 4:
		var seg_h := trunk_h / 4.0
		var p := base + Vector3(lean * seg_h * i * 0.5, seg_h * 0.5, lean * seg_h * i * 0.3)
		LowPolyMesh.push_cylinder(v, n, c, uv, idx, p, 0.18 - i * 0.02, 0.16 - i * 0.02, seg_h, 5, trunk_c)
		base += Vector3(lean * seg_h * 0.5, seg_h, lean * seg_h * 0.3)
	var top := base + Vector3(0, 0.25, 0)
	var leaf_c := Color(0.27, 0.58, 0.30)
	var leaves := rng.randi_range(5, 7)
	for i in leaves:
		var a := TAU * float(i) / leaves + rng.randf_range(-0.2, 0.2)
		var dir := Vector3(cos(a), rng.randf_range(-0.18, 0.3), sin(a))
		LowPolyMesh.push_leaf_fan(v, n, c, uv, idx, top, dir, rng.randf_range(1.9, 2.5), 0.5, leaf_c)
	LowPolyMesh.push_icosphere(v, n, c, uv, idx, top, 0.28, Color(0.42, 0.32, 0.18), 0.0)
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


static func bush(seed_value: int) -> ArrayMesh:
	var key := "bush_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var base_c := Color(0.28, 0.50, 0.25).lerp(Color(0.40, 0.58, 0.26), rng.randf())
	for i in 3:
		var off := Vector3(rng.randf_range(-0.35, 0.35), 0.28 + rng.randf_range(0.0, 0.25), rng.randf_range(-0.35, 0.35))
		LowPolyMesh.push_icosphere(v, n, c, uv, idx, off, rng.randf_range(0.38, 0.58), base_c, 0.08)
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


static func rock(seed_value: int) -> ArrayMesh:
	var key := "rock_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var col := Color(0.48, 0.48, 0.46).lerp(Color(0.58, 0.55, 0.50), rng.randf())
	var sz := rng.randf_range(0.7, 1.8)
	LowPolyMesh.push_icosphere(v, n, c, uv, idx, Vector3(0, sz * 0.42, 0), sz, col, 0.22)
	if rng.randf() > 0.5:
		LowPolyMesh.push_icosphere(v, n, c, uv, idx, Vector3(sz * 0.6, sz * 0.25, sz * 0.2), sz * 0.55, col.darkened(0.08), 0.2)
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


static func dead_tree(seed_value: int) -> ArrayMesh:
	var key := "dead_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var col := Color(0.36, 0.30, 0.24)
	var trunk_h := rng.randf_range(2.4, 3.6)
	LowPolyMesh.push_cylinder(v, n, c, uv, idx, Vector3(0, trunk_h * 0.5, 0), 0.20, 0.10, trunk_h, 5, col)
	for i in 3:
		var a := TAU * float(i) / 3.0 + rng.randf_range(-0.3, 0.3)
		var dir := Vector3(cos(a) * 0.55, 1.0, sin(a) * 0.55).normalized()
		var start := Vector3(0, trunk_h * rng.randf_range(0.5, 0.85), 0)
		var mid := start + dir * trunk_h * 0.35
		var end := mid + Vector3(dir.x, 0.6, dir.z) * trunk_h * 0.18
		_push_branch(v, n, c, uv, idx, start, mid, 0.09, col)
		_push_branch(v, n, c, uv, idx, mid, end, 0.06, col.darkened(0.05))
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


static func _push_branch(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, a: Vector3, b: Vector3, radius: float, color: Color) -> void:
	var axis := (b - a).normalized()
	var up := Vector3.UP if absf(axis.dot(Vector3.UP)) < 0.95 else Vector3.RIGHT
	var side := axis.cross(up).normalized()
	var up2 := side.cross(axis).normalized()
	var ring := 4
	for i in ring:
		var a0 := TAU * float(i) / ring
		var a1 := TAU * float(i + 1) / ring
		var d0 := (side * cos(a0) + up2 * sin(a0)) * radius
		var d1 := (side * cos(a1) + up2 * sin(a1)) * radius
		LowPolyMesh.push_quad(v, n, c, uv, idx, a + d0, a + d1, b + d1 * 0.6, b + d0 * 0.6, color)
	LowPolyMesh.push_tri(v, n, c, uv, idx, a + (side * radius), a - side * radius, a + up2 * radius, color)


## Grass tuft (instanced, no shadow).
static func grass_tuft(seed_value: int) -> ArrayMesh:
	var key := "grass_%d" % seed_value
	if _cache.has(key):
		return _cache[key]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	var col := Color(0.40, 0.62, 0.27)
	for i in 4:
		var a := TAU * float(i) / 4.0 + rng.randf_range(-0.4, 0.4)
		var dir := Vector3(cos(a) * 0.35, 1.0, sin(a) * 0.35).normalized()
		var h := rng.randf_range(0.35, 0.7)
		LowPolyMesh.push_tri(v, n, c, uv, idx, Vector3(0, 0, 0), Vector3(cos(a) * 0.12, 0, sin(a) * 0.12), dir * h, col.lightened(rng.randf_range(-0.05, 0.12)))
	var mesh := _mesh_from(v, n, c, uv, idx)
	_cache[key] = mesh
	return mesh


static func clear_cache() -> void:
	_cache.clear()
