extends SceneTree
## Regression test: send real input events through Godot, not pressed.emit().
## Run after importing the project:
## godot --path GuilaTag --rendering-method gl_compatibility --script res://tests/test_menu_input.gd

var _failures: int = 0
var _play_count: int = 0
var _restart_count: int = 0
var _jump_count: int = 0


func _initialize() -> void:
	call_deferred("_run")


func _expect(condition: bool, message: String) -> void:
	if condition:
		print("PASS: ", message)
	else:
		_failures += 1
		push_error("FAIL: " + message)


func _run() -> void:
	_expect(
		ProjectSettings.get_setting("input_devices/pointing/emulate_mouse_from_touch", false),
		"native touches are converted to clicks for menu buttons"
	)
	_expect(
		ProjectSettings.get_setting("input_devices/pointing/emulate_touch_from_mouse", false),
		"desktop mouse still drives the touch controls"
	)
	# Window callbacks are absent in the headless display server.
	# CI uses Xvfb with OpenGL software rendering instead.
	root.size = Vector2i(1280, 720)
	var game = load("res://scenes/main.tscn").instantiate()
	root.add_child(game)
	await _settle_layout()
	_expect(game.round_state == "menu", "game starts in the menu")
	_expect(not game.controls.visible, "gameplay controls are hidden in the menu")
	var play_button := game.hud.find_child("PlayButton", true, false) as Button
	var restart_button := game.hud.find_child("RestartButton", true, false) as Button
	_expect(play_button != null, "JOGAR button exists")
	_expect(restart_button != null, "JOGAR NOVAMENTE button exists")
	if play_button == null or restart_button == null:
		game.free()
		quit(1)
		return
	game.hud.play_pressed.connect(_on_play)
	game.hud.restart_pressed.connect(_on_restart)
	game.controls.jump_requested.connect(_on_jump)

	# A phone sends ScreenTouch, not MouseButton. This failed in version 1.0.
	await _tap(play_button)
	_expect(_play_count == 1, "a native touch activates JOGAR exactly once")
	_check_playing(game, "touch on JOGAR")
	_expect(not play_button.is_visible_in_tree(), "the menu closes after JOGAR")
	var previous_time: float = game.round_timer
	await process_frame
	await process_frame
	_expect(game.round_timer < previous_time, "the round timer advances after starting")

	# Enabling mouse emulation must not break the native multitouch controls.
	_touch(0, Vector2(130, 560), true)
	_drag(0, Vector2(180, 520), Vector2(50, -40))
	_expect(game.controls.joystick_value.length() > 0.1, "joystick responds to touch")
	var previous_yaw: float = game.player.cam_yaw
	_touch(1, Vector2(850, 350), true)
	_drag(1, Vector2(890, 350), Vector2(40, 0))
	_expect(game.player.cam_yaw != previous_yaw, "a second finger can turn the camera")
	var jump_center: Vector2 = root.get_visible_rect().size - Vector2(110, 120)
	_touch(2, jump_center, true)
	_touch(2, jump_center, false)
	_expect(_jump_count == 1, "a third finger can press PULAR")
	_touch(1, Vector2(890, 350), false)
	_touch(0, Vector2(180, 520), false)
	_expect(game.controls.joystick_value == Vector2.ZERO, "releasing the joystick stops input")

	# Check the first tag too: starting must lead to a working infection round.
	var tagger: Gorilla = game.gorillas[0]
	var victim: Gorilla = game.gorillas[1]
	tagger.set_infected(true)
	victim.set_infected(false)
	game._tag(tagger, victim)
	_expect(victim.is_infected, "tagging infects the victim without interrupting the game")

	game._end_match(game.player)
	await _settle_layout()
	_expect(restart_button.is_visible_in_tree(), "restart button appears at match end")
	await _tap(restart_button)
	_expect(_restart_count == 1, "a native touch activates JOGAR NOVAMENTE exactly once")
	_check_playing(game, "touch on JOGAR NOVAMENTE")

	# Verify a real desktop mouse still works, with touch emulation also enabled.
	game._end_match(game.player)
	await _settle_layout()
	await _click(restart_button)
	_expect(_restart_count == 2, "a mouse click activates JOGAR NOVAMENTE exactly once")
	_check_playing(game, "mouse click on JOGAR NOVAMENTE")

	game.free()
	await process_frame
	if _failures == 0:
		print("All menu/input regression tests passed.")
	quit(0 if _failures == 0 else 1)


func _check_playing(game, source: String) -> void:
	_expect(game.round_state == "playing", source + " starts a round")
	_expect(game.controls.is_visible_in_tree(), source + " enables gameplay controls")
	_expect(game.player.camera_active, source + " activates the player camera")


func _settle_layout() -> void:
	await process_frame
	await process_frame


func _tap(button: Button) -> void:
	var center := button.get_global_rect().get_center()
	_touch(0, center, true)
	await process_frame
	_touch(0, center, false)
	await process_frame


func _touch(index: int, pos: Vector2, pressed: bool) -> void:
	var event := InputEventScreenTouch.new()
	event.index = index
	event.position = pos
	event.pressed = pressed
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _drag(index: int, pos: Vector2, relative: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.index = index
	event.position = pos
	event.relative = relative
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _click(button: Button) -> void:
	var center := button.get_global_rect().get_center()
	var motion := InputEventMouseMotion.new()
	motion.position = center
	motion.global_position = center
	Input.parse_input_event(motion)
	Input.flush_buffered_events()
	for pressed in [true, false]:
		var event := InputEventMouseButton.new()
		event.button_index = MOUSE_BUTTON_LEFT
		event.button_mask = MOUSE_BUTTON_MASK_LEFT if pressed else 0
		event.position = center
		event.global_position = center
		event.pressed = pressed
		Input.parse_input_event(event)
		Input.flush_buffered_events()
		await process_frame


func _on_play() -> void:
	_play_count += 1


func _on_restart() -> void:
	_restart_count += 1


func _on_jump() -> void:
	_jump_count += 1
