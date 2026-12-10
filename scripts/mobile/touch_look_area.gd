class_name TouchLookArea
extends Control
## TouchLookArea — right-thumb camera drag surface.
##
## Multi-touch friendly: it tracks the first finger that lands on it and applies
## the per-frame pixel delta to the camera. The area never swallows clicks meant
## for the action buttons because those are siblings drawn on top with STOP
## mouse filters (Godot delivers the event to the top-most control first).

signal look_delta(delta_px: Vector2)
signal touch_released

@export var sensitivity_scale := 1.0

var _touch_index := -1
var _last_pos := Vector2.ZERO
var _mouse_dragging := false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_PASS
	focus_mode = Control.FOCUS_NONE


func _gui_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		if t.pressed and _touch_index == -1:
			_touch_index = t.index
			_last_pos = t.position
			accept_event()
		elif not t.pressed and t.index == _touch_index:
			_touch_index = -1
			accept_event()
	elif event is InputEventScreenDrag:
		var d := event as InputEventScreenDrag
		if d.index == _touch_index:
			look_delta.emit(d.relative * sensitivity_scale)
			accept_event()
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_RIGHT or (mb.button_index == MOUSE_BUTTON_LEFT and Input.is_key_pressed(KEY_ALT)):
			_mouse_dragging = mb.pressed
			accept_event()
	elif event is InputEventMouseMotion and _mouse_dragging:
		look_delta.emit((event as InputEventMouseMotion).relative * sensitivity_scale)
		accept_event()


func is_touching() -> bool:
	return _touch_index != -1 or _mouse_dragging
