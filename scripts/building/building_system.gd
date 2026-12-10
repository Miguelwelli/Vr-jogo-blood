class_name BuildingSystem
extends Node3D
## BuildingSystem — real-time modular construction with holo preview.
##
## Piece authoring (matches StructureLibrary): every piece lives inside a 2 m
## cell whose origin is its minimum corner; the game "cursor" is the world-space
## position where the piece is anchored (structure.cell == BuildingGrid.world_to_cell(cursor)).
##
## Placement intent (Fortnite-style):
##   WALL  -> cell beside the aim point, face turned toward the player
##   FLOOR -> cell under the aim point, slab top at the cell's base
##   RAMP  -> cell at the aim cell, ascending forward
##   ROOF  -> cell one level above the aim cell
##
## Features: holo preview with validity, 90° rotation, hold-to-turbo placement on
## walls/floors, piece edit (place a different type over an occupied cell),
## aim-to-remove, trimesh collision so the player climbs their own builds, and a
## cost hook ready for materials.

signal build_mode_changed(active: bool)
signal piece_selected(type: int)
signal rotation_changed(rot: int)
signal ghost_validity(valid: bool)
signal structure_placed(structure: BuiltStructure)
signal structure_removed(structure: BuiltStructure)
signal placement_denied(reason: String)

const GHOST_SHADER := """
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.35, 1.0, 0.75, 1.0);
uniform float scanline_speed = 1.6;
uniform float pulse = 1.0;
uniform float alpha_mul = 0.55;

varying vec3 local_pos;

void vertex() {
	local_pos = VERTEX;
}

void fragment() {
	float scan = 0.55 + 0.45 * sin(local_pos.y * 26.0 - TIME * scanline_speed * 6.0);
	vec3 grid = abs(fract(local_pos * 1.0) - 0.5);
	float edge = smoothstep(0.42, 0.5, max(max(grid.x, grid.y), grid.z));
	float rim = pow(1.0 - abs(dot(NORMAL, VIEW)), 1.6);
	float a = (0.16 + rim * 0.45 + edge * 0.35) * scan * alpha_mul * pulse;
	ALBEDO = tint.rgb * (0.8 + scan * 0.7 + rim * 0.8);
	ALPHA = clamp(a, 0.0, 0.85);
}
"""

const GRID_SHADER := """
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 tint : source_color = vec4(0.4, 1.0, 0.85, 1.0);
uniform float cell = 2.0;

void fragment() {
	vec3 wp = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec2 g = abs(fract(wp.xz / cell + 0.5) - 0.5) / fwidth(wp.xz / cell);
	float line = 1.0 - min(min(g.x, g.y), 1.0);
	ALBEDO = tint.rgb;
	ALPHA = line * 0.45 * tint.a;
}
"""

const MAX_BUILD_DISTANCE := 9.5
const RAY_DISTANCE := 40.0
const TURBO_INTERVAL := 0.16
const GRID_RADIUS := 12

@export var player: PlayerController
@export var camera_rig: ThirdPersonCamera
@export var terrain: TerrainGenerator
@export var structure_scene: PackedScene

var active := false
var selected_type: int = StructureLibrary.Type.WALL
var rotation_index := 0
var ghost_valid := false
var ghost_cell := Vector3i.ZERO

var grid := BuildingGrid.new()
var costs_enabled := false
var material_currency := 999
const COSTS := {
	StructureLibrary.Type.WALL: 10,
	StructureLibrary.Type.FLOOR: 10,
	StructureLibrary.Type.RAMP: 10,
	StructureLibrary.Type.ROOF: 12,
}

var _ghost_root: Node3D
var _ghost_mesh: MeshInstance3D
var _ghost_mat: ShaderMaterial
var _grid_mesh: MeshInstance3D
var _grid_mat: ShaderMaterial
var _structures_root: Node3D
var _turbo_timer := 0.0
var _last_cell := Vector3i(99999, 0, 0)
var _valid_color := Color(0.35, 1.0, 0.75)
var _invalid_color := Color(1.0, 0.32, 0.28)
var _pulse := 0.0
var _edit_mode := false


func _ready() -> void:
	_structures_root = Node3D.new()
	_structures_root.name = "Structures"
	add_child(_structures_root)
	_build_ghost()
	_build_grid_overlay()
	_set_ghost_type(selected_type)
	active = false
	visible = false


func _structure_scene() -> PackedScene:
	if structure_scene != null:
		return structure_scene
	return load("res://scenes/building/built_structure.tscn") as PackedScene


func _build_ghost() -> void:
	_ghost_root = Node3D.new()
	_ghost_root.name = "Ghost"
	add_child(_ghost_root)
	_ghost_mesh = MeshInstance3D.new()
	_ghost_mat = ShaderMaterial.new()
	var shader := Shader.new()
	shader.code = GHOST_SHADER
	_ghost_mat.shader = shader
	_ghost_mesh.material_override = _ghost_mat
	_ghost_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_ghost_mesh.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	_ghost_root.add_child(_ghost_mesh)
	_set_ghost_type(selected_type)


func _build_grid_overlay() -> void:
	_grid_mesh = MeshInstance3D.new()
	_grid_mesh.name = "GridOverlay"
	var plane := PlaneMesh.new()
	plane.size = Vector2(StructureLibrary.CELL * GRID_RADIUS * 2.0, StructureLibrary.CELL * GRID_RADIUS * 2.0)
	_grid_mesh.mesh = plane
	_grid_mat = ShaderMaterial.new()
	var shader := Shader.new()
	shader.code = GRID_SHADER
	_grid_mat.shader = shader
	_grid_mesh.material_override = _grid_mat
	_grid_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_grid_mesh.visible = false
	add_child(_grid_mesh)


func _set_ghost_type(type: int) -> void:
	var piece := StructureLibrary.get_piece(type)
	_ghost_mesh.mesh = piece["mesh"]
	_ghost_mesh.visible = true
	_update_ghost_transform()
	piece_selected.emit(type)


# ------------------------------------------------------------------ input
func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"toggle_build"):
		toggle_build_mode()
		get_viewport().set_input_as_handled()
		return
	if not active:
		return
	if event.is_action_pressed(&"build_rotate"):
		rotate_build()
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed(&"structure_wall"):
		select_type(StructureLibrary.Type.WALL)
	elif event.is_action_pressed(&"structure_floor"):
		select_type(StructureLibrary.Type.FLOOR)
	elif event.is_action_pressed(&"structure_ramp"):
		select_type(StructureLibrary.Type.RAMP)
	elif event.is_action_pressed(&"structure_roof"):
		select_type(StructureLibrary.Type.ROOF)
	elif event.is_action_pressed(&"build_delete"):
		_remove_at_aim()
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed(&"pause"):
		stop_build_mode()


func _process(delta: float) -> void:
	if not active:
		return
	_pulse += delta
	_update_target_cell()
	_update_ghost_transform()
	_update_grid_overlay()
	_handle_placement_actions(delta)
	_animate_ghost()


func _handle_placement_actions(delta: float) -> void:
	var confirm_down := InputBindings.get_trigger(&"build_confirm") > 0.5 or InputBindings.is_action(&"fire")
	var confirm_pressed := InputBindings.consume_action(&"build_confirm")
	## Touch UI calls `request_place()` directly; gamepad trigger keeps the action
	## stream identical by using the touch-action meta flag.
	if confirm_pressed:
		confirm_place()
		_turbo_timer = TURBO_INTERVAL
		return
	if confirm_down and ghost_valid:
		_turbo_timer -= delta
		if _turbo_timer <= 0.0:
			_turbo_timer = TURBO_INTERVAL
			confirm_place()
	elif not confirm_down:
		_turbo_timer = 0.0


# ------------------------------------------------------------------ targeting
func _update_target_cell() -> void:
	if camera_rig == null or player == null:
		return
	var camera := camera_rig.camera
	var space := get_world_3d().direct_space_state
	if space == null:
		return
	var origin := camera.global_position
	var dir := -camera.global_basis.z
	var query := PhysicsRayQueryParameters3D.create(origin, origin + dir * RAY_DISTANCE, 1 | 4 | 8)
	query.exclude = [player.get_rid()]
	var hit := space.intersect_ray(query)
	var hit_point: Vector3
	var hit_normal := Vector3.UP
	var hit_structure: BuiltStructure = null
	if hit.is_empty():
		var flat := dir
		flat.y = 0.0
		flat = flat.normalized()
		hit_point = player.global_position + flat * 3.5
		hit_structure = null
	else:
		hit_point = hit["position"]
		hit_normal = hit["normal"]
		var collider = hit.get("collider")
		if collider is BuiltStructure:
			hit_structure = collider

	var cell := _resolve_cell(hit_point, hit_normal, hit_structure)
	ghost_cell = cell
	ghost_valid = _validate(cell)
	ghost_validity.emit(ghost_valid)


func _resolve_cell(hit_point: Vector3, hit_normal: Vector3, hit_structure: BuiltStructure) -> Vector3i:
	## The anchor cell is derived from the surface we are aiming at.
	var aim_cell := BuildingGrid.world_to_cell(hit_point - hit_normal * 0.05)
	var axis := _snap_normal(hit_normal)
	if hit_structure != null:
		## Structure surfaces are exact; use the hit structure's own cell.
		aim_cell = hit_structure.cell
		if axis == Vector3.UP:
			aim_cell = hit_structure.cell
		elif axis == Vector3.DOWN:
			aim_cell = hit_structure.cell + Vector3i(0, -1, 0)
		else:
			aim_cell = hit_structure.cell
	match selected_type:
		StructureLibrary.Type.WALL:
			if hit_structure == null:
				var flat := Vector3(hit_normal.x, 0, hit_normal.z)
				if flat.length_squared() < 0.01:
					flat = -camera_rig.camera.global_basis.z
					flat.y = 0.0
				flat = flat.normalized()
				aim_cell = BuildingGrid.world_to_cell(hit_point + flat * 0.9)
				## Keep the wall on the player's side of the surface.
				if _wall_would_be_inside_player(aim_cell):
					aim_cell = BuildingGrid.world_to_cell(hit_point - flat * 0.9)
			return aim_cell
		StructureLibrary.Type.FLOOR:
			if hit_structure != null and axis == Vector3.UP:
				return aim_cell + Vector3i(0, 0, 0)
			return aim_cell
		StructureLibrary.Type.RAMP:
			if hit_structure != null and axis == Vector3.UP:
				return aim_cell
			return aim_cell
		StructureLibrary.Type.ROOF:
			if hit_structure != null:
				return aim_cell + Vector3i(0, 1, 0)
			return aim_cell
	return aim_cell


func _wall_would_be_inside_player(cell: Vector3i) -> bool:
	var c := Vector3(
		float(cell.x) * StructureLibrary.CELL + StructureLibrary.CELL * 0.5,
		float(cell.y) * StructureLibrary.CELL,
		float(cell.z) * StructureLibrary.CELL + StructureLibrary.CELL * 0.5
	)
	var p := player.global_position
	var horiz := Vector2(p.x - c.x, p.z - c.z).length()
	return horiz < 0.75 and p.y > c.y - 1.6 and p.y < c.y + StructureLibrary.CELL + 0.4


func _snap_normal(normal: Vector3) -> Vector3:
	var ax := absf(normal.x)
	var ay := absf(normal.y)
	var az := absf(normal.z)
	if ax >= ay and ax >= az:
		return Vector3(signf(normal.x), 0, 0)
	if ay >= ax and ay >= az:
		return Vector3(0, signf(normal.y), 0)
	return Vector3(0, 0, signf(normal.z))


func _validate(cell: Vector3i) -> bool:
	var anchor := BuildingGrid.cell_to_world(cell)
	var center := anchor + Vector3(StructureLibrary.CELL * 0.5, 0.0, StructureLibrary.CELL * 0.5)
	if player.global_position.distance_to(anchor + Vector3(0, 1.0, 0)) > MAX_BUILD_DISTANCE + 1.5:
		return false
	if terrain != null:
		var ground := terrain.sample_height(center.x, center.z)
		if anchor.y + StructureLibrary.CELL < ground - 0.5:
			return false
	if _wall_would_be_inside_player(cell) and selected_type == StructureLibrary.Type.WALL:
		return false
	if selected_type == StructureLibrary.Type.FLOOR and _floor_inside_player(cell):
		return false
	return true


func _floor_inside_player(cell: Vector3i) -> bool:
	var anchor := BuildingGrid.cell_to_world(cell)
	var p := player.global_position
	var inside_xz := p.x > anchor.x - 0.2 and p.x < anchor.x + StructureLibrary.CELL + 0.2 \
		and p.z > anchor.z - 0.2 and p.z < anchor.z + StructureLibrary.CELL + 0.2
	var overlaps_y := p.y > anchor.y - 1.7 and p.y < anchor.y + 0.5
	return inside_xz and overlaps_y


# ------------------------------------------------------------------ ghost
func _update_ghost_transform() -> void:
	if _ghost_root == null:
		return
	var base := BuildingGrid.cell_to_world(ghost_cell)
	_ghost_root.global_transform = Transform3D(Basis(Vector3.UP, _ghost_yaw()), base)
	var target_color := _valid_color if ghost_valid else _invalid_color
	_ghost_mat.set_shader_parameter("tint", target_color)


func _ghost_yaw() -> float:
	## Rotation is quantised to 90° steps. For each piece the "natural" facing
	## is derived from the player/camera so the first tap always does the
	## intuitive thing; the rotate button adds further 90° steps.
	var natural_steps := 0
	match selected_type:
		StructureLibrary.Type.WALL:
			## Turn the wall so its face points away from the player (the player
			## stands in front of the wall's -Z face when rot makes +Z outward).
			var local := player.global_position - BuildingGrid.cell_to_world(ghost_cell)
			local.y = 0.0
			var yaw := atan2(local.x, local.z)
			natural_steps = int(round(yaw / (PI * 0.5)))
		StructureLibrary.Type.RAMP:
			if camera_rig != null:
				natural_steps = int(round(camera_rig.yaw / (PI * 0.5)))
		_:
			natural_steps = 0
	return float(wrapi(natural_steps + rotation_index, 0, 4)) * PI * 0.5


func _animate_ghost() -> void:
	_ghost_mat.set_shader_parameter("pulse", 0.82 + sin(_pulse * 4.0) * 0.18)


func _update_grid_overlay() -> void:
	if _grid_mesh == null:
		return
	_grid_mesh.visible = true
	var level_y := float(ghost_cell.y) * StructureLibrary.CELL + 0.02
	var center := BuildingGrid.cell_to_world_center(ghost_cell)
	if terrain != null:
		var ground := terrain.sample_height(center.x, center.z)
		level_y = maxf(level_y, ground + 0.03)
	_grid_mesh.global_position = Vector3(center.x, level_y, center.z)
	_grid_mat.set_shader_parameter("tint", _valid_color if ghost_valid else _invalid_color)


# ------------------------------------------------------------------ public API
func toggle_build_mode() -> void:
	if active:
		stop_build_mode()
	else:
		start_build_mode()


func start_build_mode() -> void:
	if active:
		return
	active = true
	visible = true
	_set_ghost_type(selected_type)
	_ghost_root.visible = true
	_grid_mesh.visible = true
	if player != null:
		player.building = true
	Sfx.play(&"ui_confirm", -6.0, 1.15)
	build_mode_changed.emit(true)


func stop_build_mode() -> void:
	if not active:
		return
	active = false
	visible = false
	_ghost_root.visible = false
	_grid_mesh.visible = false
	if player != null:
		player.building = false
	build_mode_changed.emit(false)


func select_type(type: int) -> void:
	if type < 0 or type > 3:
		return
	selected_type = type
	rotation_index = 0
	rotation_changed.emit(rotation_index)
	_set_ghost_type(type)
	Sfx.play(&"ui_click", -12.0, 1.0)


func cycle_type() -> void:
	select_type((selected_type + 1) % 4)


func rotate_build() -> void:
	rotation_index = (rotation_index + 1) % 4
	rotation_changed.emit(rotation_index)
	Sfx.play(&"ui_click", -14.0, 1.35)


func request_place() -> void:
	if not active:
		return
	confirm_place()


func confirm_place() -> bool:
	if not active:
		return false
	if not ghost_valid:
		placement_denied.emit("Posição inválida")
		Sfx.play(&"build_denied", -8.0)
		Haptics.vibrate(20, 0.3)
		return false
	if costs_enabled and material_currency < COSTS.get(selected_type, 10):
		placement_denied.emit("Materiais insuficientes")
		Sfx.play(&"build_denied", -8.0)
		return false
	if grid.is_occupied(ghost_cell):
		_replace_piece(grid.get_at(ghost_cell))
		return true
	var structure := _spawn_structure(selected_type, ghost_cell, int(round(_ghost_yaw() / (PI * 0.5))))
	if structure == null:
		return false
	if costs_enabled:
		material_currency -= COSTS.get(selected_type, 10)
	MatchState.register_structure()
	structure_placed.emit(structure)
	Sfx.play(&"build_place", -7.0, randf_range(0.92, 1.08))
	Haptics.vibrate(14, 0.35)
	## Auto continue building adjacent floors/ramps toward the aim direction.
	return true


func _spawn_structure(type: int, cell: Vector3i, rot_steps: int) -> BuiltStructure:
	var scene := _structure_scene()
	var structure := scene.instantiate() as BuiltStructure
	if structure == null:
		return null
	structure.initialize(type, cell, rot_steps)
	structure.owner_id = 1
	structure.name = "Structure_%s_%d_%d_%d" % [StructureLibrary.short_name(type), cell.x, cell.y, cell.z]
	structure.position = BuildingGrid.cell_to_world(cell)
	structure.rotation.y = float(rot_steps) * PI * 0.5
	_structure_root_add(structure)
	grid.register(structure)
	structure.destroyed.connect(_on_structure_removed)
	return structure


func _structure_root_add(structure: BuiltStructure) -> void:
	_structures_root.add_child(structure)


func _replace_piece(existing: BuiltStructure) -> void:
	if existing.structure_type == selected_type:
		## Same type: no-op besides feedback (prevents accidental deletes).
		placement_denied.emit("Peça já existe")
		return
	var cell := existing.cell
	var rot_steps := int(round(_ghost_yaw() / (PI * 0.5)))
	grid.unregister(existing)
	existing.queue_free()
	var structure := _spawn_structure(selected_type, cell, rot_steps)
	if structure != null:
		structure_placed.emit(structure)
		Sfx.play(&"build_place", -7.0, 0.85)


func _remove_at_aim() -> void:
	var target := get_aimed_structure()
	if target == null:
		placement_denied.emit("Nenhuma peça na mira")
		return
	remove_structure(target)


func get_aimed_structure() -> BuiltStructure:
	if camera_rig == null or player == null:
		return null
	var camera := camera_rig.camera
	var space := get_world_3d().direct_space_state
	if space == null:
		return null
	var origin := camera.global_position
	var dir := -camera.global_basis.z
	var query := PhysicsRayQueryParameters3D.create(origin, origin + dir * (MAX_BUILD_DISTANCE + 6.0), 4)
	query.exclude = [player.get_rid()]
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return null
	var collider = hit.get("collider")
	if collider is BuiltStructure:
		return collider
	return null


func remove_structure(structure: BuiltStructure) -> void:
	if structure == null:
		return
	grid.unregister(structure)
	Sfx.play(&"build_place", -10.0, 0.6)
	structure_removed.emit(structure)
	structures_removed_feedback()
	structure.queue_free()


func structures_removed_feedback() -> void:
	Haptics.vibrate(18, 0.4)


func _on_structure_removed() -> void:
	pass


func remove_aimed_structure() -> void:
	_remove_at_aim()


func clear_all() -> void:
	for child in _structures_root.get_children():
		child.queue_free()
	grid.clear()


func structure_count() -> int:
	return grid.total_count()


func current_piece_name() -> String:
	return StructureLibrary.display_name(selected_type)


func set_active_state(state: bool) -> void:
	if state:
		start_build_mode()
	else:
		stop_build_mode()


func is_active() -> bool:
	return active


func set_rotation_index(steps: int) -> void:
	rotation_index = wrapi(steps, 0, 4)
	rotation_changed.emit(rotation_index)
