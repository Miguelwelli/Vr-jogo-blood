class_name ObjectivePanel
extends Control
## ObjectivePanel — sandbox challenges (targets destroyed, structures built, storm phase).

var _pulse := 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	MatchState.target_destroyed.connect(_on_changed)
	MatchState.structure_built.connect(_on_changed)
	MatchState.storm_changed.connect(func(_i: bool, _p: int) -> void: _pulse = 1.0)


func _on_changed(_v: int) -> void:
	_pulse = 1.0
	queue_redraw()


func _process(delta: float) -> void:
	_pulse = maxf(0.0, _pulse - delta * 1.6)
	if _pulse > 0.0:
		queue_redraw()


func _draw() -> void:
	var font := get_theme_default_font()
	var panel := Rect2(Vector2.ZERO, size)
	draw_rect(panel, Color(0.04, 0.07, 0.11, 0.42), true)
	draw_rect(panel, Color(1, 0.82, 0.4, 0.35), false, 1.0)
	draw_string(font, Vector2(10, 18), "DESAFIOS", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(1.0, 0.84, 0.4, 0.95))
	var y := 38.0
	_line(font, Vector2(10, y), "Alvos eliminados", "%d / 10" % MatchState.targets_destroyed, MatchState.targets_destroyed >= 10)
	y += 20.0
	_line(font, Vector2(10, y), "Estruturas erguidas", "%d / 15" % MatchState.structures_built, MatchState.structures_built >= 15)
	y += 20.0
	_line(font, Vector2(10, y), "Fase da tempestade", "%d / 4" % MatchState.storm_phase, MatchState.storm_phase >= 4)
	if _pulse > 0.0:
		draw_rect(panel, Color(1, 1, 1, 0.10 * _pulse), true)


func _line(font: Font, pos: Vector2, label: String, value: String, done: bool) -> void:
	var color := Color(0.6, 1.0, 0.7) if done else Color(1, 1, 1, 0.82)
	if done:
		label = "✓ " + label
	draw_string(font, pos, label, HORIZONTAL_ALIGNMENT_LEFT, size.x - 80, 12, color)
	var w := font.get_string_size(value, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
	draw_string(font, Vector2(size.x - w - 10, pos.y), value, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, color)
