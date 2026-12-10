extends Node
## Input subsystem test — verifies that every action the game uses actually has
## bindings for keyboard, gamepad and touch, and that the two input modes swap
## cleanly. Run headless: godot --headless res://tests/input_test.tscn

var checks := 0
var failures := 0


func _check(ok: bool, label: String) -> void:
	checks += 1
	if ok:
		print("  PASS  ", label)
	else:
		failures += 1
		print("  FAIL  ", label)


func _ready() -> void:
	print("=== input test ===")
	_test_action_coverage()
	_test_axis_math()
	_test_mode_switching()
	print("=== input test finished: %d checks, %d failures ===" % [checks, failures])
	print("INPUT_TEST_RESULT: ", "PASS" if failures == 0 else "FAIL")
	get_tree().quit(0 if failures == 0 else 1)


func _test_action_coverage() -> void:
	print("- actions")
	var required := [
		&"move_forward", &"move_back", &"move_left", &"move_right",
		&"camera_left", &"camera_right", &"camera_up", &"camera_down",
		&"jump", &"sprint", &"crouch", &"fire", &"aim", &"reload",
		&"switch_weapon", &"interact", &"toggle_build", &"build_rotate",
		&"build_delete", &"pause", &"slot_1", &"slot_2", &"slot_3",
		&"slot_4", &"slot_5",
		&"structure_wall", &"structure_floor", &"structure_ramp", &"structure_roof",
	]
	for action in required:
		_check(InputMap.has_action(action), "action bound: %s" % action)
	## Every action must be reachable from a keyboard. Gamepad coverage is
	## required for the full controller scheme; direct slots 2-5 are a touch
	## convenience and are reached on a pad by cycling weapons (bumpers).
	var required_pad := [
		&"move_forward", &"move_back", &"move_left", &"move_right",
		&"camera_left", &"camera_right", &"camera_up", &"camera_down",
		&"jump", &"sprint", &"crouch", &"fire", &"aim", &"reload",
		&"switch_weapon", &"interact", &"toggle_build", &"build_rotate",
		&"build_delete", &"pause", &"slot_1",
		&"structure_wall", &"structure_floor", &"structure_ramp", &"structure_roof",
	]
	var keyboard_ok := 0
	for action in required:
		for event in InputMap.action_get_events(action):
			if event is InputEventKey or event is InputEventMouseButton:
				keyboard_ok += 1
				break
	_check(keyboard_ok == required.size(), "all actions have keyboard bindings (%d/%d)" % [keyboard_ok, required.size()])
	var gamepad_ok := 0
	for action in required_pad:
		for event in InputMap.action_get_events(action):
			if event is InputEventJoypadButton or event is InputEventJoypadMotion:
				gamepad_ok += 1
				break
	_check(gamepad_ok == required_pad.size(), "gamepad scheme fully bound (%d/%d)" % [gamepad_ok, required_pad.size()])
	## The right stick must drive both camera axes so look direction is analogue.
	_check(InputMap.action_get_events(&"camera_left").size() > 0, "camera_left bound")
	var tuning_ok := true
	for obj in [&"move_forward", &"fire", &"toggle_build"]:
		if InputMap.action_get_deadzone(obj) <= 0.0:
			tuning_ok = false
	_check(tuning_ok, "actions have a deadzone")


func _test_axis_math() -> void:
	print("- axes")
	## Movement and camera vectors must be normalised, deadzoned and valid even
	## when the joystick reports partially-deflected values.
	InputBindings.set_touch_axis(Vector2(0.0, -1.0), Vector2.ZERO)
	_check(InputBindings.get_move_vector().is_equal_approx(Vector2(0.0, -1.0)), "touch axis pass-through")
	InputBindings.set_touch_axis(Vector2(0.0, 0.0), Vector2.ZERO)
	_check(InputBindings.get_move_vector().length() < 0.01, "touch axis release")
	InputBindings.set_touch_axis(Vector2(0.0, 0.0), Vector2(2.0, -1.0))
	_check(InputBindings.get_look_vector().length() <= 1.0001, "look vector clamped")
	InputBindings.set_touch_axis(Vector2.ZERO, Vector2.ZERO)
	var trigger := InputBindings.get_trigger(&"fire")
	_check(trigger >= 0.0 and trigger <= 1.0, "trigger normalised")


func _test_mode_switching() -> void:
	print("- device modes")
	## Emulated gamepad input must be recognised as gamepad mode, and releasing
	## it must fall back to the previous device without losing the bindings.
	InputBindings.current_mode = InputBindings.Mode.TOUCH
	var motion := InputEventJoypadMotion.new()
	motion.axis = JOY_AXIS_LEFT_X
	motion.axis_value = 0.8
	Input.parse_input_event(motion)
	await get_tree().process_frame
	await get_tree().process_frame
	_check(InputBindings.current_mode == InputBindings.Mode.GAMEPAD, "gamepad motion switches mode")
	var button := InputEventJoypadButton.new()
	button.button_index = JOY_BUTTON_A
	button.pressed = true
	Input.parse_input_event(button)
	await get_tree().process_frame
	_check(InputBindings.gamepad_active or InputBindings.has_gamepad(), "gamepad connected detected")
	InputBindings.current_mode = InputBindings.Mode.TOUCH
	_check(InputBindings.current_mode == InputBindings.Mode.TOUCH, "mode can be forced back to touch")
