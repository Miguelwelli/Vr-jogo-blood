class_name TrainingTarget
extends StaticBody3D
## TrainingTarget — destructible dummy with head hitbox and hit feedback.
##
## Structure:
##   TrainingTarget (StaticBody3D, layer 4 "Target", group "training_target")
##     Body (CollisionShape3D capsule) -> registers body hits
##     Head (Area3D "is_head")          -> headshot detection + damage
##     Visual root (MeshInstance3D)     -> procedurally rebuilt after respawn
##
## `take_damage` is the shared entry point (body & head calls include a headshot
## flag). On death it notifies MatchState and schedules a respawn.

signal damaged(amount: float, headshot: bool)
signal destroyed

@export var max_health := 120.0
@export var respawn_time := 3.4
@export var auto_respawn := true
@export var is_dummy := true

var health := 120.0
var dead := false
var _visual: Node3D
var _head: Area3D
var _body_shape: CollisionShape3D
var _respawn_timer := 0.0
var _hit_flash := 0.0
var _materials: Array[StandardMaterial3D] = []
var _base_colors: Array[Color] = []

const BASE_COLOR := Color(0.94, 0.82, 0.52)
const PLATE_COLOR := Color(0.30, 0.36, 0.46)
const ACCENT := Color(0.95, 0.36, 0.30)


func _ready() -> void:
	## Layer 8 = "Target" (layer 4 is reserved for placed structures).
	collision_layer = 8
	collision_mask = 0
	add_to_group("training_target")
	add_to_group("destructible")
	health = max_health
	_build()


func _build() -> void:
	var body_shape := CapsuleShape3D.new()
	body_shape.radius = 0.35
	body_shape.height = 1.45
	_body_shape = CollisionShape3D.new()
	_body_shape.shape = body_shape
	_body_shape.position = Vector3(0, 0.95, 0)
	add_child(_body_shape)

	_visual = Node3D.new()
	_visual.name = "Visual"
	add_child(_visual)
	_make_box(_visual, Vector3(0.62, 0.85, 0.32), BASE_COLOR, Vector3(0, 1.02, 0))    # torso
	_make_box(_visual, Vector3(0.72, 0.16, 0.36), ACCENT, Vector3(0, 1.38, 0))       # shoulders
	_make_box(_visual, Vector3(0.30, 0.30, 0.28), BASE_COLOR, Vector3(0, 1.66, 0))   # head
	_make_box(_visual, Vector3(0.34, 0.08, 0.30), PLATE_COLOR, Vector3(0, 1.82, 0))  # helmet
	_make_box(_visual, Vector3(0.10, 0.55, 0.10), PLATE_COLOR, Vector3(0, 0.34, 0))  # stand
	_make_box(_visual, Vector3(0.55, 0.10, 0.55), PLATE_COLOR.darkened(0.2), Vector3(0, 0.05, 0))
	_make_box(_visual, Vector3(0.16, 0.16, 0.16), ACCENT, Vector3(0, 1.08, -0.24))   # bullseye
	_make_box(_visual, Vector3(0.30, 0.06, 0.06), ACCENT, Vector3(0.42, 1.30, 0))    # side plate

	_head = Area3D.new()
	_head.name = "Head"
	_head.collision_layer = 16
	_head.collision_mask = 0
	_head.set_meta("is_head", true)
	_head.set_meta("target", self)
	var head_shape := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 0.26
	head_shape.shape = sphere
	head_shape.position = Vector3(0, 1.68, 0)
	_head.add_child(head_shape)
	add_child(_head)


func _make_box(parent: Node3D, size: Vector3, color: Color, offset: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.7
	mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	mi.material_override = mat
	mi.position = offset
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	parent.add_child(mi)
	_materials.append(mat)
	_base_colors.append(color)
	return mi


func _process(delta: float) -> void:
	if dead:
		if auto_respawn:
			_respawn_timer -= delta
			if _respawn_timer <= 0.0:
				respawn()
		return
	if _hit_flash > 0.0:
		_hit_flash = maxf(0.0, _hit_flash - delta * 4.0)
		for i in _materials.size():
			_materials[i].albedo_color = _base_colors[i].lerp(Color.WHITE, _hit_flash * 0.8)


func take_damage(amount: float, headshot: bool = false, hit_position: Variant = null) -> void:
	if dead:
		return
	var total := amount * (2.0 if headshot else 1.0)
	health -= total
	_hit_flash = 1.0
	damaged.emit(total, headshot)
	if dead == false and health <= 0.0:
		_die()


func _die() -> void:
	dead = true
	_respawn_timer = respawn_time
	_visual.visible = false
	_body_shape.set_deferred("disabled", true)
	_head.set_deferred("monitorable", false)
	for c in _head.get_children():
		if c is CollisionShape3D:
			(c as CollisionShape3D).set_deferred("disabled", true)
	Sfx.play(&"target_down", -4.0)
	_play_death_feedback()
	destroyed.emit()
	MatchState.register_target_destroyed()
	MatchState.add_shield(6.0)
	MatchState.heal(3.0)


func _play_death_feedback() -> void:
	var tween := create_tween()
	tween.set_parallel(true)
	tween.tween_property(_visual, "scale", Vector3(1.25, 0.15, 1.25), 0.22).set_ease(Tween.EASE_OUT)
	tween.tween_property(_visual, "rotation", Vector3(0, 0, PI * 0.5), 0.3)
	if auto_respawn:
		tween.set_parallel(false)
		tween.tween_interval(respawn_time - 0.3)


func respawn() -> void:
	dead = false
	health = max_health
	_visual.visible = true
	_visual.scale = Vector3.ONE
	_visual.rotation = Vector3.ZERO
	_body_shape.set_deferred("disabled", false)
	_head.set_deferred("monitorable", true)
	for c in _head.get_children():
		if c is CollisionShape3D:
			(c as CollisionShape3D).set_deferred("disabled", false)
	for i in _materials.size():
		_materials[i].albedo_color = _base_colors[i]
	_hit_flash = 0.0
