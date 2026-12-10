class_name VitalsDisplay
extends Control
## VitalsDisplay — health, shield and storm indicator (top-left).

var storm_inside := false
var _flash := 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	MatchState.health_changed.connect(_on_damaged)
	MatchState.shield_changed.connect(_on_damaged)


func _on_damaged(_c: float, _m: float) -> void:
	_flash = 1.0
	queue_redraw()


func _process(delta: float) -> void:
	if _flash > 0.0:
		_flash = maxf(0.0, _flash - delta * 2.5)
		queue_redraw()
	if storm_inside:
		queue_redraw()


func _draw() -> void:
	var font := get_theme_default_font()
	var w := size.x
	var bar_h := 16.0
	var health_ratio := clampf(MatchState.health / MatchState.MAX_HEALTH, 0.0, 1.0)
	var shield_ratio := clampf(MatchState.shield / MatchState.MAX_SHIELD, 0.0, 1.0)
	## Shield bar
	var shield_rect := Rect2(Vector2(34, 8), Vector2(w - 34, bar_h))
	draw_rect(shield_rect, Color(0.03, 0.06, 0.10, 0.62), true)
	draw_rect(Rect2(shield_rect.position, Vector2(shield_rect.size.x * shield_ratio, bar_h)), Color(0.30, 0.72, 1.0, 0.95), true)
	draw_rect(shield_rect, Color(1, 1, 1, 0.22), false, 1.0)
	draw_circle(Vector2(16, 8 + bar_h * 0.5), 13.0, Color(0.03, 0.06, 0.10, 0.75))
	draw_arc(Vector2(16, 8 + bar_h * 0.5), 13.0, 0, TAU, 24, Color(0.35, 0.75, 1.0, 0.9), 2.0, true)
	draw_string(font, Vector2(10, 8 + bar_h * 0.5 + 4), "S", HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(0.6, 0.85, 1.0))
	## Health bar
	var health_rect := Rect2(Vector2(34, 8 + bar_h + 6), Vector2(w - 34, bar_h + 6))
	draw_rect(health_rect, Color(0.03, 0.06, 0.10, 0.62), true)
	var health_color := Color(0.45, 0.92, 0.55)
	if health_ratio < 0.3:
		health_color = Color(1.0, 0.35, 0.3)
	elif health_ratio < 0.6:
		health_color = Color(1.0, 0.78, 0.3)
	if _flash > 0.0:
		health_color = health_color.lerp(Color.WHITE, _flash * 0.35)
	draw_rect(Rect2(health_rect.position, Vector2(health_rect.size.x * health_ratio, health_rect.size.y)), health_color, true)
	draw_rect(health_rect, Color(1, 1, 1, 0.22), false, 1.0)
	draw_circle(Vector2(16, 8 + bar_h * 1.5 + 12), 13.0, Color(0.03, 0.06, 0.10, 0.75))
	draw_arc(Vector2(16, 8 + bar_h * 1.5 + 12), 13.0, 0, TAU, 24, Color(0.5, 1.0, 0.6, 0.9), 2.0, true)
	draw_string(font, Vector2(10, 8 + bar_h * 1.5 + 16), "+", HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(0.6, 1.0, 0.7))
	draw_string(font, Vector2(w - 66, 8 + bar_h * 1.5 + 16), "%d" % int(MatchState.health), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(1, 1, 1, 0.85))
	## Storm warning
	if storm_inside:
		var pulse := 0.6 + sin(Time.get_ticks_msec() * 0.006) * 0.4
		draw_string(font, Vector2(34, size.y - 2), "NA TEMPESTADE!", HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color(0.85, 0.5, 1.0, pulse))
