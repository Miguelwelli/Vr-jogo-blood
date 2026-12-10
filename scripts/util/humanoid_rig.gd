class_name HumanoidRig
extends Node3D
## HumanoidRig — low-poly stylised character skeleton + procedural animation.
##
## Avoids skinning costs entirely: the character is a hierarchy of primitive
## meshes whose joints are animated procedurally (idle sway, walk/run cycle,
## jump/fall/land, crouch, aim, shoot, reload, build). All the state transitions
## run through class constants and small lerps so the result reads as a proper
## character controller animation set on low-end hardware.

signal footstep
signal landed_hard

const WALK_CYCLE_SPEED := 7.2
const RUN_CYCLE_SPEED := 9.4
const SPRINT_CYCLE_SPEED := 11.5

const STATE_IDLE := 0
const STATE_WALK := 1
const STATE_RUN := 2
const STATE_SPRINT := 3
const STATE_JUMP := 4
const STATE_FALL := 5
const STATE_LAND := 6
const STATE_CROUCH := 7
const STATE_BUILD := 8

@export var skin_color := Color(0.79, 0.55, 0.38)
@export var shirt_color := Color(0.08, 0.42, 0.52)
@export var pants_color := Color(0.16, 0.19, 0.30)
@export var accent_color := Color(1.0, 0.52, 0.20)
@export var accessory_color := Color(0.92, 0.94, 0.97)

var state: int = STATE_IDLE
var speed_ratio := 0.0
var aiming := false
var building := false
var crouching := false
var grounded := true

var hips: Node3D
var torso: Node3D
var head: Node3D
var shoulder_r: Node3D
var shoulder_l: Node3D
var elbow_r: Node3D
var elbow_l: Node3D
var hip_r: Node3D
var hip_l: Node3D
var knee_r: Node3D
var knee_l: Node3D
var hand_r: Node3D
var hand_l: Node3D
var weapon_mount: Node3D
var muzzle_marker: Node3D

var _cycle := 0.0
var _bob := 0.0
var _land_timer := 0.0
var _shoot_kick := 0.0
var _reload_time := 0.0
var _reload_total := 0.0
var _build_punch := 0.0
var _crouch_blend := 0.0
var _aim_blend := 0.0
var _last_step_index := 0
var _footstep_accum := 0.0
var _mat: StandardMaterial3D

const BODY_HEIGHT := 1.78


func _ready() -> void:
	_build_rig()


func _material(color: Color) -> StandardMaterial3D:
	## Shared material instance so every limb is one draw setup.
	if _mat == null:
		_mat = StandardMaterial3D.new()
		_mat.roughness = 0.85
		_mat.metallic = 0.0
		_mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	return _mat


func _part(parent: Node3D, mesh: Mesh, color: Color, position: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.8
	mat.metallic = 0.0
	mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	mi.material_override = mat
	mi.position = position
	mi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	parent.add_child(mi)
	return mi


func _box(size: Vector3) -> BoxMesh:
	var m := BoxMesh.new()
	m.size = size
	return m


func _capsule(radius: float, height: float) -> CapsuleMesh:
	var m := CapsuleMesh.new()
	m.radius = radius
	m.height = height
	m.radial_segments = 6
	m.rings = 2
	return m


func _build_rig() -> void:
	hips = Node3D.new()
	hips.name = "Hips"
	hips.position = Vector3(0, 0.92, 0)
	add_child(hips)

	torso = Node3D.new()
	torso.name = "Torso"
	hips.add_child(torso)
	_part(torso, _box(Vector3(0.40, 0.46, 0.24)), shirt_color, Vector3(0, 0.20, 0))
	_part(torso, _box(Vector3(0.43, 0.10, 0.27)), accent_color, Vector3(0, -0.03, 0))
	_part(torso, _box(Vector3(0.16, 0.30, 0.10)), pants_color, Vector3(0, 0.16, 0.15)) # backpack
	_part(torso, _box(Vector3(0.20, 0.06, 0.20)), accent_color, Vector3(0, 0.44, 0))

	head = Node3D.new()
	head.name = "Head"
	head.position = Vector3(0, 0.50, 0)
	torso.add_child(head)
	_part(head, _box(Vector3(0.26, 0.26, 0.26)), skin_color, Vector3(0, 0.06, 0))
	_part(head, _box(Vector3(0.28, 0.10, 0.28)), accessory_color, Vector3(0, 0.20, 0)) # cap
	_part(head, _box(Vector3(0.10, 0.03, 0.16)), accent_color, Vector3(0, 0.15, -0.18)) # visor
	_part(head, _box(Vector3(0.045, 0.045, 0.02)), Color(0.05, 0.07, 0.09), Vector3(-0.06, 0.06, -0.132))
	_part(head, _box(Vector3(0.045, 0.045, 0.02)), Color(0.05, 0.07, 0.09), Vector3(0.06, 0.06, -0.132))

	shoulder_r = _limb(torso, Vector3(0.27, 0.32, 0), Vector3(0.11, 0.30, 0.11), shirt_color, Vector3(0, -0.13, 0))
	elbow_r = Node3D.new()
	elbow_r.position = Vector3(0, -0.28, 0)
	shoulder_r.add_child(elbow_r)
	hand_r = Node3D.new()
	hand_r.position = Vector3(0, -0.26, 0)
	elbow_r.add_child(hand_r)
	_part(hand_r, _box(Vector3(0.10, 0.11, 0.10)), skin_color, Vector3(0, -0.03, 0))
	_part(elbow_r, _box(Vector3(0.10, 0.24, 0.10)), skin_color, Vector3(0, -0.13, 0))

	shoulder_l = _limb(torso, Vector3(-0.27, 0.32, 0), Vector3(0.11, 0.30, 0.11), shirt_color, Vector3(0, -0.13, 0))
	elbow_l = Node3D.new()
	elbow_l.position = Vector3(0, -0.28, 0)
	shoulder_l.add_child(elbow_l)
	hand_l = Node3D.new()
	hand_l.position = Vector3(0, -0.26, 0)
	elbow_l.add_child(hand_l)
	_part(hand_l, _box(Vector3(0.10, 0.11, 0.10)), skin_color, Vector3(0, -0.03, 0))
	_part(elbow_l, _box(Vector3(0.10, 0.24, 0.10)), skin_color, Vector3(0, -0.13, 0))

	hip_r = _limb(hips, Vector3(0.12, -0.02, 0), Vector3(0.15, 0.42, 0.15), pants_color, Vector3(0, -0.21, 0))
	knee_r = Node3D.new()
	knee_r.position = Vector3(0, -0.42, 0)
	hip_r.add_child(knee_r)
	_part(knee_r, _box(Vector3(0.14, 0.42, 0.14)), pants_color, Vector3(0, -0.21, 0))
	_part(knee_r, _box(Vector3(0.16, 0.09, 0.24)), Color(0.10, 0.11, 0.14), Vector3(0, -0.40, -0.04))

	hip_l = _limb(hips, Vector3(-0.12, -0.02, 0), Vector3(0.15, 0.42, 0.15), pants_color, Vector3(0, -0.21, 0))
	knee_l = Node3D.new()
	knee_l.position = Vector3(0, -0.42, 0)
	hip_l.add_child(knee_l)
	_part(knee_l, _box(Vector3(0.14, 0.42, 0.14)), pants_color, Vector3(0, -0.21, 0))
	_part(knee_l, _box(Vector3(0.16, 0.09, 0.24)), Color(0.10, 0.11, 0.14), Vector3(0, -0.40, -0.04))

	weapon_mount = Node3D.new()
	weapon_mount.name = "WeaponMount"
	weapon_mount.position = Vector3(0, -0.02, -0.02)
	hand_r.add_child(weapon_mount)
	muzzle_marker = Node3D.new()
	muzzle_marker.name = "MuzzleMarker"
	muzzle_marker.position = Vector3(0, 0.02, -0.55)
	weapon_mount.add_child(muzzle_marker)


func _limb(parent: Node3D, position: Vector3, size: Vector3, color: Color, mesh_offset: Vector3) -> Node3D:
	var joint := Node3D.new()
	joint.position = position
	parent.add_child(joint)
	_part(joint, _box(size), color, mesh_offset)
	return joint


## Total height used by the camera rig / head marker.
func eye_height() -> float:
	return BODY_HEIGHT - 0.18


func set_crouching(value: bool) -> void:
	crouching = value


func set_aiming(value: bool) -> void:
	aiming = value


func set_building(value: bool) -> void:
	building = value


func trigger_shoot() -> void:
	_shoot_kick = 1.0


func trigger_reload(duration: float) -> void:
	_reload_total = maxf(duration, 0.1)
	_reload_time = _reload_total


func trigger_land_hard() -> void:
	_land_timer = 0.28
	landed_hard.emit()


func trigger_build() -> void:
	_build_punch = 1.0


## Feeds the animation state machine; called every physics tick by the controller.
func advance(delta: float, planar_velocity: float, max_speed: float, is_grounded: bool, was_grounded: bool, vertical_velocity: float) -> void:
	grounded = is_grounded
	if not is_grounded:
		state = STATE_JUMP if vertical_velocity > 1.0 else STATE_FALL
	elif not was_grounded:
		state = STATE_LAND
		trigger_land_hard()
	elif crouching:
		state = STATE_CROUCH
	elif building:
		state = STATE_BUILD
	elif planar_velocity < 0.35:
		state = STATE_IDLE
	else:
		var ratio := clampf(planar_velocity / maxf(max_speed, 0.01), 0.0, 1.5)
		speed_ratio = ratio
		if ratio >= 0.92:
			state = STATE_SPRINT
		elif ratio >= 0.52:
			state = STATE_RUN
		else:
			state = STATE_WALK
	if is_grounded:
		speed_ratio = clampf(planar_velocity / maxf(max_speed, 0.01), 0.0, 1.2)

	_land_timer = maxf(0.0, _land_timer - delta)
	_shoot_kick = maxf(0.0, _shoot_kick - delta * 7.5)
	_build_punch = maxf(0.0, _build_punch - delta * 3.5)
	if _reload_time > 0.0:
		_reload_time = maxf(0.0, _reload_time - delta)

	_animate(delta)


func _animate(delta: float) -> void:
	var t := _cycle
	var moving := state in [STATE_WALK, STATE_RUN, STATE_SPRINT]
	var cycle_speed := WALK_CYCLE_SPEED
	var stride := 0.45
	match state:
		STATE_WALK:
			cycle_speed = WALK_CYCLE_SPEED * 0.85
			stride = 0.40
		STATE_RUN:
			cycle_speed = RUN_CYCLE_SPEED
			stride = 0.62
		STATE_SPRINT:
			cycle_speed = SPRINT_CYCLE_SPEED
			stride = 0.78
	if moving:
		_cycle += delta * cycle_speed
		t = _cycle
	else:
		_cycle = lerpf(_cycle, _cycle, 1.0)

	## Blend weights.
	var crouch_target := 1.0 if state == STATE_CROUCH else 0.0
	_crouch_blend = move_toward(_crouch_blend, crouch_target, delta * 6.0)
	var aim_target := 1.0 if aiming else 0.0
	_aim_blend = move_toward(_aim_blend, aim_target, delta * 8.0)

	## Root vertical motion.
	var target_hips_y := 0.92 - _crouch_blend * 0.34
	if state == STATE_LAND:
		target_hips_y -= 0.12 * (_land_timer / 0.28)
	elif state == STATE_JUMP or state == STATE_FALL:
		target_hips_y += 0.04
	hips.position.y = lerpf(hips.position.y, target_hips_y, delta * 14.0)
	_bob = sin(t * 2.0) * 0.025 * (1.0 if moving else 0.3)
	hips.position.x = sin(t * 1.0) * 0.02 * (1.0 if moving else 0.0)

	## Torso.
	var lean := -0.16 * _crouch_blend
	if state == STATE_SPRINT:
		lean -= 0.22
	elif state == STATE_RUN:
		lean -= 0.10
	elif state == STATE_FALL:
		lean += 0.10
	elif state == STATE_BUILD:
		lean -= 0.06
	torso.rotation.x = lerpf(torso.rotation.x, lean, delta * 8.0)
	torso.rotation.y = lerpf(torso.rotation.y, sin(t) * 0.06 * (1.0 if moving else 0.0), delta * 10.0)
	torso.position.y = _bob

	## Head.
	head.rotation.x = lerpf(head.rotation.x, -_aim_blend * 0.12 + _crouch_blend * 0.18, delta * 8.0)
	head.rotation.y = lerpf(head.rotation.y, -sin(t) * 0.05 if moving else 0.0, delta * 8.0)

	## Legs.
	var swing := sin(t) * stride
	var knee_amount := 0.0
	if moving:
		knee_amount = clampf(absf(cos(t)) * stride * 1.6, 0.0, 1.2)
	var jump_pose := 0.0
	if state == STATE_JUMP:
		jump_pose = 0.55
	elif state == STATE_FALL:
		jump_pose = 0.25
	var land_pose := 0.65 * (_land_timer / 0.28)
	hip_r.rotation.x = lerpf(hip_r.rotation.x, swing + jump_pose * 0.6 + land_pose * 0.4, delta * 16.0)
	hip_l.rotation.x = lerpf(hip_l.rotation.x, -swing + jump_pose * 0.2 + land_pose * 0.4, delta * 16.0)
	knee_r.rotation.x = lerpf(knee_r.rotation.x, clampf(-knee_amount - jump_pose - land_pose, -1.9, 0.0), delta * 16.0)
	knee_l.rotation.x = lerpf(knee_l.rotation.x, clampf(-absf(sin(t)) * stride * 1.3 - jump_pose * 0.4 - land_pose, -1.9, 0.0), delta * 16.0)
	hip_r.position.y = -0.02
	hip_l.position.y = -0.02
	## Feet plant: hips down slightly when legs apart to avoid floating.
	if moving:
		hips.position.y -= absf(sin(t)) * 0.03

	## Arms.
	var arm_swing := -swing * 0.85
	if _aim_blend > 0.01:
		var aim_shoulder := -1.28
		shoulder_r.rotation.x = lerpf(shoulder_r.rotation.x, aim_shoulder, delta * 12.0)
		shoulder_r.rotation.z = lerpf(shoulder_r.rotation.z, -0.12, delta * 12.0)
		elbow_r.rotation.x = lerpf(elbow_r.rotation.x, -0.55, delta * 12.0)
		shoulder_l.rotation.x = lerpf(shoulder_l.rotation.x, -1.22, delta * 12.0)
		shoulder_l.rotation.z = lerpf(shoulder_l.rotation.z, 0.42, delta * 12.0)
		elbow_l.rotation.x = lerpf(elbow_l.rotation.x, -0.85, delta * 12.0)
		hand_l.position = Vector3(0, -0.26, 0)
	else:
		shoulder_r.rotation.x = lerpf(shoulder_r.rotation.x, arm_swing - _build_punch * 0.8, delta * 14.0)
		shoulder_r.rotation.z = lerpf(shoulder_r.rotation.z, -0.08, delta * 10.0)
		elbow_r.rotation.x = lerpf(elbow_r.rotation.x, -0.35 - absf(arm_swing) * 0.4 - _shoot_kick * 0.25, delta * 14.0)
		shoulder_l.rotation.x = lerpf(shoulder_l.rotation.x, -arm_swing, delta * 14.0)
		shoulder_l.rotation.z = lerpf(shoulder_l.rotation.z, 0.08, delta * 10.0)
		elbow_l.rotation.x = lerpf(elbow_l.rotation.x, -0.30 - absf(arm_swing) * 0.4 - _build_punch * 1.1, delta * 14.0)

	if _shoot_kick > 0.0:
		shoulder_r.rotation.x -= _shoot_kick * 0.14
		elbow_r.rotation.x -= _shoot_kick * 0.10
	if _reload_time > 0.0 and _reload_total > 0.0:
		var k := 1.0 - (_reload_time / _reload_total)
		var arc := sin(k * PI)
		shoulder_l.rotation.x = -0.9 - arc * 0.6
		elbow_l.rotation.x = -1.3 - arc * 0.5
		shoulder_r.rotation.x = -0.7

	## Footsteps: emit on every zero crossing while moving on the ground.
	if moving and grounded:
		_footstep_accum += delta * (cycle_speed / (TAU * 0.5))
		var step_index := int(floor(_footstep_accum))
		if step_index != _last_step_index:
			_last_step_index = step_index
			footstep.emit()


## Where the weapon should sit; used by WeaponVisual so the gun is in-hand.
func get_mount() -> Node3D:
	return weapon_mount


func get_muzzle() -> Node3D:
	return muzzle_marker


func set_colors(skin: Color, shirt: Color, pants: Color, accent: Color) -> void:
	skin_color = skin
	shirt_color = shirt
	pants_color = pants
	accent_color = accent
