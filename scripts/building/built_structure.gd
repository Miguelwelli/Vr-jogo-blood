class_name BuiltStructure
extends StaticBody3D
## BuiltStructure — one placed building piece.
##
## The piece occupies a 2 m grid cell and is authored as a wedge/panel in local
## space with its origin at the cell corner (bottom-min-X/min-Z) rotated in 90°
## steps. Collision is the same trimesh as the visual, so:
##   * the player can walk up ramps and across floors,
##   * roofs are climbable from above,
##   * walls block movement and bullets (layer 3),
##   * hitscan raycasts detect structures (for removal / future damage).
##
## Grid data used by BuildingSystem:
##   cell : Vector3i  (x, y_level, z) with x,z in cells and y_level in 2 m levels.
##          This is the cell whose *minimum* corner the node is placed at; the
##          piece geometry is authored inside [0..2] on X/Z and [0..2] on Y.
##   rot  : int 0..3 (90° steps; walls turn to face the player, ramps ascend
##          along the camera forward when placed)

signal damaged(current: float)
signal destroyed

@export var structure_type: int = StructureLibrary.Type.WALL
@export var cell := Vector3i.ZERO
@export var rot := 0
@export var health := 100.0
@export var max_health := 100.0
@export var owner_id := 0
@export var supports_grid := true

var _visual: MeshInstance3D
var _shape: CollisionShape3D
var _material: StandardMaterial3D
var _built_anim := 0.0


func initialize(type: int, grid_cell: Vector3i, grid_rot: int) -> void:
	structure_type = type
	cell = grid_cell
	rot = grid_rot


func _ready() -> void:
	collision_layer = 4 # "Structure" layer
	collision_mask = 0
	add_to_group("built_structure")
	add_to_group("destructible")
	_build()
	_play_spawn_anim()


func set_meta_cell(grid_cell: Vector3i, grid_rot: int) -> void:
	cell = grid_cell
	rot = grid_rot


func _build() -> void:
	var piece := StructureLibrary.get_piece(structure_type)
	var mesh: ArrayMesh = piece["mesh"]
	var faces: PackedVector3Array = piece["collision_faces"]
	_material = LowPolyMesh.flat_material()
	_visual = MeshInstance3D.new()
	_visual.name = "Mesh"
	_visual.mesh = mesh
	_visual.material_override = _material
	_visual.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_visual.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	add_child(_visual)
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(faces)
	shape.backface_collision = true
	_shape = CollisionShape3D.new()
	_shape.name = "Collision"
	_shape.shape = shape
	add_child(_shape)
	health = StructureLibrary.max_health_for(structure_type)
	max_health = health


func _play_spawn_anim() -> void:
	if _visual == null:
		return
	_built_anim = 1.0
	_visual.scale = Vector3(1.0, 0.05, 1.0)
	_visual.position.y = -0.2
	var tween := create_tween()
	tween.set_parallel(true).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(_visual, "scale", Vector3.ONE, 0.22)
	tween.tween_property(_visual, "position", Vector3.ZERO, 0.22)


func take_damage(amount: float, _headshot: bool = false, _pos: Variant = null) -> void:
	health -= amount
	damaged.emit(health)
	_flash()
	if health <= 0.0:
		_destroy()


func _flash() -> void:
	if _material == null:
		return
	_material.albedo_color = Color(1.0, 0.55, 0.4)
	var tween := create_tween()
	tween.tween_property(_material, "albedo_color", Color.WHITE, 0.25)


func _destroy() -> void:
	destroyed.emit()
	var tween := create_tween()
	tween.tween_property(_visual, "scale", Vector3(1.15, 0.02, 1.15), 0.16)
	tween.parallel().tween_property(_visual, "position", Vector3(0, -0.15, 0), 0.16)
	tween.tween_callback(_finish_destroy)


func _finish_destroy() -> void:
	var p := get_parent()
	if p != null and p.has_method("remove_structure"):
		p.remove_structure(self)
	else:
		queue_free()


func set_ghost_style(is_valid: bool) -> void:
	## Used when re-using placed structures as editing previews.
	var color := Color(0.35, 1.0, 0.55, 0.5) if is_valid else Color(1.0, 0.35, 0.35, 0.5)
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = color
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.no_depth_test = false
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_visual.material_override = mat


func get_world_mesh() -> MeshInstance3D:
	return _visual
