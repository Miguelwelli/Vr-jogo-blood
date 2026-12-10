class_name BuildPalette
extends Control
## BuildPalette — the construction palette shown while in build mode.
##
## Four structure buttons (wall/floor/ramp/roof) with live selection state, a
## rotate button, a confirm (place) button and a delete button. Big touch targets
## (>= 56 px), never overlapping the joystick or hotbar because the HUD lays it
## out above the hotbar.

signal type_requested(type: int)

var building: BuildingSystem
var valid_state := true
var _buttons: Dictionary = {}
var _rotate_button: TouchButton
var _confirm_button: TouchButton
var _delete_button: TouchButton
var _label: Label


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	clip_contents = false
	_label = Label.new()
	_label.text = "CONSTRUIR"
	_label.add_theme_font_size_override("font_size", 13)
	_label.add_theme_color_override("font_color", Color(1, 0.82, 0.35, 0.95))
	add_child(_label)
	for type in 4:
		var b := TouchButton.new()
		b.icon = ["wall", "floor", "ramp", "roof"][type]
		b.accent = StructureLibrary.color_for(type)
		b.round_button = false
		b.name = "Build_%d" % type
		add_child(b)
		var t := type
		b.pressed.connect(_on_type_pressed.bind(t))
		_buttons[type] = b
	_rotate_button = TouchButton.new()
	_rotate_button.icon = "rotate"
	_rotate_button.accent = Color(0.95, 0.85, 0.45)
	add_child(_rotate_button)
	_rotate_button.pressed.connect(_on_rotate)
	_confirm_button = TouchButton.new()
	_confirm_button.icon = "confirm"
	_confirm_button.accent = Color(0.45, 1.0, 0.65)
	add_child(_confirm_button)
	_confirm_button.pressed.connect(_on_confirm)
	_delete_button = TouchButton.new()
	_delete_button.icon = "delete"
	_delete_button.accent = Color(1.0, 0.45, 0.4)
	add_child(_delete_button)
	_delete_button.pressed.connect(_on_delete)
	if building == null:
		building = _find_building()
	update_selection()


func _find_building() -> BuildingSystem:
	var tree := get_tree()
	if tree == null:
		return null
	return tree.get_first_node_in_group("building_system") as BuildingSystem


func bind(b: BuildingSystem) -> void:
	building = b
	building.piece_selected.connect(func(_t: int) -> void: update_selection())
	building.rotation_changed.connect(func(_r: int) -> void: update_selection())
	building.ghost_validity.connect(set_valid)
	update_selection()


func update_selection() -> void:
	if building == null:
		return
	for type in _buttons.keys():
		var b: TouchButton = _buttons[type]
		b.dimmed = type != building.selected_type
		b.queue_redraw()
	if _label != null:
		_label.text = "CONSTRUIR · %s" % StructureLibrary.display_name(building.selected_type)


func set_valid(valid: bool) -> void:
	valid_state = valid
	if _confirm_button != null:
		_confirm_button.accent = Color(0.45, 1.0, 0.65) if valid else Color(1.0, 0.4, 0.35)
		_confirm_button.queue_redraw()


func _on_type_pressed(type: int) -> void:
	if building == null:
		return
	building.select_type(type)
	Sfx.play(&"ui_click", -12.0, 1.0)
	type_requested.emit(type)
	update_selection()


func _on_rotate() -> void:
	if building != null:
		building.rotate_build()


func _on_confirm() -> void:
	if building != null:
		building.request_place()


func _on_delete() -> void:
	if building != null:
		building.remove_aimed_structure()


func relayout(ui_scale: float) -> void:
	var btn := minf(size.y * 0.42, size.x / 7.4)
	var gap := 6.0 * ui_scale
	var y := size.y - btn
	var x := 0.0
	for type in 4:
		var b: TouchButton = _buttons[type]
		b.size = Vector2(btn, btn)
		b.position = Vector2(x, y)
		b.pivot_offset = b.size * 0.5
		x += btn + gap
	_rotate_button.size = Vector2(btn, btn)
	_rotate_button.position = Vector2(x, y)
	x += btn + gap
	_confirm_button.size = Vector2(btn * 1.15, btn)
	_confirm_button.position = Vector2(x, y)
	x += btn * 1.15 + gap
	_delete_button.size = Vector2(btn, btn)
	_delete_button.position = Vector2(x, y)
	_label.position = Vector2(2, size.y - btn - 20.0)
