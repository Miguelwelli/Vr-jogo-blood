class_name VirtualJoystick
extends Control
## VirtualJoystick — left-thumb movement stick with visual ring.
##
## The control is "floating-aware": the base ring sits at its anchor, but the
## touch that starts inside the generous hit circle can drag beyond the ring
## (clamped). The normalised output is fed to InputBindings.set_touch_axis so the
## player controller keeps reading the same movement actions as gamepad/mouse.

signal moved(value: Vector2)
signal pressed
signal released

@export var outer_radius := 92.0
@export var knob_radius := 38.0
@export var deadzone := 0.12
@export var dynamic_origin := true
@export var accent := Color(1.0, 0.68, 0.28)

var value := Vector2.ZERO
var _active_index := -1
var _origin := Vector2.ZERO
var _knob := Vector2.ZERO
var _knob_display := Vector2.ZERO
var _pulse := 0.0
var _base_alpha := 0.30


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	focus_mode = Control.FOCUS_NONE
	_origin = size * 0.5
	_knob = _origin
	set_process(true)


func _process(delta: float) -> void:
	_knob_display = _knob_display.lerp(_knob, clampf(22.0 * delta, 0.0, 1.0))
	_pulse = maxf(0.0, _pulse - delta * 2.4)
	queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		if t.pressed:
			if _active_index == -1 and _inside_hit(t.position):
				_begin(t.position, t.index)
		else:
			if t.index == _active_index:
				_end()
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		if d.index == _active_index:
			_drag(d.position)
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed and _active_index == -1:
				_begin(mb.position, -2)
			elif not mb.pressed and _active_index == -2:
				_end()
	elif event is InputEventMouseMotion and _active_index == -2:
		_drag((event as InputEventMouseMotion).position)


func _inside_hit(pos: Vector2) -> bool:
	if dynamic_origin:
		return true
	return pos.distance_to(_origin) <= outer_radius * 1.35


func _begin(pos: Vector2, index: int) -> void:
	_active_index = index
	_pulse = 1.0
	if dynamic_origin:
		_origin = pos
		_knob = pos
		_knob_display = pos
	pressed.emit()
	_update_value(pos)


func _drag(pos: Vector2) -> void:
	_knob = pos
	_update_value(pos)


func _end() -> void:
	_active_index = -1
	value = Vector2.ZERO
	_knob = _origin
	_knob_display = _origin
	if dynamic_origin:
		## Return to the control centre when released so the ring is stable.
		_origin = size * 0.5
	released.emit()
	moved.emit(Vector2.ZERO)


func _update_value(pos: Vector2) -> void:
	var delta := pos - _origin
	var radius := outer_radius
	if delta.length() > radius:
		delta = delta.normalized() * radius
	_knob = _origin + delta
	var v := delta / radius
	var magnitude := v.length()
	if magnitude < deadzone:
		v = Vector2.ZERO
	else:
		## Rescale so the output is continuous around the deadzone.
		v = v.normalized() * ((magnitude - deadzone) / (1.0 - deadzone))
	value = v
	moved.emit(value)


func current_value() -> Vector2:
	return value


func is_active() -> bool:
	return _active_index != -1


func set_alpha(a: float) -> void:
	_base_alpha = a


func _draw() -> void:
	var center := _origin if _active_index != -1 else size * 0.5
	var pulse_alpha := _base_alpha + _pulse * 0.18
	## Outer ring
	draw_circle(center, outer_radius, Color(0.04, 0.07, 0.12, pulse_alpha * 0.55))
	draw_arc(center, outer_radius - 1.0, 0.0, TAU, 48, Color(1, 1, 1, pulse_alpha * 0.75), 2.0, true)
	draw_arc(center, outer_radius * 0.62, 0.0, TAU, 40, Color(1, 1, 1, pulse_alpha * 0.22), 1.2, true)
	## Direction ticks
	for i in 4:
		var a := TAU * float(i) / 4.0
		var dir := Vector2(cos(a), sin(a))
		draw_line(center + dir * (outer_radius + 4.0), center + dir * (outer_radius + 12.0), Color(1, 1, 1, pulse_alpha * 0.45), 2.0, true)
	## Knob
	var knob_pos := _knob_display if _active_index != -1 else center
	var knob_col := Color(accent.r, accent.g, accent.b, 0.55 + _pulse * 0.3)
	draw_circle(knob_pos, knob_radius, Color(0.06, 0.09, 0.14, 0.72))
	draw_circle(knob_pos, knob_radius * 0.82, Color(knob_col.r, knob_col.g, knob_col.b, 0.32))
	draw_arc(knob_pos, knob_radius * 0.82, 0.0, TAU, 32, knob_col, 2.4, true)
	draw_circle(knob_pos, knob_radius * 0.20, Color(1, 1, 1, 0.55))
