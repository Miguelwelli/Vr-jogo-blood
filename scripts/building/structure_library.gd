class_name StructureLibrary
extends RefCounted
## StructureLibrary — the four modular building pieces (wall, floor, ramp, roof).
##
## Every piece is authored inside a 2 m x 2 m x 2 m cell with the node origin at
## the cell's minimum corner: X/Z run 0..2 and Y runs 0..2.
##   * Floor   : slab occupying y in [-0.14, 0]; its TOP is the cell's base plane
##               (floor cells align with the supporting cell top)
##   * Wall    : vertical panel on the cell's +Z edge, spanning X 0..2 and Y 0..2
##   * Ramp    : 2 m horizontal run rising 2 m, ascending toward +Z when rot=0.
##               45 degrees < the 48 degree character slide limit, so it is
##               always climbable; the walkable top is the exact collision face.
##   * Roof    : prism rising to a ridge at the cell centre along X (2 m tall)
##
## The visual mesh is a merged, batch-coloured ArrayMesh; collision is a precise
## ConcavePolygonShape3D generated from the very same triangles so the player can
## run up ramps and across floors exactly where the visuals are.

const CELL := 2.0

enum Type { WALL, FLOOR, RAMP, ROOF, NONE }

const TYPE_NAMES := ["Parede", "Piso", "Rampa", "Telhado"]
const TYPE_SHORT := ["PAREDE", "PISO", "RAMPA", "TELHADO"]

const COLOR_WALL := Color(0.42, 0.50, 0.62)
const COLOR_FLOOR := Color(0.56, 0.47, 0.36)
const COLOR_RAMP := Color(0.50, 0.56, 0.44)
const COLOR_ROOF := Color(0.62, 0.38, 0.33)
const COLOR_TRIM := Color(0.26, 0.30, 0.38)
const COLOR_EDGE := Color(1.0, 0.72, 0.25)

static var _cache: Dictionary = {}


## Returns {mesh: ArrayMesh, collision_faces: PackedVector3Array, aabb: AABB}
static func get_piece(type: int) -> Dictionary:
	if _cache.has(type):
		return _cache[type]
	var data := _build(type)
	_cache[type] = data
	return data


static func _build(type: int) -> Dictionary:
	var b := MeshBatcher.new()
	var faces := PackedVector3Array()
	var xform := Transform3D.IDENTITY
	var h := CELL * 0.5
	match type:
		Type.WALL:
			_build_wall(b, faces)
		Type.FLOOR:
			_build_floor(b, faces)
		Type.RAMP:
			_build_ramp(b, faces)
		Type.ROOF:
			_build_roof(b, faces)
		_:
			pass
	var mesh := b.commit()
	var aabb := AABB()
	if mesh != null:
		aabb = mesh.get_aabb()
	return {"mesh": mesh, "collision_faces": faces, "aabb": aabb, "xform": xform}


static func _add_face(faces: PackedVector3Array, a: Vector3, b: Vector3, c: Vector3) -> void:
	faces.append(a)
	faces.append(b)
	faces.append(c)


static func _add_quad_faces(faces: PackedVector3Array, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	_add_face(faces, a, b, c)
	_add_face(faces, a, c, d)


static func _build_wall(b: MeshBatcher, faces: PackedVector3Array) -> void:
	var c := CELL
	var t := 0.10
	## Panel on the +Z edge of the cell, spanning the full 2 m height.
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, c * 0.5, c - t), Vector3(c, c, t * 2.0), COLOR_WALL)
	## Frame + accent stripe give the wall its holographic-builder look.
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, c - 0.10, c - t * 3.0), Vector3(c * 0.94, 0.18, 0.05), COLOR_TRIM, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, 0.12, c - t * 3.0), Vector3(c * 0.94, 0.24, 0.05), COLOR_TRIM, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, c * 0.5, c - t * 3.0), Vector3(0.13, c * 0.84, 0.05), COLOR_EDGE, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(0.06, c * 0.5, c - t), Vector3(0.12, c, t * 2.2), COLOR_WALL.darkened(0.15))
	b.add_box(Transform3D.IDENTITY, Vector3(c - 0.06, c * 0.5, c - t), Vector3(0.12, c, t * 2.2), COLOR_WALL.darkened(0.15))
	## Collision: one double-sided panel plus a thin top ledge.
	_add_quad_faces(faces, Vector3(0, 0, c), Vector3(c, 0, c), Vector3(c, c, c), Vector3(0, c, c))
	_add_quad_faces(faces, Vector3(0, c, c - t * 2.0), Vector3(c, c, c - t * 2.0), Vector3(c, c, c), Vector3(0, c, c))


static func _build_floor(b: MeshBatcher, faces: PackedVector3Array) -> void:
	var c := CELL
	var th := 0.14
	## Slab whose TOP sits at y = 0 (the cell base), so floors stack flush.
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, -th * 0.5, c * 0.5), Vector3(c, th, c), COLOR_FLOOR)
	for i in 3:
		var z := c * float(i + 1) / 4.0
		b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, 0.004, z), Vector3(c * 0.98, 0.012, 0.05), COLOR_FLOOR.darkened(0.18), Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(0.06, 0.005, c * 0.5), Vector3(0.12, 0.014, c), COLOR_EDGE, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(c - 0.06, 0.005, c * 0.5), Vector3(0.12, 0.014, c), COLOR_EDGE, Color(0, 0, 0, 0))
	_add_quad_faces(faces, Vector3(0, 0, 0), Vector3(0, 0, c), Vector3(c, 0, c), Vector3(c, 0, 0))
	_add_quad_faces(faces, Vector3(0, -th, 0), Vector3(c, -th, 0), Vector3(c, -th, c), Vector3(0, -th, c))


static func _build_ramp(b: MeshBatcher, faces: PackedVector3Array) -> void:
	## Wedge: full cell footprint, walking surface rises along +Z from y=0 at the
	## low edge (z=0) to y=CELL at the high edge (z=CELL). y = z is a plane, so
	## the surface is walkable at a constant 45 degrees.
	var c := CELL
	var th := 0.16
	var top_a := Vector3(0, 0, 0)
	var top_b := Vector3(c, 0, 0)
	var top_c := Vector3(c, c, c)
	var top_d := Vector3(0, c, c)
	var bot_a := Vector3(0, -th, 0)
	var bot_b := Vector3(c, -th, 0)
	var bot_c := Vector3(c, c - th, c)
	var bot_d := Vector3(0, c - th, c)
	## Collision: slope, underside, both side triangles and the high-end riser.
	_add_quad_faces(faces, top_a, top_b, top_c, top_d)
	_add_quad_faces(faces, bot_a, bot_d, bot_c, bot_b)
	_add_face(faces, top_a, top_d, bot_d)
	_add_face(faces, top_a, bot_d, bot_a)
	_add_face(faces, top_b, bot_b, bot_c)
	_add_face(faces, top_b, bot_c, top_c)
	_add_quad_faces(faces, top_c, top_d, bot_d, bot_c)
	## Visuals: slope, sides and the riser at the top end.
	b.add_quad(Transform3D.IDENTITY, top_a, top_b, top_c, top_d, COLOR_RAMP)
	b.add_quad(Transform3D.IDENTITY, bot_a, bot_d, bot_c, bot_b, COLOR_RAMP.darkened(0.24))
	b.add_tri(Transform3D.IDENTITY, top_a, top_d, bot_d, COLOR_RAMP.darkened(0.16))
	b.add_tri(Transform3D.IDENTITY, top_a, bot_d, bot_a, COLOR_RAMP.darkened(0.16))
	b.add_tri(Transform3D.IDENTITY, top_b, bot_b, bot_c, COLOR_RAMP.darkened(0.16))
	b.add_tri(Transform3D.IDENTITY, top_b, bot_c, top_c, COLOR_RAMP.darkened(0.16))
	b.add_quad(Transform3D.IDENTITY, top_c, top_d, bot_d, bot_c, COLOR_RAMP.darkened(0.2))
	## Grip strips + side rails make the slope readable at a glance.
	for i in 5:
		var t := float(i) / 5.0 + 0.1
		var y := c * t
		var z := c * t
		b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, y + 0.012, z), Vector3(c * 0.9, 0.024, 0.10), COLOR_EDGE, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(0.05, c * 0.5, c * 0.5), Vector3(0.08, 0.10, c * 0.92), COLOR_TRIM, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(c - 0.05, c * 0.5, c * 0.5), Vector3(0.08, 0.10, c * 0.92), COLOR_TRIM, Color(0, 0, 0, 0))


static func _build_roof(b: MeshBatcher, faces: PackedVector3Array) -> void:
	## Gable roof: two slopes meeting at a ridge running along X, with a flat
	## underside at y = 0 so the piece sits flush on top of a wall level.
	var c := CELL
	var ridge := c * 0.66
	var th := 0.12
	var ridge_z := c * 0.5
	var front_a := Vector3(0, 0, 0)
	var front_b := Vector3(c, 0, 0)
	var back_a := Vector3(0, 0, c)
	var back_b := Vector3(c, 0, c)
	var high_a := Vector3(0, ridge, ridge_z)
	var high_b := Vector3(c, ridge, ridge_z)
	var under_a := Vector3(0, ridge - th, ridge_z)
	var under_b := Vector3(c, ridge - th, ridge_z)
	var under_front_a := Vector3(0, -th, 0)
	var under_front_b := Vector3(c, -th, 0)
	var under_back_a := Vector3(0, -th, c)
	var under_back_b := Vector3(c, -th, c)
	## Slopes.
	_add_quad_faces(faces, front_a, front_b, high_b, high_a)
	_add_quad_faces(faces, back_a, high_a, high_b, back_b)
	## Gable ends.
	_add_face(faces, front_a, high_a, back_a)
	_add_face(faces, front_b, back_b, high_b)
	## Underside slab (walkable from below) + eave edges.
	_add_quad_faces(faces, under_front_a, under_front_b, under_back_b, under_back_a)
	_add_quad_faces(faces, front_a, under_front_a, under_front_b, front_b)
	_add_quad_faces(faces, back_a, back_b, under_back_b, under_back_a)
	## Visuals match the collision exactly.
	b.add_quad(Transform3D.IDENTITY, front_a, front_b, high_b, high_a, COLOR_ROOF)
	b.add_quad(Transform3D.IDENTITY, back_a, high_a, high_b, back_b, COLOR_ROOF.darkened(0.06))
	b.add_tri(Transform3D.IDENTITY, front_a, high_a, back_a, COLOR_ROOF.darkened(0.14))
	b.add_tri(Transform3D.IDENTITY, front_b, back_b, high_b, COLOR_ROOF.darkened(0.14))
	b.add_quad(Transform3D.IDENTITY, under_front_a, under_back_a, under_back_b, under_front_b, COLOR_ROOF.darkened(0.3))
	b.add_quad(Transform3D.IDENTITY, front_a, under_front_a, under_front_b, front_b, COLOR_ROOF.darkened(0.24))
	b.add_quad(Transform3D.IDENTITY, back_a, back_b, under_back_b, under_back_a, COLOR_ROOF.darkened(0.24))
	## Ridge beam + eave trims.
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, ridge + 0.02, ridge_z), Vector3(c * 0.98, 0.09, 0.16), COLOR_TRIM, COLOR_TRIM)
	b.add_box(Transform3D.IDENTITY, Vector3(0.04, -th * 0.5, c * 0.5), Vector3(0.08, th, c), COLOR_EDGE, Color(0, 0, 0, 0))
	b.add_box(Transform3D.IDENTITY, Vector3(c - 0.04, -th * 0.5, c * 0.5), Vector3(0.08, th, c), COLOR_EDGE, Color(0, 0, 0, 0))
	## Ridge accent under the beam so both faces read as one origami roof.
	b.add_box(Transform3D.IDENTITY, Vector3(c * 0.5, ridge - th - 0.05, ridge_z), Vector3(c * 0.98, 0.06, 0.18), COLOR_TRIM.darkened(0.2), Color(0, 0, 0, 0))


static func display_name(type: int) -> String:
	if type >= 0 and type < TYPE_NAMES.size():
		return TYPE_NAMES[type]
	return "Estrutura"


static func short_name(type: int) -> String:
	if type >= 0 and type < TYPE_SHORT.size():
		return TYPE_SHORT[type]
	return "-"


static func color_for(type: int) -> Color:
	match type:
		Type.WALL:
			return COLOR_WALL
		Type.FLOOR:
			return COLOR_FLOOR
		Type.RAMP:
			return COLOR_RAMP
		Type.ROOF:
			return COLOR_ROOF
	return Color.WHITE


## Health used by the structure damage/removal system (supports future costs).
static func max_health_for(type: int) -> float:
	match type:
		Type.WALL:
			return 150.0
		Type.FLOOR:
			return 160.0
		Type.RAMP:
			return 140.0
		Type.ROOF:
			return 120.0
	return 100.0
