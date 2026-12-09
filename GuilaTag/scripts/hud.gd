extends CanvasLayer
class_name HUD
## In-game HUD + menu / match-end screens, all built in code.

signal play_pressed
signal restart_pressed

var _top_label: Label
var _center_label: Label
var _score_label: Label
var _timer_label: Label
var _lava_overlay: ColorRect
var _menu: CenterContainer
var _end_panel: CenterContainer
var _end_title: Label
var _end_sub: Label
var _center_tween: Tween = null


func _ready() -> void:
	layer = 2
	_build()


func _build() -> void:
	# Red tint overlay when the player is the lava monkey
	_lava_overlay = ColorRect.new()
	_lava_overlay.color = Color(1.0, 0.25, 0.05, 0.10)
	_lava_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_lava_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lava_overlay.visible = false
	add_child(_lava_overlay)

	# Top center status
	_top_label = _make_label(26, HORIZONTAL_ALIGNMENT_CENTER)
	_top_label.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_top_label.position = Vector2(-300, 12)
	_top_label.size = Vector2(600, 40)
	add_child(_top_label)

	# Center announcement
	_center_label = _make_label(52, HORIZONTAL_ALIGNMENT_CENTER)
	_center_label.set_anchors_preset(Control.PRESET_CENTER)
	_center_label.position = Vector2(-400, -130)
	_center_label.size = Vector2(800, 80)
	_center_label.pivot_offset = Vector2(400, 40)
	_center_label.modulate = Color(1, 1, 1, 0)
	add_child(_center_label)

	# Scoreboard (top-left)
	_score_label = _make_label(20, HORIZONTAL_ALIGNMENT_LEFT)
	_score_label.set_anchors_preset(Control.PRESET_TOP_LEFT)
	_score_label.position = Vector2(16, 12)
	_score_label.size = Vector2(320, 320)
	add_child(_score_label)

	# Timer (top-right)
	_timer_label = _make_label(26, HORIZONTAL_ALIGNMENT_RIGHT)
	_timer_label.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_timer_label.position = Vector2(-216, 12)
	_timer_label.size = Vector2(200, 40)
	add_child(_timer_label)

	_build_menu()
	_build_end()


func _make_label(font_size: int, align: HorizontalAlignment) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", font_size)
	l.horizontal_alignment = align
	l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.6))
	l.add_theme_constant_override("shadow_offset_x", 2)
	l.add_theme_constant_override("shadow_offset_y", 2)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


func _make_panel() -> PanelContainer:
	var panel := PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.08, 0.08, 0.12, 0.9)
	style.corner_radius_top_left = 24
	style.corner_radius_top_right = 24
	style.corner_radius_bottom_left = 24
	style.corner_radius_bottom_right = 24
	style.content_margin_left = 40.0
	style.content_margin_right = 40.0
	style.content_margin_top = 30.0
	style.content_margin_bottom = 30.0
	panel.add_theme_stylebox_override("panel", style)
	return panel


func _build_menu() -> void:
	_menu = CenterContainer.new()
	_menu.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_menu)

	var panel := _make_panel()
	_menu.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 14)
	panel.add_child(vbox)

	var title := _make_label(64, HORIZONTAL_ALIGNMENT_CENTER)
	title.text = "GUILA TAG"
	title.add_theme_color_override("font_color", Color(1.0, 0.55, 0.15))
	vbox.add_child(title)

	var sub := _make_label(22, HORIZONTAL_ALIGNMENT_CENTER)
	sub.text = "O pega-pega dos gorilas — agora no celular!"
	vbox.add_child(sub)

	var help := _make_label(19, HORIZONTAL_ALIGNMENT_CENTER)
	help.text = "• Joystick virtual (esquerda): empurre o chão para se mover\n• Arraste a tela (direita): olhar ao redor\n• Botão PULAR: pular e escalar paredes\n• Um gorila é o LAVA MONKEY (laranja): se ele encostar, você vira lava!\n• Sobreviva até o fim para vencer a round. Primeiro a 3 rounds vence!"
	vbox.add_child(help)

	var btn := Button.new()
	btn.name = "PlayButton"
	btn.text = "JOGAR"
	btn.add_theme_font_size_override("font_size", 32)
	btn.custom_minimum_size = Vector2(260, 64)
	btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	btn.pressed.connect(func() -> void: play_pressed.emit())
	vbox.add_child(btn)

	var footer := _make_label(15, HORIZONTAL_ALIGNMENT_CENTER)
	footer.text = "v1.0.2 • Feito com Godot 4 • Inspirado em Gorilla Tag"
	footer.add_theme_color_override("font_color", Color(0.7, 0.7, 0.75))
	vbox.add_child(footer)


func _build_end() -> void:
	_end_panel = CenterContainer.new()
	_end_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	_end_panel.visible = false
	add_child(_end_panel)

	var panel := _make_panel()
	_end_panel.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 14)
	panel.add_child(vbox)

	_end_title = _make_label(52, HORIZONTAL_ALIGNMENT_CENTER)
	vbox.add_child(_end_title)

	_end_sub = _make_label(22, HORIZONTAL_ALIGNMENT_CENTER)
	vbox.add_child(_end_sub)

	var btn := Button.new()
	btn.name = "RestartButton"
	btn.text = "JOGAR NOVAMENTE"
	btn.add_theme_font_size_override("font_size", 28)
	btn.custom_minimum_size = Vector2(320, 60)
	btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	btn.pressed.connect(func() -> void: restart_pressed.emit())
	vbox.add_child(btn)


func show_menu() -> void:
	_menu.visible = true
	_end_panel.visible = false
	_top_label.visible = false
	_score_label.visible = false
	_timer_label.visible = false


func hide_menu() -> void:
	_menu.visible = false
	_top_label.visible = true
	_score_label.visible = true
	_timer_label.visible = true


func show_match_end(title: String, sub: String) -> void:
	_end_title.text = title
	_end_sub.text = sub
	_end_panel.visible = true


func hide_match_end() -> void:
	_end_panel.visible = false


func set_status(infected: int, survivors: int) -> void:
	_top_label.text = "INFECTADOS: %d    SOBREVIVENTES: %d" % [infected, survivors]


func set_timer(t: float) -> void:
	var s := int(ceil(t))
	_timer_label.text = "%d:%02d" % [s / 60, s % 60]


func set_scores(lines: PackedStringArray) -> void:
	_score_label.text = "\n".join(lines)


func set_player_lava(active: bool) -> void:
	_lava_overlay.visible = active


func announce(text: String, color: Color = Color.WHITE) -> void:
	_center_label.text = text
	_center_label.add_theme_color_override("font_color", color)
	if _center_tween != null:
		_center_tween.kill()
	_center_label.modulate = Color(1, 1, 1, 1)
	_center_label.scale = Vector2(1.25, 1.25)
	_center_tween = create_tween()
	_center_tween.tween_property(_center_label, "scale", Vector2.ONE, 0.25)
	_center_tween.tween_interval(1.6)
	_center_tween.tween_property(_center_label, "modulate:a", 0.0, 0.6)
