class_name Hotbar
extends Control
## Hotbar — five weapon slots with tap-to-select, keybinds and ammo summary.

var inventory: WeaponInventory
var weapon_holder: WeaponHolder


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	focus_mode = Control.FOCUS_NONE


func bind(inv: WeaponInventory, holder: WeaponHolder) -> void:
	inventory = inv
	weapon_holder = holder


func _gui_input(event: InputEvent) -> void:
	var pos := Vector2.ZERO
	var pressed := false
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		pos = mb.position
		pressed = mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT
	elif event is InputEventScreenTouch:
		var t := event as InputEventScreenTouch
		pos = t.position
		pressed = t.pressed
	if not pressed:
		return
	if inventory == null:
		return
	var slot := _slot_at(pos)
	if slot >= 0:
		inventory.select_slot(slot)
		accept_event()


func _slot_at(pos: Vector2) -> int:
	if size.x <= 0.0:
		return -1
	var slot_w := size.x / 5.0
	var idx := int(pos.x / slot_w)
	if idx < 0 or idx > 4:
		return -1
	return idx


func redraw() -> void:
	queue_redraw()


func _draw() -> void:
	if inventory == null:
		return
	var slot_w := size.x / 5.0
	var h := size.y
	var font := get_theme_default_font()
	for i in 5:
		var rect := Rect2(Vector2(slot_w * i, 0), Vector2(slot_w - 4.0, h))
		var selected := i == inventory.selected_index
		var data := inventory.weapon_at(i)
		var base := Color(0.05, 0.08, 0.12, 0.62)
		if selected:
			base = Color(0.20, 0.26, 0.20, 0.78)
		draw_rect(rect, base, true)
		var border := Color(1, 1, 1, 0.22)
		if selected:
			border = Color(1.0, 0.78, 0.30, 0.95)
		draw_rect(rect, border, false, 2.0 if selected else 1.0)
		## Weapon silhouette preview, drawn procedurally.
		var icon_center := rect.position + Vector2(rect.size.x * 0.5, rect.size.y * 0.42)
		if data != null:
			_draw_gun_icon(icon_center, rect.size.y * 0.30, data.sprite_color, data.accent_color)
		else:
			draw_arc(icon_center, rect.size.y * 0.16, 0, TAU, 16, Color(1, 1, 1, 0.2), 1.5, true)
		## Slot number badge
		draw_circle(rect.position + Vector2(12, 12), 9.0, Color(0, 0, 0, 0.55))
		draw_string(font, rect.position + Vector2(6, 17), str(i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(1, 1, 1, 0.9))
		## Name + ammo
		if data != null:
			var label := data.short_name
			draw_string(font, rect.position + Vector2(6, h - 8), label, HORIZONTAL_ALIGNMENT_LEFT, rect.size.x - 10, 11, Color(1, 1, 1, 0.9))
			if selected and weapon_holder != null:
				var ammo := "%d/%d" % [weapon_holder.ammo_in_mag, weapon_holder.reserve_ammo]
				var w := font.get_string_size(ammo, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
				draw_string(font, rect.position + Vector2(rect.size.x - w - 6, h - 8), ammo, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(1.0, 0.85, 0.45, 0.95))


func _draw_gun_icon(center: Vector2, s: float, body: Color, accent: Color) -> void:
	var w := s * 2.0
	var h := s * 0.5
	var rect := Rect2(center - Vector2(w * 0.5, h * 0.5), Vector2(w, h))
	draw_rect(rect, body, true)
	draw_rect(Rect2(rect.position + Vector2(w * 0.72, h * 0.28), Vector2(w * 0.3, h * 0.28)), body.darkened(0.2), true)
	## magazine
	draw_rect(Rect2(rect.position + Vector2(w * 0.28, h * 0.9), Vector2(w * 0.16, h * 0.85)), body.darkened(0.35), true)
	## grip
	draw_rect(Rect2(rect.position + Vector2(w * 0.12, h * 0.9), Vector2(w * 0.14, h * 0.6)), body.darkened(0.25), true)
	## accent stripe
	draw_rect(Rect2(rect.position + Vector2(w * 0.4, h * 0.12), Vector2(w * 0.28, h * 0.18)), accent, true)
