extends Node
## Main — entry point. Loads straight into the sandbox (no menus).
##
## Responsibilities:
##   * fade out the boot splash card once the world reports ready
##   * start the ambience/music bed
##   * capture the mouse on desktop, keep touch semantics on mobile
##   * expose a stable hook for pause/settings and future systems

@onready var loading: CanvasLayer = $Loading
@onready var world: GameWorld = $World
@onready var pause_menu: PauseMenu = $PauseMenu

var _boot_start := 0


func _ready() -> void:
	_boot_start = Time.get_ticks_msec()
	process_mode = Node.PROCESS_MODE_ALWAYS
	world.world_ready.connect(_on_world_ready)
	## World builds synchronously in its _ready; emit happens during add_child, so
	## guard against missing the signal.
	if world.spawn_position != Vector3.ZERO:
		_on_world_ready(world.spawn_position)
	Sfx.start_music()
	_capture_mouse()


func _on_world_ready(_spawn: Vector3) -> void:
	var elapsed := Time.get_ticks_msec() - _boot_start
	## Keep the splash readable for a moment on the very first load.
	var wait := clampf(0.5 - float(elapsed) / 1000.0, 0.0, 0.5)
	await get_tree().create_timer(wait).timeout
	_fade_loading()


func _fade_loading() -> void:
	if loading == null:
		return
	var fade := CanvasLayer.new()
	fade.layer = 60
	add_child(fade)
	var rect := ColorRect.new()
	rect.color = Color(0.043, 0.075, 0.102, 1.0)
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	fade.add_child(rect)
	loading.visible = false
	var tween := create_tween()
	tween.tween_property(rect, "color:a", 0.0, 0.45)
	tween.tween_callback(_on_intro_finished.bind(fade))


func _on_intro_finished(fade: CanvasLayer) -> void:
	fade.queue_free()
	if world != null and world.hud != null:
		world.hud.show_banner("SANDBOX — experimente construção e combate", 3.2)


func _capture_mouse() -> void:
	if OS.has_feature("mobile"):
		return
	if not OS.has_feature("web"):
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _input(event: InputEvent) -> void:
	## Click-to-capture on desktop when the mouse escaped the window.
	if event is InputEventMouseButton and event.pressed and not OS.has_feature("mobile"):
		if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED and not pause_menu._opened:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
			Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
