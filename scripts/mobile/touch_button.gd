class_name TouchButton
extends Control
## TouchButton — a drawn, touch-friendly action button.
##
## Renders its own icon (vector drawing through CanvasItem, no textures) and
## emits pressed/released/held signals. Uses `button_mask`-style multi-touch via
## _gui_input, so several fingers can press different buttons simultaneously.
## `hold_action` drives continuous gameplay actions such as fire/sprint.

signal pressed
signal released
signal hold_tick
signal tapped

@export var icon: String = "jump"
@export var label: String = ""
@export var accent := Color(0.95, 0.62, 0.25)
@export var round_button := true
@export var hold_enabled := false
@export var hold_interval := 0.15
@export var size_scale := 1.0
@export var dimmed := false

var _pressed := false
var _hold_timer := 0.0
var _pulse := 0.0
var _touch_index := -1
var _radius := 44.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	focus_mode = Control.FOCUS_NONE
	clip_contents = false


func set_icon(new_icon: String) -> void:
	icon = new_icon
	queue_redraw()


func set_dimmed(value: bool) -> void:
	if dimmed == value:
		return
	dimmed = value
	queue_redraw()


func _process(delta: float) -> void:
	_pulse = maxf(0.0, _pulse - delta * 3.0)
	if _pressed and hold_enabled:
		_hold_timer += delta
		if _hold_timer >= hold_interval:
			_hold_timer = 0.0
			hold_tick.emit()
	if _pulse > 0.0:
		queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		if touch.pressed:
			## Allow the button to take ownership of a new finger only if idle.
			if not _pressed:
				_touch_index = touch.index
				_press()
				accept_event()
		else:
			if touch.index == _touch_index:
				_touch_index = -1
				_release()
				accept_event()
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT or mb.button_index == MOUSE_BUTTON_RIGHT:
			if mb.pressed:
				if not _pressed:
					_press()
			else:
				if _pressed:
					_release()
				accept_event()
	elif event is InputEventScreenDrag:
		pass


func _press() -> void:
	_pressed = true
	_hold_timer = 0.0
	_pulse = 1.0
	scale = Vector2.ONE * 0.93
	queue_redraw()
	pressed.emit()
	tapped.emit()


func _release() -> void:
	_pressed = false
	scale = Vector2.ONE
	queue_redraw()
	released.emit()


func is_pressed() -> bool:
	return _pressed


func _draw() -> void:
	var center := size * 0.5
	_radius = minf(size.x, size.y) * 0.5
	var alpha := 0.35 if dimmed else 1.0
	var base_color := Color(0.06, 0.09, 0.14, 0.52 * alpha)
	var border_color := Color(accent.r, accent.g, accent.b, (0.55 + _pulse * 0.35) * alpha)
	if _pressed:
		base_color = Color(accent.r, accent.g, accent.b, 0.34)
		border_color = Color(1, 1, 1, 0.9)
	if round_button:
		draw_circle(center, _radius, base_color)
		draw_arc(center, _radius - 2.0, 0.0, TAU, 40, border_color, 2.5, true)
		draw_arc(center, _radius * 0.72, 0.0, TAU, 32, Color(1, 1, 1, 0.06), 1.0, true)
	else:
		var rect := Rect2(Vector2(3, 3), size - Vector2(6, 6))
		draw_rect(rect, base_color, true)
		draw_rect(rect, border_color, false, 2.5)
	_draw_icon(center, _radius, Color(1, 1, 1, 0.92 * alpha))
	if label != "":
		var font := get_theme_default_font()
		var fs := int(clampf(_radius * 0.34, 10.0, 20.0))
		var text_size := font.get_string_size(label, HORIZONTAL_ALIGNMENT_CENTER, -1, fs)
		draw_string(font, center + Vector2(-text_size.x * 0.5, _radius * 0.62), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(1, 1, 1, 0.85 * alpha))


func _draw_icon(center: Vector2, r: float, color: Color) -> void:
	var s := r * 0.46
	match icon:
		"jump":
			var pts := PackedVector2Array([
				center + Vector2(-s * 0.9, s * 0.15),
				center + Vector2(0, -s * 0.85),
				center + Vector2(s * 0.9, s * 0.15),
			])
			draw_polyline(pts, color, 3.0, true)
			draw_line(center + Vector2(0, -s * 0.7), center + Vector2(0, s * 0.65), color, 3.0, true)
			draw_line(center + Vector2(-s * 0.34, s * 0.3), center + Vector2(0, s * 0.7), color, 3.0, true)
			draw_line(center + Vector2(s * 0.34, s * 0.3), center + Vector2(0, s * 0.7), color, 3.0, true)
		"fire":
			draw_circle(center, s * 0.72, Color(1, 0.45, 0.3, color.a))
			draw_arc(center, s * 0.95, 0, TAU, 28, color, 2.0, true)
			draw_line(center + Vector2(-s * 0.45, 0), center + Vector2(s * 0.45, 0), color, 2.5)
			draw_line(center + Vector2(0, -s * 0.45), center + Vector2(0, s * 0.45), color, 2.5)
		"aim":
			draw_arc(center, s * 0.8, 0, TAU, 30, color, 2.2, true)
			draw_circle(center, s * 0.16, color)
			draw_line(center + Vector2(-s, 0), center + Vector2(-s * 0.55, 0), color, 2.4)
			draw_line(center + Vector2(s * 0.55, 0), center + Vector2(s, 0), color, 2.4)
			draw_line(center + Vector2(0, -s), center + Vector2(0, -s * 0.55), color, 2.4)
			draw_line(center + Vector2(0, s * 0.55), center + Vector2(0, s), color, 2.4)
		"reload":
			draw_arc(center, s * 0.78, deg_to_rad(-40), deg_to_rad(230), 26, color, 2.6, true)
			var tip := center + Vector2(cos(deg_to_rad(-40)), sin(deg_to_rad(-40))) * s * 0.78
			draw_colored_polygon(PackedVector2Array([
				tip + Vector2(-s * 0.28, -s * 0.05),
				tip + Vector2(s * 0.14, -s * 0.3),
				tip + Vector2(s * 0.05, s * 0.2),
			]), color)
		"crouch":
			draw_rect(Rect2(center + Vector2(-s * 0.6, -s * 0.15), Vector2(s * 1.2, s * 0.3)), color)
			draw_line(center + Vector2(-s * 0.7, s * 0.55), center + Vector2(s * 0.7, s * 0.55), color, 2.0, true)
			draw_circle(center + Vector2(0, -s * 0.55), s * 0.28, color)
		"sprint":
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(-s * 0.9, -s * 0.55),
				center + Vector2(s * 0.05, 0),
				center + Vector2(-s * 0.9, s * 0.55),
			]), color)
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(-s * 0.15, -s * 0.55),
				center + Vector2(s * 0.8, 0),
				center + Vector2(-s * 0.15, s * 0.55),
			]), color)
		"build":
			draw_rect(Rect2(center + Vector2(-s * 0.75, -s * 0.75), Vector2(s * 0.7, s * 0.7)), color, false, 2.2)
			draw_rect(Rect2(center + Vector2(s * 0.05, -s * 0.75), Vector2(s * 0.7, s * 0.7)), color, false, 2.2)
			draw_rect(Rect2(center + Vector2(-s * 0.75, s * 0.05), Vector2(s * 0.7, s * 0.7)), color, false, 2.2)
			draw_rect(Rect2(center + Vector2(s * 0.05, s * 0.05), Vector2(s * 0.7, s * 0.7)), color, false, 2.2)
		"wall":
			draw_rect(Rect2(center + Vector2(-s * 0.75, -s * 0.75), Vector2(s * 1.5, s * 1.5)), Color(color.r, color.g, color.b, 0.35))
			draw_rect(Rect2(center + Vector2(-s * 0.75, -s * 0.75), Vector2(s * 1.5, s * 1.5)), color, false, 2.2)
		"floor":
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(-s * 0.85, s * 0.15),
				center + Vector2(0, -s * 0.35),
				center + Vector2(s * 0.85, s * 0.15),
				center + Vector2(0, s * 0.65),
			]), Color(color.r, color.g, color.b, 0.35))
			draw_polyline(PackedVector2Array([
				center + Vector2(-s * 0.85, s * 0.15),
				center + Vector2(0, -s * 0.35),
				center + Vector2(s * 0.85, s * 0.15),
				center + Vector2(0, s * 0.65),
				center + Vector2(-s * 0.85, s * 0.15),
			]), color, 2.2, true)
		"ramp":
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(-s * 0.85, s * 0.6),
				center + Vector2(-s * 0.85, s * 0.25),
				center + Vector2(s * 0.85, -s * 0.45),
				center + Vector2(s * 0.85, -s * 0.05),
			]), Color(color.r, color.g, color.b, 0.35))
			draw_polyline(PackedVector2Array([
				center + Vector2(-s * 0.85, s * 0.6),
				center + Vector2(-s * 0.85, s * 0.25),
				center + Vector2(s * 0.85, -s * 0.45),
				center + Vector2(s * 0.85, -s * 0.05),
				center + Vector2(-s * 0.85, s * 0.6),
			]), color, 2.2, true)
		"roof":
			draw_polyline(PackedVector2Array([
				center + Vector2(-s * 0.9, s * 0.35),
				center + Vector2(0, -s * 0.55),
				center + Vector2(s * 0.9, s * 0.35),
			]), color, 2.4, true)
			draw_line(center + Vector2(-s * 0.9, s * 0.35), center + Vector2(s * 0.9, s * 0.35), color, 2.0, true)
			draw_line(center + Vector2(0, -s * 0.55), center + Vector2(0, s * 0.35), color, 1.4, true)
		"rotate":
			draw_arc(center, s * 0.7, deg_to_rad(30), deg_to_rad(330), 26, color, 2.6, true)
			var tip2 := center + Vector2(cos(deg_to_rad(30)), sin(deg_to_rad(30))) * s * 0.7
			draw_colored_polygon(PackedVector2Array([
				tip2 + Vector2(s * 0.3, -s * 0.12),
				tip2 + Vector2(-s * 0.05, -s * 0.35),
				tip2 + Vector2(-s * 0.02, s * 0.15),
			]), color)
		"confirm":
			draw_polyline(PackedVector2Array([
				center + Vector2(-s * 0.65, 0),
				center + Vector2(-s * 0.15, s * 0.5),
				center + Vector2(s * 0.75, -s * 0.5),
			]), color, 3.4, true)
		"delete":
			draw_line(center + Vector2(-s * 0.55, -s * 0.55), center + Vector2(s * 0.55, s * 0.55), color, 3.0, true)
			draw_line(center + Vector2(s * 0.55, -s * 0.55), center + Vector2(-s * 0.55, s * 0.55), color, 3.0, true)
		"swap":
			draw_line(center + Vector2(-s * 0.75, -s * 0.35), center + Vector2(s * 0.65, -s * 0.35), color, 2.6, true)
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(s * 0.8, -s * 0.35),
				center + Vector2(s * 0.35, -s * 0.65),
				center + Vector2(s * 0.35, -s * 0.05),
			]), color)
			draw_line(center + Vector2(s * 0.75, s * 0.35), center + Vector2(-s * 0.65, s * 0.35), color, 2.6, true)
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(-s * 0.8, s * 0.35),
				center + Vector2(-s * 0.35, s * 0.05),
				center + Vector2(-s * 0.35, s * 0.65),
			]), color)
		"settings":
			draw_arc(center, s * 0.35, 0, TAU, 20, color, 2.0, true)
			for i in 6:
				var a := TAU * float(i) / 6.0
				var dir := Vector2(cos(a), sin(a))
				draw_line(center + dir * s * 0.45, center + dir * s * 0.75, color, 2.4, true)
		"menu":
			for i in 3:
				draw_line(center + Vector2(-s * 0.7, -s * 0.45 + i * s * 0.45), center + Vector2(s * 0.7, -s * 0.45 + i * s * 0.45), color, 2.6, true)
		"drop":
			draw_line(center + Vector2(0, -s * 0.7), center + Vector2(0, s * 0.6), color, 2.8, true)
			draw_colored_polygon(PackedVector2Array([
				center + Vector2(-s * 0.45, s * 0.15),
				center + Vector2(0, s * 0.75),
				center + Vector2(s * 0.45, s * 0.15),
			]), color)
		_:
			draw_circle(center, s * 0.4, Color(color.r, color.g, color.b, 0.6))
