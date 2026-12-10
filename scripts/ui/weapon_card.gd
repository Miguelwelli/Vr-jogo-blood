class_name WeaponCard
extends Control
## WeaponCard — the equipped weapon name, category and ammo readout.

var inventory: WeaponInventory
var holder: WeaponHolder


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _draw() -> void:
	var font := get_theme_default_font()
	if holder == null:
		return
	var data := holder.current
	if data == null:
		return
	var panel := Rect2(Vector2.ZERO, size)
	draw_rect(panel, Color(0.04, 0.07, 0.11, 0.52), true)
	draw_rect(panel, Color(0.35, 0.92, 1.0, 0.35), false, 1.2)
	draw_string(font, Vector2(12, 24), data.display_name, HORIZONTAL_ALIGNMENT_LEFT, size.x - 24, 18, Color(1, 1, 1, 0.95))
	draw_string(font, Vector2(12, 42), data.category, HORIZONTAL_ALIGNMENT_LEFT, size.x - 24, 12, Color(0.7, 0.85, 0.95, 0.85))
	var ammo_text := "%d" % holder.ammo_in_mag
	var reserve_text := "/ %d" % holder.reserve_ammo
	var ammo_color := Color(1.0, 0.9, 0.55) if holder.ammo_in_mag > 0 else Color(1.0, 0.4, 0.35)
	draw_string(font, Vector2(12, size.y - 12), ammo_text, HORIZONTAL_ALIGNMENT_LEFT, -1, 26, ammo_color)
	var w_ammo := font.get_string_size(ammo_text, HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x
	draw_string(font, Vector2(12 + w_ammo + 4, size.y - 14), reserve_text, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(1, 1, 1, 0.6))
	## Fire mode badge.
	var mode_label := "AUTO"
	match data.fire_mode:
		WeaponData.FireMode.SEMI:
			mode_label = "SEMI"
		WeaponData.FireMode.BURST:
			mode_label = "RAJADA"
		WeaponData.FireMode.PUMP:
			mode_label = "PUMP"
		WeaponData.FireMode.BEAM:
			mode_label = "BEAM"
	var mode_w := font.get_string_size(mode_label, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
	draw_string(font, Vector2(size.x - mode_w - 12, 24), mode_label, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(0.55, 0.95, 1.0, 0.9))
	if holder.is_reloading:
		var k := 1.0 - clampf(holder.reload_timer / maxf(data.reload_time, 0.01), 0.0, 1.0)
		draw_rect(Rect2(Vector2(10, size.y - 6), Vector2((size.x - 20) * k, 3)), Color(1.0, 0.82, 0.35, 0.9), true)
