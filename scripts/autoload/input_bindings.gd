extends Node
## InputBindings — single source of truth for every gameplay action.
##
## The bindings are built at runtime instead of living in project.godot so the
## mobile loadout can be swapped at runtime (touch / gamepad / keyboard+mouse)
## from the settings menu without touching the saved project file.
##
## Layers:
##   Keyboard + mouse  -> development / PC testing (gamepad layout mirrored)
##   Gamepad           -> standard SDL layout, hot-plug aware
##   Touch             -> produced by the on-screen controls (TouchControls pushes
##                        normalised values through `set_touch_axis/trigger`), so
##                        gameplay code only ever reads Input actions.

signal input_mode_changed(mode: int)

enum Mode { TOUCH, GAMEPAD, DESKTOP }

const ACTIONS: Array[StringName] = [
	&"move_left", &"move_right", &"move_forward", &"move_back",
	&"jump", &"sprint", &"crouch",
	&"camera_left", &"camera_right", &"camera_up", &"camera_down",
	&"fire", &"aim", &"reload", &"switch_weapon", &"interact",
	&"toggle_build", &"build_rotate", &"build_confirm", &"build_delete",
	&"slot_1", &"slot_2", &"slot_3", &"slot_4", &"slot_5",
	&"structure_wall", &"structure_floor", &"structure_ramp", &"structure_roof",
	&"pause",
]

## Axis values produced by the touchscreen layer (already normalised).
var touch_move := Vector2.ZERO
var touch_look := Vector2.ZERO
## Trigger strengths 0..1 fed by touch buttons.
var touch_trigger := {&"fire": 0.0, &"aim": 0.0, &"sprint": 0.0, &"crouch": 0.0}

var current_mode: int = Mode.DESKTOP
var gamepad_active := false

var _last_device := -1
var _last_mode := -1
var _stick_deadzone := 0.22


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_register_actions()
	_apply_keyboard_mouse()
	_apply_gamepad()
	Input.joy_connection_changed.connect(_on_joy_connection_changed)
	_last_device = _detect_device()


func _process(_delta: float) -> void:
	var device := _detect_device()
	if device != _last_device:
		_last_device = device
		_refresh_mode()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		_clear_inputs()


func _clear_inputs() -> void:
	touch_move = Vector2.ZERO
	touch_look = Vector2.ZERO
	for key in touch_trigger.keys():
		touch_trigger[key] = 0.0


# ---------------------------------------------------------------- detection
func _detect_device() -> int:
	if _any_gamepad_pressed():
		gamepad_active = true
		return Mode.GAMEPAD
	if touch_move.length_squared() > 0.0001 or touch_look.length_squared() > 0.0001:
		if gamepad_active:
			gamepad_active = false
		return _mobile_preferred_mode()
	return current_mode


func _mobile_preferred_mode() -> int:
	if DisplayServer.is_touchscreen_available() or OS.has_feature("mobile"):
		return Mode.TOUCH
	return Mode.GAMEPAD if gamepad_active else Mode.DESKTOP


func _any_gamepad_pressed() -> bool:
	if Input.get_connected_joypads().is_empty():
		return false
	for action in [&"jump", &"fire", &"aim", &"toggle_build", &"interact", &"reload"]:
		if Input.is_action_pressed(action):
			## Gamepad events are the only source that can press these actions
			## while the touchscreen layer is idle, so a pressed action is a
			## reliable "gamepad is being used" signal.
			return true
	return false


func _refresh_mode() -> void:
	var mode := _mobile_preferred_mode()
	if mode == _last_mode:
		return
	_last_mode = mode
	current_mode = mode
	input_mode_changed.emit(mode)


func _on_joy_connection_changed(_device: int, connected: bool) -> void:
	gamepad_active = connected and not Input.get_connected_joypads().is_empty()
	if connected:
		_apply_gamepad()
	_refresh_mode()
	input_mode_changed.emit(_mobile_preferred_mode())


# ---------------------------------------------------------------- helpers
func _register_actions() -> void:
	for action in ACTIONS:
		if not InputMap.has_action(action):
			InputMap.add_action(action, 0.2)


func _add_event(action: StringName, event: InputEvent) -> void:
	if not InputMap.has_action(action):
		InputMap.add_action(action, 0.2)
	InputMap.action_add_event(action, event)


func _key(action: StringName, keycode: Key) -> void:
	var ev := InputEventKey.new()
	ev.physical_keycode = keycode
	_add_event(action, ev)


func _mouse_button(action: StringName, button: MouseButton) -> void:
	var ev := InputEventMouseButton.new()
	ev.button_index = button
	_add_event(action, ev)


func _joy_button(action: StringName, button: JoyButton, axis: JoyAxis = JOY_AXIS_INVALID, axis_value: float = 1.0) -> void:
	var ev := InputEventJoypadButton.new()
	ev.button_index = button
	_add_event(action, ev)


func _joy_axis(action: StringName, axis: JoyAxis, value: float) -> void:
	var ev := InputEventJoypadMotion.new()
	ev.axis = axis
	ev.axis_value = value
	_add_event(action, ev)


# ---------------------------------------------------------------- layering
func _apply_keyboard_mouse() -> void:
	## Movement: WASD + arrow keys.
	_key(&"move_forward", KEY_W)
	_key(&"move_forward", KEY_UP)
	_key(&"move_back", KEY_S)
	_key(&"move_back", KEY_DOWN)
	_key(&"move_left", KEY_A)
	_key(&"move_left", KEY_LEFT)
	_key(&"move_right", KEY_D)
	_key(&"move_right", KEY_RIGHT)
	_key(&"jump", KEY_SPACE)
	_key(&"sprint", KEY_SHIFT)
	_key(&"crouch", KEY_CTRL)
	_key(&"crouch", KEY_C)
	_key(&"camera_left", KEY_Q)
	_key(&"camera_right", KEY_E)
	_key(&"camera_up", KEY_R)
	_key(&"camera_down", KEY_F)
	_mouse_button(&"fire", MOUSE_BUTTON_LEFT)
	_mouse_button(&"aim", MOUSE_BUTTON_RIGHT)
	_key(&"reload", KEY_R)
	_key(&"switch_weapon", KEY_TAB)
	_key(&"interact", KEY_F)
	_key(&"toggle_build", KEY_B)
	_key(&"build_rotate", KEY_T)
	_key(&"build_confirm", KEY_ENTER)
	_key(&"build_confirm", KEY_KP_ENTER)
	_key(&"build_delete", KEY_X)
	_key(&"slot_1", KEY_1)
	_key(&"slot_2", KEY_2)
	_key(&"slot_3", KEY_3)
	_key(&"slot_4", KEY_4)
	_key(&"slot_5", KEY_5)
	_key(&"structure_wall", KEY_Z)
	_key(&"structure_floor", KEY_X)
	_key(&"structure_ramp", KEY_V)
	_key(&"structure_roof", KEY_N)
	_key(&"pause", KEY_ESCAPE)


func _apply_gamepad() -> void:
	## Movement stick.
	_joy_axis(&"move_left", JOY_AXIS_LEFT_X, -1.0)
	_joy_axis(&"move_right", JOY_AXIS_LEFT_X, 1.0)
	_joy_axis(&"move_forward", JOY_AXIS_LEFT_Y, -1.0)
	_joy_axis(&"move_back", JOY_AXIS_LEFT_Y, 1.0)
	## Camera stick.
	_joy_axis(&"camera_left", JOY_AXIS_RIGHT_X, -1.0)
	_joy_axis(&"camera_right", JOY_AXIS_RIGHT_X, 1.0)
	_joy_axis(&"camera_up", JOY_AXIS_RIGHT_Y, -1.0)
	_joy_axis(&"camera_down", JOY_AXIS_RIGHT_Y, 1.0)
	## Face buttons / shoulders / triggers.
	_joy_button(&"jump", JOY_BUTTON_A)
	## Sprint on the left-stick click is standard for mobile BRs; crouch on B.
	_joy_button(&"sprint", JOY_BUTTON_LEFT_STICK)
	_joy_button(&"crouch", JOY_BUTTON_B)
	_joy_axis(&"fire", JOY_AXIS_TRIGGER_RIGHT, 1.0)
	_joy_axis(&"aim", JOY_AXIS_TRIGGER_LEFT, 1.0)
	_joy_button(&"reload", JOY_BUTTON_X)
	_joy_button(&"switch_weapon", JOY_BUTTON_RIGHT_SHOULDER)
	_joy_button(&"switch_weapon", JOY_BUTTON_LEFT_SHOULDER)
	_joy_button(&"interact", JOY_BUTTON_Y)
	_joy_button(&"toggle_build", JOY_BUTTON_LEFT_SHOULDER)
	_joy_button(&"pause", JOY_BUTTON_START)
	_joy_button(&"build_rotate", JOY_BUTTON_RIGHT_STICK)
	_joy_button(&"build_delete", JOY_BUTTON_BACK)
	_joy_button(&"structure_wall", JOY_BUTTON_DPAD_UP)
	_joy_button(&"structure_floor", JOY_BUTTON_DPAD_DOWN)
	_joy_button(&"structure_ramp", JOY_BUTTON_DPAD_LEFT)
	_joy_button(&"structure_roof", JOY_BUTTON_DPAD_RIGHT)
	## Inventory slot 1..5: bumped from the HUD on touch; on a pad the bumpers
	## cycle weapons and the right-stick press jumps to slot 1.
	_joy_button(&"slot_1", JOY_BUTTON_RIGHT_STICK)
	## Build confirmation shares the interact face button (Y): in build mode Y
	## places the piece, out of build mode it interacts.
	_joy_button(&"build_confirm", JOY_BUTTON_Y)


# ---------------------------------------------------------------- public API
## Called by TouchControls every frame with normalised (-1..1) values.
func set_touch_axis(move: Vector2, look: Vector2) -> void:
	touch_move = move
	touch_look = look


func set_touch_trigger(action: StringName, value: float) -> void:
	if touch_trigger.has(action):
		touch_trigger[action] = clampf(value, 0.0, 1.0)


## Returns -1..1 for the movement axes combining keyboard, gamepad and touch.
func get_move_vector() -> Vector2:
	var v := Vector2(
		Input.get_action_strength(&"move_right") - Input.get_action_strength(&"move_left"),
		Input.get_action_strength(&"move_back") - Input.get_action_strength(&"move_forward")
	)
	v += touch_move
	if v.length() > 1.0:
		v = v.normalized()
	return v


## Returns -1..1 for the look axes. The touch layer feeds deltas via TouchControls.
func get_look_vector() -> Vector2:
	var v := Vector2(
		Input.get_action_strength(&"camera_right") - Input.get_action_strength(&"camera_left"),
		Input.get_action_strength(&"camera_down") - Input.get_action_strength(&"camera_up")
	)
	v += touch_look
	if v.length() > 1.0:
		v = v.normalized()
	return v


func get_trigger(action: StringName) -> float:
	var strength := Input.get_action_strength(action)
	if touch_trigger.has(action):
		strength = maxf(strength, touch_trigger[action])
	return strength


func is_action(action: StringName) -> bool:
	if Input.is_action_pressed(action):
		return true
	if touch_trigger.has(action):
		return touch_trigger[action] > 0.5
	return false


func consume_action(action: StringName) -> bool:
	if Input.is_action_just_pressed(action):
		return true
	var flag: String = str(action) + "_touch"
	if has_meta(flag):
		remove_meta(flag)
		return true
	return false


func push_touch_action(action: StringName) -> void:
	var flag: String = str(action) + "_touch"
	set_meta(flag, true)


func using_touch() -> bool:
	return current_mode == Mode.TOUCH


func has_gamepad() -> bool:
	return not Input.get_connected_joypads().is_empty()
