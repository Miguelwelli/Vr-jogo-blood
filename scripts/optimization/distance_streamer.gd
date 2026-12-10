class_name DistanceStreamer
extends Node
## DistanceStreamer — cheap object streaming for mobile.
##
## MultiMeshInstance3D scatter is split into spatial chunks by the SceneryBuilder
## (each MultiMesh is already a cluster); this streamer toggles visibility on
## whole chunks based on the player distance, and additionally manages
## MeshInstance3D props registered in the "streamed_prop" group. It also keeps the
## camera far distance in sync with the active quality preset.

@export var stream_distance := 150.0
@export var check_interval := 0.35
@export var target: Node3D

var _timer := 0.0
var _tracked: Array[Node3D] = []


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_PAUSABLE
	call_deferred("rebuild_cache")
	GameSettings.quality_changed.connect(_on_quality_changed)


func rebuild_cache() -> void:
	_tracked.clear()
	for node in get_tree().get_nodes_in_group("streamed_prop"):
		if node is Node3D:
			_tracked.append(node)


func _find_player() -> PlayerController:
	var players := get_tree().get_nodes_in_group("player")
	for p in players:
		if p is PlayerController:
			return p
	return null


func register(node: Node3D) -> void:
	if node == null or _tracked.has(node):
		return
	_tracked.append(node)


func _on_quality_changed(_preset: int) -> void:
	var profile: Dictionary = GameSettings.profile()
	stream_distance = float(profile["render_distance"])
	var camera := get_viewport().get_camera_3d()
	if camera != null:
		camera.far = stream_distance + 80.0


func _process(delta: float) -> void:
	_timer -= delta
	if _timer > 0.0:
		return
	_timer = check_interval
	if target == null:
		target = _find_player()
	if target == null:
		return
	var pos := target.global_position
	for node in _tracked:
		if not is_instance_valid(node):
			continue
		var dist := node.global_position.distance_to(pos)
		node.visible = dist < stream_distance
