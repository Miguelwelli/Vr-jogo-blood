extends Gorilla
class_name Player
## Human player: virtual-joystick movement (camera relative) + touch camera.
## The joystick direction is the direction the gorilla pushes with its hands.

var cam_yaw: float = 0.0
var cam_pitch: float = -0.32
var camera_active: bool = false

var _cam_pivot: Node3D
var _pitch_node: Node3D
var _spring: SpringArm3D
var _camera: Camera3D

var controls: TouchControls = null


func _ready() -> void:
	super._ready()
	display_name = "Você"
	name_label.text = display_name
	name_label.visible = false
	_build_camera()


func _build_camera() -> void:
	_cam_pivot = Node3D.new()
	_cam_pivot.top_level = true
	add_child(_cam_pivot)
	_pitch_node = Node3D.new()
	_cam_pivot.add_child(_pitch_node)
	_spring = SpringArm3D.new()
	_spring.spring_length = 6.5
	_spring.margin = 0.4
	_spring.collision_mask = 1
	_pitch_node.add_child(_spring)
	_camera = Camera3D.new()
	_camera.fov = 72.0
	_camera.current = true
	_spring.add_child(_camera)
	_cam_pivot.global_position = global_position + Vector3(0.0, 1.7, 0.0)


func set_free_camera(pos: Vector3, yaw: float, pitch: float) -> void:
	if _cam_pivot == null:
		return
	_cam_pivot.global_position = pos
	_cam_pivot.rotation.y = yaw
	_pitch_node.rotation.x = pitch


func _process(delta: float) -> void:
	if not camera_active or _cam_pivot == null:
		return
	var target := global_position + Vector3(0.0, 1.7, 0.0)
	_cam_pivot.global_position = _cam_pivot.global_position.lerp(target, 14.0 * delta)
	_cam_pivot.rotation.y = cam_yaw
	_pitch_node.rotation.x = cam_pitch


func apply_look(relative: Vector2) -> void:
	cam_yaw -= relative.x * 0.0045
	cam_pitch = clampf(cam_pitch - relative.y * 0.0045, -1.15, 0.55)


func _physics_process(delta: float) -> void:
	if controls != null and camera_active:
		var joy := controls.joystick_value
		if joy.length() > 0.05:
			var forward := Vector3(-sin(cam_yaw), 0.0, -cos(cam_yaw))
			var right := Vector3(cos(cam_yaw), 0.0, -sin(cam_yaw))
			wish_dir = right * joy.x + forward * (-joy.y)
			wish_strength = clampf(joy.length(), 0.0, 1.0)
			# Gentle camera follow when pushing hard
			if joy.length() > 0.8:
				var move_yaw := atan2(-wish_dir.x, -wish_dir.z)
				cam_yaw = lerp_angle(cam_yaw, move_yaw, 1.6 * delta)
		else:
			wish_dir = Vector3.ZERO
			wish_strength = 0.0
	super._physics_process(delta)
