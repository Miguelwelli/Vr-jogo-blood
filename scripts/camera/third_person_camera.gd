class_name ThirdPersonCamera
extends Node3D
## ThirdPersonCamera — follow camera with orbit, zoom, collision and shake.
##
## Node layout: this node is the pivot (follows the player), a child SpringArm3D
## handles wall collision and a child Camera3D renders. Look input comes from
## InputBindings, so touch / gamepad / mouse all behave identically. Sensitivity
## is per-device and configurable in settings.

@export var target: PlayerController
@export var height := 1.62
@export var arm_length := 4.6
@export var min_arm_length := 2.2
@export var max_arm_length := 8.0
@export var shoulder_offset := 0.62
@export var min_pitch := -1.15
@export var max_pitch := 0.95
@export var follow_speed := 14.0
@export var look_smoothing := 22.0
@export var aim_zoom_mult := 0.55
@export var aim_shoulder_shift := 0.35

var yaw := 0.0
var pitch := -0.22
var spring_arm: SpringArm3D
var camera: Camera3D
var current_distance := 4.6
var trauma := 0.0
var aiming := false

var _desired_yaw := 0.0
var _desired_pitch := -0.22
var _collision_mask := 1 | 4
var _base_height := 1.62
var _shake_time := 0.0
var _fov_base := 74.0


func _ready() -> void:
	## The rig lives at the player's head but must keep *world* rotation: the body
	## turns to face the camera, so a parented rig would feed its own yaw back in.
	top_level = true
	_build()
	if target != null:
		global_position = target.global_position + Vector3(0, height, 0)
	_sync_rotation()


func _build() -> void:
	spring_arm = SpringArm3D.new()
	spring_arm.name = "SpringArm"
	spring_arm.spring_length = arm_length
	spring_arm.collision_mask = _collision_mask
	spring_arm.margin = 0.25
	var shape := SphereShape3D.new()
	shape.radius = 0.28
	spring_arm.shape = shape
	add_child(spring_arm)
	camera = Camera3D.new()
	camera.name = "Camera"
	camera.position = Vector3(shoulder_offset, 0.15, 0)
	camera.fov = _fov_base
	camera.near = 0.08
	camera.far = 320.0
	camera.current = true
	spring_arm.add_child(camera)


func _process(delta: float) -> void:
	if target == null:
		return
	_read_look(delta)
	_follow(delta)
	_apply_collision_zoom(delta)
	_apply_shake(delta)
	_update_fov(delta)


func _read_look(delta: float) -> void:
	var look := InputBindings.get_look_vector()
	var device := InputBindings.current_mode
	var sens := GameSettings.effective_sensitivity(device)
	## Gamepad axes are rate-based, touchpads are delta-based: scale accordingly.
	var rate := 2.9 * sens
	if device == InputBindings.Mode.TOUCH:
		rate = 3.2 * sens
	var invert := -1.0 if GameSettings.invert_look_y else 1.0
	_desired_yaw -= look.x * rate * delta
	_desired_pitch = clampf(_desired_pitch - look.y * rate * delta * invert, min_pitch, max_pitch)
	if target.building:
		## Building mode keeps the camera behind the player for precise placement.
		pass
	yaw = lerp_angle(yaw, _desired_yaw, clampf(look_smoothing * delta, 0.0, 1.0))
	pitch = lerpf(pitch, _desired_pitch, clampf(look_smoothing * delta, 0.0, 1.0))
	_sync_rotation()


## Snaps both the live and the desired angles (used by tests and by the spawn
## reset so the first frame after teleporting aims exactly where requested).
func snap_to(new_yaw: float, new_pitch: float) -> void:
	_desired_yaw = new_yaw
	_desired_pitch = clampf(new_pitch, min_pitch, max_pitch)
	yaw = _desired_yaw
	pitch = _desired_pitch
	_sync_rotation()


## Used by the touch camera area (absolute deltas in pixels-per-frame scaled).
func add_look_delta(delta_px: Vector2) -> void:
	var sens := GameSettings.touch_sensitivity * 0.0042
	_desired_yaw -= delta_px.x * sens
	var invert := -1.0 if GameSettings.invert_look_y else 1.0
	_desired_pitch = clampf(_desired_pitch - delta_px.y * sens * invert, min_pitch, max_pitch)


func _sync_rotation() -> void:
	rotation = Vector3(pitch, yaw, 0.0)


func _follow(delta: float) -> void:
	var desired := target.global_position + Vector3(0, height, 0)
	global_position = global_position.lerp(desired, clampf(follow_speed * delta, 0.0, 1.0))
	_base_height = height


func _apply_collision_zoom(delta: float) -> void:
	aiming = target.aiming
	var want_len := GameSettings.camera_distance
	if aiming:
		want_len *= aim_zoom_mult
	spring_arm.spring_length = lerpf(spring_arm.spring_length, want_len, clampf(10.0 * delta, 0.0, 1.0))
	var offset := shoulder_offset + (aim_shoulder_shift if aiming else 0.0)
	camera.position.x = lerpf(camera.position.x, offset, clampf(9.0 * delta, 0.0, 1.0))
	spring_arm.collision_mask = _collision_mask


func _update_fov(delta: float) -> void:
	var target_fov := _fov_base
	if target.sprinting and target.is_on_floor() and target.planar_velocity > 6.0:
		target_fov += 5.0
	if aiming:
		target_fov -= 16.0
	if target.building:
		target_fov -= 4.0
	camera.fov = lerpf(camera.fov, target_fov, clampf(7.0 * delta, 0.0, 1.0))


# ------------------------------------------------------------------ shake
func add_trauma(amount: float) -> void:
	trauma = clampf(trauma + amount, 0.0, 1.0)


func _apply_shake(delta: float) -> void:
	_shake_time += delta
	trauma = maxf(0.0, trauma - delta * 1.8)
	if trauma <= 0.0:
		camera.h_offset = 0.0
		camera.v_offset = 0.0
		return
	var shake := trauma * trauma
	camera.h_offset = sin(_shake_time * 47.0) * 0.09 * shake
	camera.v_offset = cos(_shake_time * 39.0) * 0.07 * shake


func set_sensitivity(_value: float) -> void:
	pass


func get_aim_point(max_distance: float = 220.0) -> Vector3:
	var origin := camera.global_position
	var dir := -camera.global_basis.z
	var space := get_world_3d().direct_space_state
	if space == null:
		return origin + dir * max_distance
	var query := PhysicsRayQueryParameters3D.create(origin, origin + dir * max_distance, 1 | 4 | 8)
	query.exclude = [target.get_rid()] if target != null else []
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return origin + dir * max_distance
	return hit["position"]


func camera_basis() -> Basis:
	return camera.global_basis
