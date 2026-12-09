extends CharacterBody3D
class_name Gorilla
## Base gorilla character: arm-push movement, pinch climbing, lava state.
## Like in Gorilla Tag, the gorilla has no legs: it moves by pushing off
## the ground and walls. On mobile the virtual joystick simulates the pushes.

const GRAVITY: float = 24.0
const MOVE_ACCEL: float = 32.0
const MAX_SPEED: float = 8.5
const LAVA_MAX_SPEED: float = 9.4
const FRICTION: float = 6.5
const JUMP_VELOCITY: float = 9.5
const CLIMB_SPEED: float = 4.2
const TAG_RADIUS: float = 1.7

var gorilla_color: Color = Color(0.25, 0.25, 0.28)
var display_name: String = "Monke"
var is_infected: bool = false
var is_stunned: bool = false
var stun_timer: float = 0.0
var speed_scale: float = 1.0

# Movement wishes, set every physics frame by Player / AIGorilla.
var wish_dir: Vector3 = Vector3.ZERO
var wish_strength: float = 0.0
var want_jump: bool = false
var is_climbing: bool = false

var body_mesh: MeshInstance3D
var head_mesh: MeshInstance3D
var arm_l_pivot: Node3D
var arm_r_pivot: Node3D
var fore_l_pivot: Node3D
var fore_r_pivot: Node3D
var name_label: Label3D

var _main_mat: StandardMaterial3D
var _light_mat: StandardMaterial3D
var _swing: float = 0.0
var _mantle_cooldown: float = 0.0
var _jump_buffer: float = 0.0
var _coyote: float = 0.0


func _ready() -> void:
	add_to_group("gorillas")
	collision_layer = 2
	collision_mask = 1
	floor_snap_length = 0.6
	_build_body()
	_apply_materials()


func _build_body() -> void:
	# Collision capsule
	var col := CollisionShape3D.new()
	var shape := CapsuleShape3D.new()
	shape.radius = 0.34
	shape.height = 1.35
	col.shape = shape
	col.position = Vector3(0.0, 0.95, 0.0)
	add_child(col)

	_main_mat = StandardMaterial3D.new()
	_main_mat.roughness = 0.85
	_light_mat = StandardMaterial3D.new()
	_light_mat.roughness = 0.9

	# Torso (slightly hunched, like a real gorilla)
	body_mesh = MeshInstance3D.new()
	var torso := CapsuleMesh.new()
	torso.radius = 0.33
	torso.height = 0.95
	body_mesh.mesh = torso
	body_mesh.position = Vector3(0.0, 1.0, 0.02)
	body_mesh.rotation.x = 0.18
	body_mesh.material_override = _main_mat
	add_child(body_mesh)

	# Belly
	var belly := MeshInstance3D.new()
	var belly_mesh := SphereMesh.new()
	belly_mesh.radius = 0.25
	belly_mesh.height = 0.5
	belly.mesh = belly_mesh
	belly.position = Vector3(0.0, 0.88, 0.14)
	belly.scale = Vector3(1.0, 1.25, 0.65)
	belly.material_override = _light_mat
	add_child(belly)

	# Head
	head_mesh = MeshInstance3D.new()
	var head := SphereMesh.new()
	head.radius = 0.27
	head.height = 0.54
	head_mesh.mesh = head
	head_mesh.position = Vector3(0.0, 1.62, 0.06)
	head_mesh.material_override = _main_mat
	add_child(head_mesh)

	# Muzzle
	var muzzle := MeshInstance3D.new()
	var muzzle_mesh := SphereMesh.new()
	muzzle_mesh.radius = 0.15
	muzzle_mesh.height = 0.3
	muzzle.mesh = muzzle_mesh
	muzzle.position = Vector3(0.0, 1.56, 0.26)
	muzzle.scale = Vector3(1.25, 0.8, 0.8)
	muzzle.material_override = _light_mat
	add_child(muzzle)

	# Eyes
	var eye_mat := StandardMaterial3D.new()
	eye_mat.albedo_color = Color(0.05, 0.05, 0.05)
	eye_mat.roughness = 0.3
	for sx in [-1.0, 1.0]:
		var eye := MeshInstance3D.new()
		var eye_mesh := SphereMesh.new()
		eye_mesh.radius = 0.05
		eye_mesh.height = 0.1
		eye.mesh = eye_mesh
		eye.position = Vector3(0.1 * sx, 1.7, 0.26)
		eye.material_override = eye_mat
		add_child(eye)

	# Arms
	var arms_l := _make_arm(-1.0)
	arm_l_pivot = arms_l[0]
	fore_l_pivot = arms_l[1]
	var arms_r := _make_arm(1.0)
	arm_r_pivot = arms_r[0]
	fore_r_pivot = arms_r[1]

	# Feet stubs (Gorilla Tag gorillas have no legs, just little feet)
	for sx in [-1.0, 1.0]:
		var foot := MeshInstance3D.new()
		var foot_mesh := SphereMesh.new()
		foot_mesh.radius = 0.11
		foot_mesh.height = 0.22
		foot.mesh = foot_mesh
		foot.position = Vector3(0.16 * sx, 0.12, 0.06)
		foot.material_override = _main_mat
		add_child(foot)

	# Floating name tag (like Gorilla Tag)
	name_label = Label3D.new()
	name_label.position = Vector3(0.0, 2.2, 0.0)
	name_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	name_label.font_size = 72
	name_label.pixel_size = 0.0075
	name_label.outline_size = 16
	name_label.outline_modulate = Color(0, 0, 0, 0.8)
	name_label.text = display_name
	add_child(name_label)


func _make_arm(side: float) -> Array:
	var pivot := Node3D.new()
	pivot.position = Vector3(0.4 * side, 1.34, 0.0)
	add_child(pivot)

	var upper := MeshInstance3D.new()
	var um := CapsuleMesh.new()
	um.radius = 0.09
	um.height = 0.55
	upper.mesh = um
	upper.position = Vector3(0.0, -0.26, 0.0)
	upper.material_override = _main_mat
	pivot.add_child(upper)

	var fore := Node3D.new()
	fore.position = Vector3(0.0, -0.52, 0.0)
	pivot.add_child(fore)

	var lower := MeshInstance3D.new()
	var lm := CapsuleMesh.new()
	lm.radius = 0.08
	lm.height = 0.5
	lower.mesh = lm
	lower.position = Vector3(0.0, -0.24, 0.0)
	lower.material_override = _main_mat
	fore.add_child(lower)

	var hand := MeshInstance3D.new()
	var hm := SphereMesh.new()
	hm.radius = 0.11
	hm.height = 0.22
	hand.mesh = hm
	hand.position = Vector3(0.0, -0.5, 0.0)
	hand.material_override = _light_mat
	fore.add_child(hand)

	return [pivot, fore]


func _apply_materials() -> void:
	if is_infected:
		_main_mat.albedo_color = Color(1.0, 0.42, 0.08)
		_main_mat.emission_enabled = true
		_main_mat.emission = Color(1.0, 0.3, 0.04)
		_main_mat.emission_energy_multiplier = 1.6
		_light_mat.albedo_color = Color(1.0, 0.65, 0.25)
		_light_mat.emission_enabled = true
		_light_mat.emission = Color(1.0, 0.45, 0.1)
		_light_mat.emission_energy_multiplier = 1.2
		if name_label:
			name_label.modulate = Color(1.0, 0.55, 0.2)
	else:
		_main_mat.albedo_color = gorilla_color
		_main_mat.emission_enabled = false
		_light_mat.albedo_color = gorilla_color.lightened(0.45)
		_light_mat.emission_enabled = false
		if name_label:
			name_label.modulate = Color.WHITE


func set_infected(value: bool) -> void:
	is_infected = value
	_apply_materials()


func stun(duration: float) -> void:
	is_stunned = true
	stun_timer = duration


func _physics_process(delta: float) -> void:
	if is_stunned:
		stun_timer -= delta
		if stun_timer <= 0.0:
			is_stunned = false

	if _mantle_cooldown > 0.0:
		_mantle_cooldown -= delta

	# Gravity
	if is_on_floor():
		_coyote = 0.12
		if velocity.y < 0.0:
			velocity.y = -0.5
	else:
		_coyote -= delta
		velocity.y -= GRAVITY * delta

	var max_speed: float = (LAVA_MAX_SPEED if is_infected else MAX_SPEED) * speed_scale
	var hv := Vector3(velocity.x, 0.0, velocity.z)

	is_climbing = false
	if not is_stunned and wish_strength > 0.05 and wish_dir.length() > 0.01:
		var dir := wish_dir.normalized()
		var accel: float = MOVE_ACCEL if is_on_floor() else MOVE_ACCEL * 0.55
		hv += dir * accel * wish_strength * delta

		# Pinch climbing: pushing into a wall climbs up it.
		if is_on_wall() and wish_strength > 0.35:
			var n := get_wall_normal()
			if -dir.dot(n) > 0.25:
				is_climbing = true
				velocity.y = CLIMB_SPEED
				if _mantle_cooldown <= 0.0 and _try_mantle():
					_mantle_cooldown = 0.4

		# Face the movement direction
		var target_yaw := atan2(-dir.x, -dir.z)
		rotation.y = lerp_angle(rotation.y, target_yaw, 10.0 * delta)
	else:
		hv = hv.move_toward(Vector3.ZERO, FRICTION * delta)

	# Jump (with input buffer + coyote time). Also works as a wall-jump.
	if want_jump:
		_jump_buffer = 0.12
		want_jump = false
	if _jump_buffer > 0.0:
		_jump_buffer -= delta
		if not is_stunned and (_coyote > 0.0 or is_on_wall()):
			if is_on_floor():
				velocity.y = JUMP_VELOCITY
			else:
				velocity.y = JUMP_VELOCITY * 0.9
				hv += get_wall_normal() * 4.5
			_jump_buffer = 0.0

	if hv.length() > max_speed:
		hv = hv.normalized() * max_speed

	velocity.x = hv.x
	velocity.z = hv.z
	move_and_slide()
	_animate(delta, hv.length())


func _try_mantle() -> bool:
	# Probe above and beyond the wall: if there is a floor within reach,
	# pull the gorilla up onto the ledge (grabbing the top of a wall).
	var fwd := -global_transform.basis.z
	var space := get_world_3d().direct_space_state
	var probe := global_position + Vector3(0.0, 2.3, 0.0) + fwd * 0.85
	var query := PhysicsRayQueryParameters3D.create(probe, probe + Vector3(0.0, -2.6, 0.0))
	query.collision_mask = 1
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return false
	var hit_pos: Vector3 = hit["position"]
	if hit_pos.y < global_position.y + 0.4 or hit_pos.y > global_position.y + 2.1:
		return false
	global_position = Vector3(probe.x, hit_pos.y + 0.05, probe.z)
	velocity.y = 0.5
	return true


func _animate(delta: float, h_speed: float) -> void:
	if is_stunned:
		rotation.y += delta * 9.0
		return

	if is_climbing:
		_swing += delta * 11.0
		arm_l_pivot.rotation.x = 2.5 + sin(_swing) * 0.45
		arm_r_pivot.rotation.x = 2.5 + sin(_swing + PI) * 0.45
		fore_l_pivot.rotation.x = -0.35 + sin(_swing) * 0.25
		fore_r_pivot.rotation.x = -0.35 + sin(_swing + PI) * 0.25
	elif not is_on_floor():
		arm_l_pivot.rotation.x = lerpf(arm_l_pivot.rotation.x, 0.9, 8.0 * delta)
		arm_r_pivot.rotation.x = lerpf(arm_r_pivot.rotation.x, 0.9, 8.0 * delta)
		fore_l_pivot.rotation.x = lerpf(fore_l_pivot.rotation.x, -0.4, 8.0 * delta)
		fore_r_pivot.rotation.x = lerpf(fore_r_pivot.rotation.x, -0.4, 8.0 * delta)
	elif h_speed > 0.6:
		_swing += delta * (4.0 + h_speed * 1.3)
		var amp: float = clampf(h_speed / MAX_SPEED, 0.35, 1.0) * 0.95
		arm_l_pivot.rotation.x = sin(_swing) * amp
		arm_r_pivot.rotation.x = sin(_swing + PI) * amp
		fore_l_pivot.rotation.x = -0.55 + sin(_swing + PI) * 0.4
		fore_r_pivot.rotation.x = -0.55 + sin(_swing) * 0.4
	else:
		var t := float(Time.get_ticks_msec()) / 1000.0
		arm_l_pivot.rotation.x = lerpf(arm_l_pivot.rotation.x, 0.06 + sin(t * 2.0) * 0.03, 6.0 * delta)
		arm_r_pivot.rotation.x = lerpf(arm_r_pivot.rotation.x, 0.06 + cos(t * 2.0) * 0.03, 6.0 * delta)
		fore_l_pivot.rotation.x = lerpf(fore_l_pivot.rotation.x, -0.18, 6.0 * delta)
		fore_r_pivot.rotation.x = lerpf(fore_r_pivot.rotation.x, -0.18, 6.0 * delta)
