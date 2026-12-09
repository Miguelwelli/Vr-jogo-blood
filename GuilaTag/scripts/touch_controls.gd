extends Control
class_name TouchControls
## Touch controls for mobile: dynamic virtual joystick (left side),
## camera drag (right side) and a jump button.
## Also works with the mouse on desktop (emulate touch from mouse).

signal jump_requested
signal look_moved(relative: Vector2)

const JOY_RADIUS: float = 95.0
const JUMP_RADIUS: float = 58.0

var joystick_value: Vector2 = Vector2.ZERO

var _joy_touch: int = -1
var _joy_origin: Vector2 = Vector2.ZERO
var _look_touch: int = -1
var _jump_touch: int = -1
var _jump_down: bool = false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)


func _jump_center() -> Vector2:
	var size := get_viewport_rect().size
	return Vector2(size.x - 110.0, size.y - 120.0)


func _input(event: InputEvent) -> void:
	if not visible:
		return
	if event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		if t.pressed:
			_touch_start(t.index, t.position)
		else:
			_touch_end(t.index)
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		_touch_drag(d.index, d.position, d.relative)


func _touch_start(index: int, pos: Vector2) -> void:
	if pos.distance_to(_jump_center()) < JUMP_RADIUS + 18.0:
		_jump_touch = index
		_jump_down = true
		jump_requested.emit()
		queue_redraw()
		return
	var half := get_viewport_rect().size.x * 0.45
	if pos.x < half and _joy_touch == -1:
		_joy_touch = index
		_joy_origin = pos
		joystick_value = Vector2.ZERO
		queue_redraw()
	elif _look_touch == -1:
		_look_touch = index


func _touch_drag(index: int, pos: Vector2, relative: Vector2) -> void:
	if index == _joy_touch:
		var v := (pos - _joy_origin) / JOY_RADIUS
		if v.length() > 1.0:
			v = v.normalized()
		joystick_value = v
		queue_redraw()
	elif index == _look_touch:
		look_moved.emit(relative)


func _touch_end(index: int) -> void:
	if index == _joy_touch:
		_joy_touch = -1
		joystick_value = Vector2.ZERO
		queue_redraw()
	elif index == _look_touch:
		_look_touch = -1
	elif index == _jump_touch:
		_jump_touch = -1
		_jump_down = false
		queue_redraw()


func _draw() -> void:
	# Jump button
	var jc := _jump_center()
	var jump_col := Color(1.0, 0.75, 0.2, 0.85) if _jump_down else Color(1.0, 1.0, 1.0, 0.35)
	draw_circle(jc, JUMP_RADIUS, jump_col)
	draw_arc(jc, JUMP_RADIUS, 0.0, TAU, 48, Color(1, 1, 1, 0.7), 3.0)
	var font := get_theme_default_font()
	var text := "PULAR"
	var ts := font.get_string_size(text, HORIZONTAL_ALIGNMENT_CENTER, -1.0, 22)
	draw_string(font, jc + Vector2(-ts.x * 0.5, ts.y * 0.35), text, HORIZONTAL_ALIGNMENT_LEFT, -1.0, 22, Color(0.1, 0.1, 0.1, 0.9))

	# Joystick
	if _joy_touch != -1:
		draw_circle(_joy_origin, JOY_RADIUS, Color(1, 1, 1, 0.18))
		draw_arc(_joy_origin, JOY_RADIUS, 0.0, TAU, 48, Color(1, 1, 1, 0.5), 3.0)
		var knob := _joy_origin + joystick_value * JOY_RADIUS * 0.62
		draw_circle(knob, 38.0, Color(1, 1, 1, 0.55))
	else:
		# Idle hint
		var hint := Vector2(130.0, get_viewport_rect().size.y - 150.0)
		draw_circle(hint, JOY_RADIUS, Color(1, 1, 1, 0.08))
		draw_arc(hint, JOY_RADIUS, 0.0, TAU, 48, Color(1, 1, 1, 0.25), 2.0)
