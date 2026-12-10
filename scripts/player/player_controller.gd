class_name PlayerController
extends CharacterBody3D
## PlayerController — the competitive-feeling third-person character controller.
##
## Movement model: velocity-target with separate ground/air acceleration and
## deceleration (responsive on the ground, floaty-but-controllable in the air),
## coyote time, jump buffering, a variable-height jump, sprint, crouch with
## capsule shrink, and a landing system that keeps the animation from sliding
## (animation speed is driven from actual horizontal speed, not input).
##
## Inputs are read from InputBindings so touch, gamepad and keyboard all produce
## the same gameplay results.

signal state_changed(new_state: int)
signal landed(impact: float)
signal jumped

const WALK_SPEED := 4.4
const RUN_SPEED := 6.6
const SPRINT_SPEED := 9.0
const CROUCH_SPEED := 2.3
const AIM_SPEED_MULT := 0.62
const BUILD_SPEED_MULT := 0.82

const GROUND_ACCEL := 48.0
const GROUND_DECEL := 58.0
const AIR_ACCEL := 17.0
const AIR_DECEL := 6.5
const JUMP_VELOCITY := 7.6
const GRAVITY := 24.0
const FALL_GRAVITY_MULT := 1.32
const MAX_FALL_SPEED := 34.0
const COYOTE_TIME := 0.12
const JUMP_BUFFER := 0.16
const TURN_SPEED := 13.5
const AIR_TURN_SPEED := 5.0
const SLOPE_MAX := 0.74
const PUSH_STRENGTH := 3.6
const ROTATION_OFFSET := 0.0

const CAPSULE_HEIGHT := 1.78
const CAPSULE_RADIUS := 0.36
const CROUCH_HEIGHT := 1.18

@export var camera_rig: Node3D
@export var rig: HumanoidRig
@export var auto_sprint_enabled := true

var move_input := Vector2.ZERO
var sprinting := false
var crouching := false
var aiming := false
var building := false
var controls_enabled := true
var movement_locked := false

var current_speed := 0.0
var planar_velocity := 0.0
var is_crouching := false
var _coyote := 0.0
var _jump_buffer := 0.0
var _was_grounded := true
var _land_timer := 0.0
var _footstep_timer := 0.0
var _capsule: CapsuleShape3D
var _collider: CollisionShape3D
var _air_time := 0.0
var _last_move_speed := 0.0

const STATE_GROUND := 0
const STATE_AIR := 1


func _ready() -> void:
	collision_layer = 2
	collision_mask = 1 | 4
	floor_max_angle = deg_to_rad(48.0)
	floor_snap_length = 0.4
	floor_stop_on_slope = true
	floor_constant_speed = true
	slide_on_ceiling = true
	_build_collider()
	if rig == null:
		rig = get_node_or_null("Rig") as HumanoidRig
	if camera_rig == null:
		camera_rig = get_node_or_null("CameraRig") as Node3D
	if rig != null:
		rig.footstep.connect(_on_footstep)


func _build_collider() -> void:
	_capsule = CapsuleShape3D.new()
	_capsule.radius = CAPSULE_RADIUS
	_capsule.height = CAPSULE_HEIGHT
	_collider = CollisionShape3D.new()
	_collider.name = "Collider"
	_collider.shape = _capsule
	_collider.position = Vector3(0, CAPSULE_HEIGHT * 0.5, 0)
	## Deferred: the world builds the player from inside its own _ready, so the
	## body is still "blocked" while the scene tree sets its children up.
	add_child.call_deferred(_collider)


func _physics_process(delta: float) -> void:
	_update_input()
	var grounded := is_on_floor()
	if grounded:
		_coyote = COYOTE_TIME
		_air_time = 0.0
	else:
		_coyote = maxf(0.0, _coyote - delta)
		_air_time += delta
	_jump_buffer = maxf(0.0, _jump_buffer - delta)
	if InputBindings.consume_action(&"jump") and controls_enabled and not movement_locked:
		_jump_buffer = JUMP_BUFFER

	_apply_gravity(delta, grounded)
	_apply_horizontal_movement(delta, grounded)
	_try_jump(delta, grounded)
	_update_crouch()
	move_and_slide()
	_resolve_pushing()
	_post_move(grounded)
	_update_rig(delta, grounded)
	_was_grounded = grounded


func _update_input() -> void:
	if not controls_enabled:
		move_input = Vector2.ZERO
		return
	move_input = InputBindings.get_move_vector()
	if move_input.length() < 0.12:
		move_input = Vector2.ZERO
	sprinting = InputBindings.is_action(&"sprint") or (auto_sprint_enabled and GameSettings.auto_sprint and move_input.length() > 0.75)
	crouching = InputBindings.is_action(&"crouch") and not building
	aiming = InputBindings.get_trigger(&"aim") > 0.4 and not building


func _apply_gravity(delta: float, grounded: bool) -> void:
	if grounded and velocity.y <= 0.0:
		velocity.y = 0.0
		return
	var g := GRAVITY
	if velocity.y < 0.0:
		g *= FALL_GRAVITY_MULT
	velocity.y = maxf(velocity.y - g * delta, -MAX_FALL_SPEED)


func target_speed() -> float:
	if is_crouching:
		return CROUCH_SPEED
	if building:
		return RUN_SPEED * BUILD_SPEED_MULT
	var s := SPRINT_SPEED if sprinting else RUN_SPEED
	if aiming:
		s = minf(s, WALK_SPEED) * AIM_SPEED_MULT * 1.6
	return s


func _apply_horizontal_movement(delta: float, grounded: bool) -> void:
	## Camera-relative desired direction.
	var basis := Basis.IDENTITY
	if camera_rig != null:
		basis = camera_rig.global_basis
	var forward := -basis.z
	forward.y = 0.0
	forward = forward.normalized()
	var right := basis.x
	right.y = 0.0
	right = right.normalized()
	var desired_dir := (right * move_input.x + forward * -move_input.y)
	var has_input := desired_dir.length_squared() > 0.001
	if has_input:
		desired_dir = desired_dir.normalized()

	var hv := Vector3(velocity.x, 0.0, velocity.z)
	var speed_target := target_speed() * (clampf(move_input.length(), 0.0, 1.0) if has_input else 0.0)
	var desired := desired_dir * speed_target
	var accel: float
	if grounded:
		accel = GROUND_ACCEL if has_input else GROUND_DECEL
	else:
		accel = AIR_ACCEL if has_input else AIR_DECEL
	var t := clampf(accel * delta / maxf(hv.distance_to(desired), 0.001), 0.0, 1.0)
	hv = hv.lerp(desired, t)
	## Extra ground friction to stop instantly when releasing (competitive feel).
	if grounded and not has_input:
		hv = hv.lerp(Vector3.ZERO, clampf(14.0 * delta, 0.0, 1.0))
	velocity.x = hv.x
	velocity.z = hv.z
	planar_velocity = hv.length()
	current_speed = planar_velocity
	_last_move_speed = speed_target

	## Rotate the body toward the movement direction (or camera when aiming).
	var target_angle := global_rotation.y
	if has_input:
		target_angle = atan2(desired_dir.x, desired_dir.z) + ROTATION_OFFSET
	elif aiming and camera_rig != null:
		target_angle = camera_rig.global_rotation.y + ROTATION_OFFSET
	var speed := TURN_SPEED if grounded else AIR_TURN_SPEED
	if aiming or building:
		speed = 18.0
	rotation.y = lerp_angle(rotation.y, target_angle, clampf(speed * delta, 0.0, 1.0))


func _try_jump(_delta: float, grounded: bool) -> void:
	if _jump_buffer <= 0.0 or movement_locked or not controls_enabled:
		return
	if grounded or _coyote > 0.0:
		velocity.y = JUMP_VELOCITY
		_coyote = 0.0
		_jump_buffer = 0.0
		_was_grounded = false
		jumped.emit()
		Sfx.play(&"jump", -6.0)
		Haptics.vibrate(12, 0.25)
	elif _air_time < 0.12:
		## Skip the tiny hop when walking off a ledge by mistake.
		pass


func _update_crouch() -> void:
	var want_crouch := crouching and is_on_floor()
	if want_crouch == is_crouching:
		return
	if want_crouch:
		is_crouching = true
		_set_capsule(false)
	elif _can_stand():
		is_crouching = false
		_set_capsule(true)


func _set_capsule(standing: bool) -> void:
	_capsule.height = CAPSULE_HEIGHT if standing else CROUCH_HEIGHT
	_collider.position.y = _capsule.height * 0.5


func _can_stand() -> bool:
	var space := get_world_3d().direct_space_state
	if space == null:
		return true
	var query := PhysicsShapeQueryParameters3D.new()
	var shape := CapsuleShape3D.new()
	shape.radius = CAPSULE_RADIUS * 0.92
	shape.height = CAPSULE_HEIGHT
	query.shape = shape
	query.transform = Transform3D(Basis(), global_position + Vector3(0, CAPSULE_HEIGHT * 0.5 + 0.02, 0))
	query.collision_mask = 1 | 4
	query.exclude = [get_rid()]
	var result := space.intersect_shape(query, 1)
	return result.is_empty()


func _resolve_pushing() -> void:
	## Push light dynamic bodies (crates/targets) when walking into them.
	for i in get_slide_collision_count():
		var collision := get_slide_collision(i)
		var body := collision.get_collider()
		if body is RigidBody3D:
			var push_dir := -collision.get_normal()
			push_dir.y = 0.0
			(body as RigidBody3D).apply_impulse(push_dir.normalized() * PUSH_STRENGTH * mass_scale(), collision.get_position() - body.global_position)


func mass_scale() -> float:
	return 1.0 + (0.4 if sprinting else 0.0)


func _post_move(grounded: bool) -> void:
	## Landing.
	if grounded and not _was_grounded:
		var impact := clampf(-_prev_fall_speed / MAX_FALL_SPEED, 0.0, 1.0)
		_land_timer = 0.2
		landed.emit(impact)
		if impact > 0.25:
			Sfx.play(&"land", -8.0 + impact * 6.0, randf_range(0.9, 1.1))
			Haptics.vibrate(int(18 + impact * 40), 0.5)
		if rig != null:
			rig.trigger_land_hard()
	_prev_fall_speed = velocity.y if not grounded else 0.0

	## Footstep audio timing.
	if grounded and planar_velocity > 0.8:
		_footstep_timer -= 1.0 / 60.0 * (planar_velocity / maxf(RUN_SPEED, 0.01))
		if _footstep_timer <= 0.0:
			_footstep_timer = 0.42
	if planar_velocity < 0.05:
		velocity.x = 0.0
		velocity.z = 0.0


var _prev_fall_speed := 0.0


func _update_rig(delta: float, grounded: bool) -> void:
	if rig == null:
		return
	rig.set_crouching(is_crouching)
	rig.set_aiming(aiming)
	rig.set_building(building)
	rig.advance(delta, planar_velocity, SPRINT_SPEED, grounded, _was_grounded, velocity.y)


func _on_footstep() -> void:
	Sfx.play(&"footstep", -16.0 if not sprinting else -11.0, randf_range(0.85, 1.2))


# -------------------------------------------------------------- public API
func teleport(pos: Vector3) -> void:
	global_position = pos
	velocity = Vector3.ZERO


func can_move() -> bool:
	return controls_enabled and not movement_locked


func set_controls_enabled(value: bool) -> void:
	controls_enabled = value
	if not value:
		move_input = Vector2.ZERO


func push_impulse(dir: Vector3, force: float) -> void:
	velocity += dir.normalized() * force


func forward_direction() -> Vector3:
	return -global_basis.z


func is_grounded() -> bool:
	return is_on_floor()


func get_mount_rig() -> HumanoidRig:
	return rig
