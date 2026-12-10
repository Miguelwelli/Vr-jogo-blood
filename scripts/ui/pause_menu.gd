class_name PauseMenu
extends CanvasLayer
## PauseMenu — in-game pause + graphical/control settings.
##
## Kept minimal on purpose (sandbox first): resume, graphics preset (Baixa/Média/
## Alta), touch layout options (left-handed, joystick size, UI scale), camera
## sensitivity, invert Y, FPS counter and a restart-to-spawn button. Every control
## is functional.

signal resumed

var _panel: PanelContainer
var _main_box: VBoxContainer
var _settings_box: VBoxContainer
var _blur: ColorRect
var _opened := false


func _ready() -> void:
	layer = 40
	process_mode = Node.PROCESS_MODE_ALWAYS
	add_to_group("pause_menu")
	_build()
	visible = false


func _build() -> void:
	_blur = ColorRect.new()
	_blur.color = Color(0.02, 0.04, 0.07, 0.72)
	_blur.set_anchors_preset(Control.PRESET_FULL_RECT)
	_blur.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_blur)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	_panel = PanelContainer.new()
	_panel.custom_minimum_size = Vector2(420, 0)
	center.add_child(_panel)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 22)
	margin.add_theme_constant_override("margin_right", 22)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	_panel.add_child(margin)
	var root_box := VBoxContainer.new()
	root_box.add_theme_constant_override("separation", 10)
	margin.add_child(root_box)

	var title := Label.new()
	title.text = "AURORA ROYALE"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 26)
	title.add_theme_color_override("font_color", Color(1.0, 0.82, 0.38))
	root_box.add_child(title)
	var sub := Label.new()
	sub.text = "Sandbox de construção e combate"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 13)
	sub.add_theme_color_override("font_color", Color(0.75, 0.86, 0.95, 0.9))
	root_box.add_child(sub)
	root_box.add_child(HSeparator.new())

	_main_box = VBoxContainer.new()
	_main_box.add_theme_constant_override("separation", 8)
	root_box.add_child(_main_box)

	_add_button(_main_box, "Continuar", _on_resume)
	_add_button(_main_box, "Configurações", open_settings)
	_add_button(_main_box, "Qualidade gráfica: %s" % _quality_name(), _on_cycle_quality, "quality")
	_add_button(_main_box, "Voltar ao ponto inicial", _on_respawn)
	_add_button(_main_box, "Repor alvos de treino", _on_reset_targets)

	_settings_box = VBoxContainer.new()
	_settings_box.add_theme_constant_override("separation", 8)
	_settings_box.visible = false
	root_box.add_child(_settings_box)
	_build_settings(_settings_box)

	var hint := Label.new()
	hint.text = "Desktop: WASD + mouse · Gamepad: L2 mirar / R2 atirar / LB construir"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint.add_theme_font_size_override("font_size", 11)
	hint.add_theme_color_override("font_color", Color(0.7, 0.8, 0.9, 0.7))
	root_box.add_child(hint)


func _build_settings(box: VBoxContainer) -> void:
	var back := _add_button(box, "Voltar", _on_back_to_main)
	back.custom_minimum_size.y = 42

	_add_slider(box, "Sensibilidade (toque)", 0.2, 2.5, GameSettings.touch_sensitivity, _set_touch_sens)
	_add_slider(box, "Sensibilidade (mouse)", 0.2, 2.5, GameSettings.mouse_sensitivity, _set_mouse_sens)
	_add_slider(box, "Sensibilidade (gamepad)", 0.2, 2.5, GameSettings.gamepad_sensitivity, _set_pad_sens)
	_add_slider(box, "Distância da câmera", 2.5, 8.0, GameSettings.camera_distance, _set_camera_distance)
	_add_slider(box, "Área do joystick", 0.8, 1.4, GameSettings.joystick_size, _set_joystick_size)
	_add_slider(box, "Escala da interface", 0.8, 1.25, GameSettings.ui_scale, _set_ui_scale)
	_add_toggle(box, "Inverter eixo Y", GameSettings.invert_look_y, _set_invert_y)
	_add_toggle(box, "Layout para canhotos", GameSettings.left_handed, _set_left_handed)
	_add_toggle(box, "Contador de FPS", GameSettings.show_fps, _set_show_fps)
	_add_toggle(box, "Vibração", GameSettings.haptics_enabled, _set_haptics)
	_add_toggle(box, "Corrida automática", GameSettings.auto_sprint, _set_auto_sprint)


func _set_touch_sens(v: float) -> void:
	GameSettings.touch_sensitivity = v


func _set_mouse_sens(v: float) -> void:
	GameSettings.mouse_sensitivity = v


func _set_pad_sens(v: float) -> void:
	GameSettings.gamepad_sensitivity = v


func _set_camera_distance(v: float) -> void:
	GameSettings.camera_distance = v


func _set_joystick_size(v: float) -> void:
	GameSettings.joystick_size = v
	GameSettings.save()


func _set_ui_scale(v: float) -> void:
	GameSettings.ui_scale = v
	GameSettings.save()


func _set_invert_y(on: bool) -> void:
	GameSettings.invert_look_y = on
	GameSettings.save()


func _set_left_handed(on: bool) -> void:
	GameSettings.left_handed = on
	GameSettings.save()


func _set_show_fps(on: bool) -> void:
	GameSettings.show_fps = on
	GameSettings.save()


func _set_haptics(on: bool) -> void:
	GameSettings.haptics_enabled = on
	GameSettings.save()


func _set_auto_sprint(on: bool) -> void:
	GameSettings.auto_sprint = on
	GameSettings.save()


func _add_button(parent: Control, text: String, callback: Callable, tag: String = "") -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 46)
	b.add_theme_font_size_override("font_size", 16)
	b.pressed.connect(_on_button_pressed.bind(callback))
	if tag != "":
		b.set_meta("tag", tag)
	parent.add_child(b)
	return b


func _add_slider(parent: Control, label: String, min_v: float, max_v: float, value: float, on_change: Callable) -> void:
	var row := VBoxContainer.new()
	var l := Label.new()
	l.text = "%s: %.2f" % [label, value]
	l.add_theme_font_size_override("font_size", 13)
	row.add_child(l)
	var slider := HSlider.new()
	slider.min_value = min_v
	slider.max_value = max_v
	slider.step = 0.05
	slider.value = value
	slider.custom_minimum_size = Vector2(0, 26)
	slider.value_changed.connect(_on_slider_changed.bind(l, label, on_change))
	row.add_child(slider)
	parent.add_child(row)


func _add_toggle(parent: Control, label: String, value: bool, on_change: Callable) -> void:
	var check := CheckButton.new()
	check.text = label
	check.button_pressed = value
	check.add_theme_font_size_override("font_size", 14)
	check.toggled.connect(_on_toggle_changed.bind(on_change))
	parent.add_child(check)


func _on_button_pressed(callback: Callable) -> void:
	Sfx.play(&"ui_click", -8.0)
	callback.call()


func _on_slider_changed(value: float, label_node: Label, label: String, on_change: Callable) -> void:
	label_node.text = "%s: %.2f" % [label, value]
	on_change.call(value)


func _on_toggle_changed(on: bool, on_change: Callable) -> void:
	on_change.call(on)
	Sfx.play(&"ui_click", -14.0)


func _quality_name() -> String:
	return String(GameSettings.QUALITY_PROFILES[GameSettings.quality_preset]["name"])


func _on_cycle_quality() -> void:
	GameSettings.cycle_quality()
	for child in _main_box.get_children():
		var b := child as Button
		if b != null and b.has_meta("tag") and b.get_meta("tag") == "quality":
			b.text = "Qualidade gráfica: %s" % _quality_name()


func _on_resume() -> void:
	close()


func _on_back_to_main() -> void:
	_settings_box.visible = false
	_main_box.visible = true


func open_settings() -> void:
	open()
	_main_box.visible = false
	_settings_box.visible = true


func open() -> void:
	_opened = true
	visible = true
	get_tree().paused = true
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func close() -> void:
	_opened = false
	visible = false
	get_tree().paused = false
	if not InputBindings.using_touch() and not OS.has_feature("mobile"):
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	resumed.emit()


func _capture_mouse() -> void:
	if not OS.has_feature("mobile"):
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _on_respawn() -> void:
	close()
	var world := get_tree().get_first_node_in_group("game_world") as GameWorld
	if world != null and world.player != null:
		world.player.teleport(world.spawn_position + Vector3(0, 0.2, 0))
		MatchState.reset()


func _on_reset_targets() -> void:
	for node in get_tree().get_nodes_in_group("training_target"):
		var target := node as TrainingTarget
		if target != null:
			target.respawn()
	MatchState.targets_destroyed = 0


func _input(event: InputEvent) -> void:
	if event.is_action_pressed(&"pause"):
		if _opened:
			close()
		else:
			open()
		get_viewport().set_input_as_handled()


func is_open() -> bool:
	return _opened
