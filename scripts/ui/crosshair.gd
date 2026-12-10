class_name Crosshair
extends Control
## Crosshair — dynamic spread crosshair with hit markers and reload radial.

var center := Vector2(60, 60)
var _hit_timer := 0.0
var _hit_head := false
var _reload_total := 0.0
var _reload_left := 0.0
var _weapon: WeaponData


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func set_weapon(w: WeaponData) -> void:
	_weapon = w
	queue_redraw()


func show_hit(headshot: bool) -> void:
	_hit_timer = 0.22
	_hit_head = headshot
	queue_redraw()


func clear_hit() -> void:
	_hit_timer = 0.0
	queue_redraw()


func set_reload(duration: float) -> void:
	_reload_total = duration
	_reload_left = duration


func clear_reload() -> void:
	_reload_total = 0.0
	_reload_left = 0.0


func _process(delta: float) -> void:
	if _hit_timer > 0.0:
		_hit_timer = maxf(0.0, _hit_timer - delta)
	if _reload_total > 0.0:
		_reload_left = maxf(0.0, _reload_left - delta)


func _draw() -> void:
	var spread := 10.0
	var holder: WeaponHolder = null
	var node := get_parent()
	if node != null:
		holder = node.get("weapon_holder") as WeaponHolder
	if holder != null:
		var base := holder.current.spread_degrees if holder.current != null else 1.2
		spread = clampf(7.0 + base * 3.2 + holder.bloom * 4.0, 7.0, 34.0)
	var color := Color(1, 1, 1, 0.92)
	draw_line(center + Vector2(-spread - 8, 0), center + Vector2(-spread, 0), color, 2.0, true)
	draw_line(center + Vector2(spread, 0), center + Vector2(spread + 8, 0), color, 2.0, true)
	draw_line(center + Vector2(0, -spread - 8), center + Vector2(0, -spread), color, 2.0, true)
	draw_line(center + Vector2(0, spread), center + Vector2(0, spread + 8), color, 2.0, true)
	draw_circle(center, 1.8, Color(1, 1, 1, 0.95))
	## Hit marker
	if _hit_timer > 0.0:
		var mk := Color(1.0, 0.35, 0.3) if not _hit_head else Color(1.0, 0.85, 0.25)
		var len := 9.0 + (0.22 - _hit_timer) * 30.0
		for i in 4:
			var a := PI * 0.25 + PI * 0.5 * float(i)
			var dir := Vector2(cos(a), sin(a))
			draw_line(center + dir * spread * 0.7, center + dir * (spread * 0.7 + len), mk, 2.4, true)
	## Reload radial
	if _reload_total > 0.0:
		var k := 1.0 - (_reload_left / _reload_total)
		draw_arc(center, 22.0, -PI * 0.5, -PI * 0.5 + TAU * k, 32, Color(1.0, 0.82, 0.35, 0.95), 3.0, true)
		draw_arc(center, 26.0, 0, TAU, 32, Color(1, 1, 1, 0.12), 1.0, true)
