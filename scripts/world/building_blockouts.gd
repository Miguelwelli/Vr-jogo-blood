class_name BuildingBlockouts
extends Node3D
## BuildingBlockouts — the explorable village + landmarks of the map.
##
## Everything is merged into a handful of ArrayMeshes (one for opaque geometry,
## one per accent material) with matching trimesh collision, so the entire town
## costs a few draw calls. Houses are hollow and walkable (doorway + interior),
## the tower has a spiral staircase of ramps the player can climb, and the
## abandoned factory provides vertical combat arenas.

const HOUSE_WALL := Color(0.90, 0.86, 0.76)
const HOUSE_WALL_B := Color(0.82, 0.73, 0.58)
const HOUSE_TRIM := Color(0.36, 0.30, 0.26)
const ROOF_A := Color(0.72, 0.28, 0.24)
const ROOF_B := Color(0.24, 0.36, 0.52)
const ROOF_C := Color(0.28, 0.44, 0.34)
const WOOD := Color(0.46, 0.32, 0.20)
const METAL := Color(0.52, 0.55, 0.58)
const CONCRETE := Color(0.66, 0.65, 0.61)
const GLASS := Color(0.36, 0.56, 0.66)

@export var terrain: TerrainGenerator
@export var spawn_origin := Vector2.ZERO

var _batch: MeshBatcher = MeshBatcher.new()
var _collision_faces := PackedVector3Array()
var _rng := RandomNumberGenerator.new()
var _town_center := Vector2.ZERO


func _ready() -> void:
	_rng.seed = 4242
	if terrain == null:
		terrain = get_parent().find_child("Terrain", true, false) as TerrainGenerator
	_town_center = spawn_origin + Vector2(30, -14)
	_register_flats()
	_build_town()
	_build_tower()
	_build_factory()
	_build_ruins()
	_build_bridges()
	_commit()


func _register_flats() -> void:
	if terrain == null:
		return
	terrain._flats.clear()
	terrain.add_flat_area(_town_center, 42.0, terrain.sample_height(_town_center.x, _town_center.y) + 0.4, 26.0)
	terrain.add_flat_area(spawn_origin, 20.0, terrain.sample_height(spawn_origin.x, spawn_origin.y), 18.0)
	var tower_pos := Vector2(-88, 64)
	terrain.add_flat_area(tower_pos, 12.0, terrain.sample_height(tower_pos.x, tower_pos.y) + 0.2, 14.0)
	var factory_pos := Vector2(96, 78)
	terrain.add_flat_area(factory_pos, 26.0, terrain.sample_height(factory_pos.x, factory_pos.y) + 0.2, 18.0)
	var ruins_pos := Vector2(-70, -86)
	terrain.add_flat_area(ruins_pos, 20.0, terrain.sample_height(ruins_pos.x, ruins_pos.y) + 0.2, 16.0)
	terrain.rebuild()


# ------------------------------------------------------------------ helpers
func _height(x: float, z: float) -> float:
	return terrain.sample_height(x, z) if terrain != null else 0.0


func _box(center: Vector3, size: Vector3, color: Color, top: Color = Color(0, 0, 0, 0), collide: bool = true) -> void:
	_batch.add_box(Transform3D.IDENTITY, center, size, color, top)
	if collide:
		_add_box_collision(Transform3D(Basis(), center), size)


func _add_box_collision(xform: Transform3D, size: Vector3) -> void:
	var h := size * 0.5
	var local := [
		Vector3(-h.x, -h.y, -h.z), Vector3(h.x, -h.y, -h.z), Vector3(h.x, -h.y, h.z), Vector3(-h.x, -h.y, h.z),
		Vector3(-h.x, h.y, -h.z), Vector3(h.x, h.y, -h.z), Vector3(h.x, h.y, h.z), Vector3(-h.x, h.y, h.z),
	]
	var p: Array[Vector3] = []
	for v in local:
		p.append(xform * v)
	# bottom, top, +x, -x, +z, -z (same winding as LowPolyMesh boxes)
	var faces := [
		[0, 1, 2, 3], [4, 7, 6, 5], [1, 5, 6, 2], [0, 3, 7, 4], [3, 2, 6, 7], [0, 4, 5, 1],
	]
	for f in faces:
		var a: Vector3 = p[f[0]]
		var b: Vector3 = p[f[1]]
		var c: Vector3 = p[f[2]]
		var d: Vector3 = p[f[3]]
		_collision_faces.append(a)
		_collision_faces.append(b)
		_collision_faces.append(c)
		_collision_faces.append(a)
		_collision_faces.append(c)
		_collision_faces.append(d)


func _add_quad_collision(a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	_collision_faces.append(a)
	_collision_faces.append(b)
	_collision_faces.append(c)
	_collision_faces.append(a)
	_collision_faces.append(c)
	_collision_faces.append(d)


## Building with two levels, doorway and windows; returns the roof height.
func _house(center: Vector2, yaw: float, size: Vector2, height: float, wall_color: Color, roof_color: Color, two_storeys: bool = false) -> void:
	var y := _height(center.x, center.y)
	var xform := Transform3D(Basis(Vector3.UP, yaw), Vector3(center.x, y, center.y))
	var w := size.x * 0.5
	var d := size.y * 0.5
	var t := 0.32
	var h := height
	## Foundation
	y = maxf(y, terrain.water_level + 0.2) if terrain else y
	## Storey floor
	var floor_size := Vector3(size.x, 0.3, size.y)
	_batch.add_box(xform, Vector3(0, 0.15, 0), floor_size, CONCRETE.darkened(0.1))
	_add_box_collision(xform * Transform3D(Basis(), Vector3(0, 0.15, 0)), floor_size)
	## Second floor slab
	if two_storeys:
		for side in 4:
			var sx := 0.0
			var sz := 0.0
			if side == 0: sx = 0.0; sz = -d + 0.3
			elif side == 1: sx = 0.0; sz = d - 0.3
			elif side == 2: sx = -w + 0.3; sz = 0.0
			else: sx = w - 0.3; sz = 0.0
			## skip interior slab here, wall handles it
		_batch.add_box(xform, Vector3(0, h * 0.55, 0), Vector3(size.x - 0.7, 0.25, size.y - 0.7), CONCRETE)
		_add_box_collision(xform * Transform3D(Basis(), Vector3(0, h * 0.55, 0)), Vector3(size.x - 0.7, 0.25, size.y - 0.7))
	## Walls with doorway at -Z and windows at +X/-X
	_wall_with_hole(xform, Vector3(0, 0, -d + t * 0.5), Vector3(size.x, h, t), Vector2(1.5, 2.0), Vector2(0, 0), wall_color)
	_wall_with_windows(xform, Vector3(0, 0, d - t * 0.5), Vector3(size.x, h, t), h, wall_color, 2)
	_wall_with_windows(xform, Vector3(-w + t * 0.5, 0, 0), Vector3(t, h, size.y), h, wall_color, 1)
	_wall_with_windows(xform, Vector3(w - t * 0.5, 0, 0), Vector3(t, h, size.y), h, wall_color, 1)
	## Roof
	var roof_h := 1.9
	var over := 0.35
	_batch.add_tri(xform, Vector3(-w - over, h, -d - over), Vector3(-w - over, h, d + over), Vector3(0, h + roof_h, 0), roof_color)
	_batch.add_tri(xform, Vector3(-w - over, h, d + over), Vector3(w + over, h, d + over), Vector3(0, h + roof_h, 0), roof_color.lightened(0.05))
	_batch.add_tri(xform, Vector3(w + over, h, d + over), Vector3(w + over, h, -d - over), Vector3(0, h + roof_h, 0), roof_color)
	_batch.add_tri(xform, Vector3(w + over, h, -d - over), Vector3(-w - over, h, -d - over), Vector3(0, h + roof_h, 0), roof_color.darkened(0.05))
	_add_quad_collision(xform * Vector3(-w - over, h, -d - over), xform * Vector3(w + over, h, -d - over), xform * Vector3(w + over, h, d + over), xform * Vector3(-w - over, h, d + over))


func _wall_with_hole(xform: Transform3D, center: Vector3, size: Vector3, hole: Vector2, hole_offset: Vector2, color: Color) -> void:
	var half_w := size.x * 0.5
	var left_w := half_w - (hole_offset.x + hole.x * 0.5)
	var right_w := half_w + (hole_offset.x - hole.x * 0.5)
	var door_w := hole.x
	var door_h := hole.y
	## Left and right segments
	if left_w > 0.01:
		var cx := -half_w + left_w * 0.5
		_batch.add_box(xform, center + Vector3(cx, size.y * 0.5, 0), Vector3(left_w, size.y, size.z), color)
		_add_box_collision(xform * Transform3D(Basis(), center + Vector3(cx, size.y * 0.5, 0)), Vector3(left_w, size.y, size.z))
	if right_w > 0.01:
		var cx2 := half_w - right_w * 0.5
		_batch.add_box(xform, center + Vector3(cx2, size.y * 0.5, 0), Vector3(right_w, size.y, size.z), color)
		_add_box_collision(xform * Transform3D(Basis(), center + Vector3(cx2, size.y * 0.5, 0)), Vector3(right_w, size.y, size.z))
	## Lintel above the door
	var lintel_h := size.y - door_h
	if lintel_h > 0.01:
		_batch.add_box(xform, center + Vector3(0, door_h + lintel_h * 0.5, 0), Vector3(door_w + 0.05, lintel_h, size.z), color)
		_add_box_collision(xform * Transform3D(Basis(), center + Vector3(0, door_h + lintel_h * 0.5, 0)), Vector3(door_w + 0.05, lintel_h, size.z))
	## Door frame accent
	_batch.add_box(xform, center + Vector3(-door_w * 0.5 - 0.06, door_h * 0.5, 0), Vector3(0.12, door_h, size.z * 1.08), WOOD, Color(0, 0, 0, 0))
	_batch.add_box(xform, center + Vector3(door_w * 0.5 + 0.06, door_h * 0.5, 0), Vector3(0.12, door_h, size.z * 1.08), WOOD, Color(0, 0, 0, 0))


func _wall_with_windows(xform: Transform3D, center: Vector3, size: Vector3, wall_h: float, color: Color, count: int) -> void:
	var horizontal := size.x > size.z
	var length := size.x if horizontal else size.z
	var seg := length / float(count * 2 + 1)
	## Solid pieces along the wall
	for i in count * 2 + 1:
		var offset := -length * 0.5 + seg * float(i) + seg * 0.5
		var piece_w := seg
		var pos := center
		if horizontal:
			pos.x += offset
		else:
			pos.z += offset
		var psize := Vector3(piece_w, wall_h, size.z) if horizontal else Vector3(size.x, wall_h, piece_w)
		_batch.add_box(xform, pos + Vector3(0, wall_h * 0.5, 0), psize, color)
		_add_box_collision(xform * Transform3D(Basis(), pos + Vector3(0, wall_h * 0.5, 0)), psize)
	## Window openings filler as glass panes (visually filled, no collision gap)
	for i in count:
		var offset_w := -length * 0.5 + seg * float(i * 2 + 1) + seg
		var wpos := center
		if horizontal:
			wpos.x += offset_w
		else:
			wpos.z += offset_w
		var wsize := Vector3(seg, wall_h, size.z * 0.4) if horizontal else Vector3(size.x * 0.4, wall_h, seg)
		_batch.add_box(xform, wpos + Vector3(0, wall_h * 0.55, 0), wsize, GLASS, Color(0, 0, 0, 0))
		## Frame
		_batch.add_box(xform, wpos + Vector3(0, wall_h * 0.55, 0), Vector3(seg * 1.04, 0.10, size.z * 1.02) if horizontal else Vector3(size.x * 1.02, 0.10, seg * 1.04), WOOD, Color(0, 0, 0, 0))
		_add_box_collision(xform * Transform3D(Basis(), wpos + Vector3(0, wall_h * 0.55, 0)), wsize)


# ------------------------------------------------------------------ landmarks
func _build_town() -> void:
	var c := _town_center
	## A ring of houses plus a main square with crates and a well.
	var layouts := [
		[Vector2(-22, -16), 0.1, Vector2(9, 8), HOUSE_WALL, ROOF_A, true],
		[Vector2(4, -20), -0.08, Vector2(10, 7), HOUSE_WALL_B, ROOF_B, false],
		[Vector2(24, -8), 0.3, Vector2(8, 9), HOUSE_WALL, ROOF_C, true],
		[Vector2(20, 16), -0.25, Vector2(11, 8), HOUSE_WALL_B, ROOF_A, false],
		[Vector2(-4, 20), 0.05, Vector2(9, 9), HOUSE_WALL, ROOF_B, true],
		[Vector2(-24, 12), -0.4, Vector2(8, 10), HOUSE_WALL_B, ROOF_C, false],
	]
	for layout in layouts:
		var local: Vector2 = layout[0]
		var pos := c + Vector2(local.x, local.y)
		var two_storeys: bool = layout[5]
		_house(pos, layout[1], layout[2], 5.6 if two_storeys else 3.2, layout[3], layout[4], two_storeys)
	## Central square: fountain and market stalls.
	var sq := Vector3(c.x, _height(c.x, c.y), c.y)
	_batch.add_cylinder(Transform3D(Basis(), sq), Vector3(0, 0.4, 0), 2.4, 2.2, 0.8, 8, CONCRETE)
	_batch.add_cylinder(Transform3D(Basis(), sq), Vector3(0, 0.55, 0), 1.9, 1.9, 0.15, 8, Color(0.35, 0.58, 0.66))
	_add_box_collision(Transform3D(Basis(), sq + Vector3(0, 0.45, 0)), Vector3(4.6, 0.9, 4.6))
	_batch.add_cylinder(Transform3D(Basis(), sq), Vector3(0, 1.4, 0), 0.3, 0.22, 1.8, 6, CONCRETE.darkened(0.1))
	for i in 4:
		var a := TAU * float(i) / 4.0 + 0.4
		var p := sq + Vector3(cos(a) * 7.5, 0, sin(a) * 7.5)
		_stall(p, -a)
	## Crates and barrels around the square give cover of different heights.
	for i in 10:
		var a := _rng.randf_range(0.0, TAU)
		var r := _rng.randf_range(5.0, 11.0)
		var p := sq + Vector3(cos(a) * r, 0, sin(a) * r)
		p.y = _height(p.x, p.z)
		var s := _rng.randf_range(0.7, 1.1)
		_batch.add_box(Transform3D(Basis(Vector3.UP, _rng.randf_range(0, TAU)), p + Vector3(0, s * 0.5, 0)), Vector3.ZERO, Vector3(s, s, s), WOOD.lerp(Color(0.58, 0.42, 0.26), _rng.randf()))
		_add_box_collision(Transform3D(Basis(), p + Vector3(0, s * 0.5, 0)), Vector3(s, s, s))
	## Perimeter stone wall on the south side (cover line + readable boundary).
	var wall_y := _height(c.x, c.y + 30.0)
	_box(Vector3(c.x, wall_y + 0.7, c.y + 30.0), Vector3(30.0, 1.4, 0.7), CONCRETE.darkened(0.08))
	_box(Vector3(c.x, wall_y + 2.1, c.y + 30.0), Vector3(14.0, 1.4, 0.7), CONCRETE)


func _stall(pos: Vector3, yaw: float) -> void:
	var xform := Transform3D(Basis(Vector3.UP, yaw), pos)
	_batch.add_box(xform, Vector3(0, 0.9, 0), Vector3(2.6, 0.22, 1.2), WOOD)
	_add_box_collision(xform * Transform3D(Basis(), Vector3(0, 0.9, 0)), Vector3(2.6, 0.22, 1.2))
	for i in 4:
		var sx := -1.1 if i % 2 == 0 else 1.1
		var sz := -0.45 if i < 2 else 0.45
		_batch.add_box(xform, Vector3(sx, 1.0, sz), Vector3(0.12, 2.0, 0.12), WOOD.darkened(0.1))
	var cloth_colors := [Color(0.82, 0.32, 0.28), Color(0.28, 0.52, 0.72), Color(0.88, 0.68, 0.22)]
	var cloth: Color = cloth_colors[_rng.randi_range(0, 2)]
	_batch.add_box(xform, Vector3(0, 2.15, 0), Vector3(3.0, 0.12, 1.6), cloth)


func _build_tower() -> void:
	var center := Vector2(-88, 64)
	var base := Vector3(center.x, _height(center.x, center.y), center.y)
	## Hexagonal ruin tower with three ramp flights climbing to a top platform.
	var tower_h := 16.0
	var r := 5.6
	## Pillars
	for i in 6:
		var a := TAU * float(i) / 6.0
		var p := base + Vector3(cos(a) * r, 0, sin(a) * r)
		_box(p + Vector3(0, tower_h * 0.5, 0), Vector3(1.1, tower_h, 1.1), CONCRETE)
	## Collar beams
	for i in 3:
		var y := 3.0 + i * 5.0
		for j in 6:
			var a0 := TAU * float(j) / 6.0
			var a1 := TAU * float(j + 1) / 6.0
			var p0 := base + Vector3(cos(a0) * r, y, sin(a0) * r)
			var p1 := base + Vector3(cos(a1) * r, y, sin(a1) * r)
			var mid := (p0 + p1) * 0.5
			var dir := (p1 - p0)
			var length := dir.length()
			var angle := atan2(dir.x, dir.z)
			var beam := Transform3D(Basis(Vector3.UP, angle), mid)
			_batch.add_box(beam, Vector3.ZERO, Vector3(0.4, 0.5, length), CONCRETE.darkened(0.12))
			_add_box_collision(beam, Vector3(0.4, 0.5, length))
	## Spiral ramps (climbable) inside the tower
	for i in 5:
		var a0 := TAU * float(i) / 5.0
		var a1 := a0 + 0.6
		var y0 := 1.0 + i * 3.0
		var y1 := y0 + 3.0
		var inner := 1.2
		var p0i := base + Vector3(cos(a0) * inner, y0, sin(a0) * inner)
		var p0o := base + Vector3(cos(a0) * (r - 0.8), y0, sin(a0) * (r - 0.8))
		var p1i := base + Vector3(cos(a1) * inner, y1, sin(a1) * inner)
		var p1o := base + Vector3(cos(a1) * (r - 0.8), y1, sin(a1) * (r - 0.8))
		_batch.add_quad(Transform3D.IDENTITY, p0i, p0o, p1o, p1i, CONCRETE.lightened(0.05))
		_add_quad_collision(p0i, p1i, p1o, p0o)
	## Top platform
	_box(base + Vector3(0, tower_h + 0.4, 0), Vector3(11.5, 0.6, 11.5), CONCRETE)
	## Broken parapet
	for i in 4:
		if i == 2:
			continue
		var a := TAU * float(i) / 4.0
		var p := base + Vector3(cos(a) * 5.2, tower_h + 1.4, sin(a) * 5.2)
		_box(p, Vector3(4.0, 1.4, 0.5), CONCRETE.darkened(0.06))


func _build_factory() -> void:
	var center := Vector2(96, 78)
	var y := _height(center.x, center.y)
	var origin := Vector3(center.x, y, center.y)
	## Main shed: 4 walls, no roof (open-air arena), catwalk and containers.
	var w := 16.0
	var d := 12.0
	var h := 6.0
	_box(origin + Vector3(-w * 0.5, h * 0.5, 0), Vector3(0.5, h, d), METAL.darkened(0.15))
	_box(origin + Vector3(w * 0.5, h * 0.5, 0), Vector3(0.5, h, d), METAL.darkened(0.15))
	_box(origin + Vector3(0, h * 0.5, -d * 0.5), Vector3(w, h, 0.5), METAL.darkened(0.1))
	_box(origin + Vector3(4.0, h * 0.5, d * 0.5), Vector3(w - 8.0, h, 0.5), METAL.darkened(0.1))
	## Catwalk (walkable elevated platform)
	_box(origin + Vector3(-2.0, 3.4, 2.0), Vector3(9.0, 0.3, 3.0), METAL)
	_box(origin + Vector3(-6.0, 1.7, 2.0), Vector3(0.3, 3.4, 0.3), METAL)
	_box(origin + Vector3(2.0, 1.7, 2.0), Vector3(0.3, 3.4, 0.3), METAL)
	## Ramp up to the catwalk
	var ramp := Transform3D(Basis(Vector3.RIGHT, deg_to_rad(-24.0)), origin + Vector3(2.0, 1.6, -1.6))
	_batch.add_box(ramp, Vector3.ZERO, Vector3(3.0, 0.3, 8.0), METAL)
	_add_box_collision(ramp, Vector3(3.0, 0.3, 8.0))
	## Shipping containers = solid cover.
	var containers := [
		[origin + Vector3(-11.0, 1.3, -8.0), 0.2, Color(0.72, 0.36, 0.26)],
		[origin + Vector3(9.0, 1.3, -7.0), -0.1, Color(0.28, 0.44, 0.58)],
		[origin + Vector3(-13.0, 1.3, 6.0), 0.5, Color(0.36, 0.52, 0.36)],
	]
	for c in containers:
		var xform := Transform3D(Basis(Vector3.UP, c[1]), c[0])
		_batch.add_box(xform, Vector3.ZERO, Vector3(6.0, 2.6, 2.6), c[2], Color(0, 0, 0, 0))
		_add_box_collision(xform, Vector3(6.0, 2.6, 2.6))
	## Smokestack landmark visible from across the map.
	_batch.add_cylinder(Transform3D(Basis(), origin + Vector3(12.0, 9.0, 8.0)), Vector3.ZERO, 1.6, 1.2, 18.0, 8, CONCRETE.darkened(0.2))
	_add_box_collision(Transform3D(Basis(), origin + Vector3(12.0, 9.0, 8.0)), Vector3(3.0, 18.0, 3.0))


func _build_ruins() -> void:
	var center := Vector2(-70, -86)
	var y := _height(center.x, center.y)
	var origin := Vector3(center.x, y, center.y)
	## Broken walls arranged as a maze/arena with cover at multiple heights.
	var walls := [
		[Vector3(-8, 1.2, -4), Vector3(7.0, 2.4, 0.6), 0.2],
		[Vector3(6, 1.6, -6), Vector3(0.6, 3.2, 6.5), -0.1],
		[Vector3(2, 0.9, 4), Vector3(8.0, 1.8, 0.6), 0.4],
		[Vector3(-5, 2.2, 7), Vector3(0.6, 4.4, 5.0), 0.15],
		[Vector3(-2, 2.6, -9), Vector3(4.0, 5.2, 0.6), 0.0],
	]
	for wdef in walls:
		var pos: Vector3 = origin + wdef[0]
		var size: Vector3 = wdef[1]
		var xform := Transform3D(Basis(Vector3.UP, wdef[2]), pos)
		_batch.add_box(xform, Vector3.ZERO, size, CONCRETE.darkened(0.05).lerp(HOUSE_WALL_B, 0.3))
		_add_box_collision(xform, size)
	## Fallen pillar
	var fallen := Transform3D(Basis(Vector3.UP, 0.8) * Basis(Vector3.RIGHT, deg_to_rad(90.0)), origin + Vector3(-9, 0.4, 6))
	_batch.add_cylinder(fallen, Vector3.ZERO, 0.4, 0.4, 6.0, 6, CONCRETE.darkened(0.1))
	_add_box_collision(fallen, Vector3(0.8, 6.0, 0.8))
	## Arch gate
	for side in [-1, 1]:
		_box(origin + Vector3(side * 3.6, 2.0, 0), Vector3(0.8, 4.0, 0.8), CONCRETE)
	_box(origin + Vector3(0, 4.2, 0), Vector3(8.0, 0.8, 0.9), CONCRETE.darkened(0.06))


func _build_bridges() -> void:
	## Two long wooden bridges connecting high grounds (nice construction vantage).
	var spots := [
		[Vector2(-30, -40), Vector2(8, -58)],
		[Vector2(40, 30), Vector2(58, 44)],
	]
	for spot in spots:
		var a: Vector2 = spot[0]
		var b: Vector2 = spot[1]
		var midpoint := (a + b) * 0.5
		var h := maxf(_height(a.x, a.y), _height(b.x, b.y)) + 1.2
		var dir := b - a
		var length := dir.length()
		var yaw := atan2(dir.x, dir.y)
		var xform := Transform3D(Basis(Vector3.UP, yaw), Vector3(midpoint.x, h, midpoint.y))
		_batch.add_box(xform, Vector3.ZERO, Vector3(2.4, 0.3, length), WOOD)
		_add_box_collision(xform, Vector3(2.4, 0.3, length))
		for side in [-1, 1]:
			_batch.add_box(xform, Vector3(side * 1.25, 0.6, 0), Vector3(0.12, 1.0, length), WOOD.darkened(0.1), Color(0, 0, 0, 0))


func _commit() -> void:
	var mesh: ArrayMesh = _batch.commit()
	if mesh == null:
		return
	var mat := LowPolyMesh.flat_material()
	var mi := MeshInstance3D.new()
	mi.name = "TownMesh"
	mi.mesh = mesh
	mi.material_override = mat
	mi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	add_child(mi)
	var body := StaticBody3D.new()
	body.name = "TownCollision"
	body.collision_layer = 1
	body.collision_mask = 0
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(_collision_faces)
	var col := CollisionShape3D.new()
	col.shape = shape
	body.add_child(col)
	add_child(body)
