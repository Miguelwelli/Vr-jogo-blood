class_name GameHUD
extends CanvasLayer
## GameHUD — the battle-royale style HUD + touch controls layer.
##
## Layout is built in code so it can scale to any aspect ratio and be re-laid out
## when the player toggles left-handed mode or UI scale in the settings. Layers:
##   * Vitals (top-left): health/shield bars + storm state
##   * Compass (top-centre) + match counters
##   * Crosshair with dynamic bloom + hit markers
##   * Weapon card (bottom-right above hotbar) with ammo
##   * Hotbar (bottom-centre): 5 slots
##   * Build palette (bottom-left when building): 4 types + rotate + confirm
##   * Action buttons (right): jump, crouch, sprint, fire, aim, reload, swap, build
##   * Joystick (left) + camera drag area (right half)
##   * Notifications, FPS, pause/settings buttons

signal pause_requested
signal settings_requested
signal hud_ready

const SAFE_MARGIN := 16.0

var player: PlayerController
var camera_rig: ThirdPersonCamera
var weapon_holder: WeaponHolder
var inventory: WeaponInventory
var building: BuildingSystem

var joystick: VirtualJoystick
var look_area: TouchLookArea
var build_palette: BuildPalette
var hotbar: Hotbar
var action_buttons: Dictionary = {}
var build_buttons: Dictionary = {}

var _root: Control
var _vitals: VitalsDisplay
var _crosshair: Crosshair
var _weapon_card_display: WeaponCard
var _toast: Label
var _toast_timer := 0.0
var _fps_label: Label
var _compass: CompassBar
var _objective: ObjectivePanel
var _pause_button: TouchButton
var _settings_button: TouchButton
var _hit_marker_timer := 0.0
var _build_group: Control
var _banner: Label
var _banner_timer := 0.0
var _left_handed := false
var _ui_scale := 1.0
var _mobile_layout := true
var crouch_toggle := false
var _joystick_was_active := false


func _ready() -> void:
	layer = 10
	process_mode = Node.PROCESS_MODE_ALWAYS
	_root = Control.new()
	_root.name = "HUDRoot"
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	_mobile_layout = InputBindings.using_touch() or DisplayServer.is_touchscreen_available() or OS.has_feature("mobile")
	_build_base()
	_build_joystick()
	_build_look_area()
	_build_action_buttons()
	_build_build_palette()
	_build_hotbar()
	_build_vitals()
	_build_weapon_card()
	_build_compass()
	_build_objective()
	_build_overlays()
	_connect_signals()
	_relayout()
	get_viewport().size_changed.connect(_relayout)
	InputBindings.input_mode_changed.connect(_on_input_mode_changed)
	GameSettings.settings_changed.connect(_relayout)
	_on_input_mode_changed(InputBindings.current_mode)
	_toast = Label.new()
	_toast.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	_toast.position = Vector2(0, 92)
	_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast.add_theme_color_override("font_color", Color(1, 1, 1, 0.95))
	_toast.add_theme_font_size_override("font_size", 18)
	_root.add_child(_toast)
	_toast.modulate.a = 0.0
	hud_ready.emit()


# ------------------------------------------------------------------ builders
func _build_base() -> void:
	pass


func _build_joystick() -> void:
	joystick = VirtualJoystick.new()
	joystick.name = "Joystick"
	_root.add_child(joystick)


func _build_look_area() -> void:
	look_area = TouchLookArea.new()
	look_area.name = "LookArea"
	look_area.mouse_filter = Control.MOUSE_FILTER_PASS
	_root.add_child(look_area)
	look_area.look_delta.connect(_on_look_delta)


func _add_action_button(key: String, icon: String, label: String, accent: Color, hold: bool = false) -> TouchButton:
	var b := TouchButton.new()
	b.name = "Btn_" + key
	b.icon = icon
	b.label = label
	b.accent = accent
	b.hold_enabled = hold
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.add_child(b)
	action_buttons[key] = b
	return b


func _build_action_buttons() -> void:
	_add_action_button("fire", "fire", "", Color(1.0, 0.42, 0.3), true)
	_add_action_button("aim", "aim", "", Color(0.45, 0.85, 1.0), true)
	_add_action_button("reload", "reload", "", Color(0.95, 0.85, 0.4))
	_add_action_button("swap", "swap", "", Color(0.7, 0.7, 0.78))
	_add_action_button("jump", "jump", "", Color(0.55, 1.0, 0.65))
	_add_action_button("crouch", "crouch", "", Color(0.7, 0.75, 0.85))
	_add_action_button("sprint", "sprint", "", Color(1.0, 0.78, 0.35), true)
	_add_action_button("build", "build", "", Color(0.4, 0.92, 1.0))
	## The fire button is analogue-capable: hold to keep firing, and the touch
	## value is clamped by spread/recoil logic in the weapon holder.
	_pause_button = TouchButton.new()
	_pause_button.name = "Btn_pause"
	_pause_button.icon = "menu"
	_pause_button.accent = Color(0.9, 0.92, 0.96)
	_root.add_child(_pause_button)
	_settings_button = TouchButton.new()
	_settings_button.name = "Btn_settings"
	_settings_button.icon = "settings"
	_settings_button.accent = Color(0.9, 0.92, 0.96)
	_root.add_child(_settings_button)

	var fire: TouchButton = action_buttons["fire"]
	fire.pressed.connect(_on_fire_pressed)
	fire.released.connect(_on_fire_released)
	var aim: TouchButton = action_buttons["aim"]
	aim.pressed.connect(_on_aim_pressed)
	aim.released.connect(_on_aim_released)
	var sprint: TouchButton = action_buttons["sprint"]
	sprint.pressed.connect(_on_sprint_pressed)
	sprint.released.connect(_on_sprint_released)
	action_buttons["reload"].pressed.connect(_on_reload_pressed)
	action_buttons["swap"].pressed.connect(_on_swap_pressed)
	action_buttons["jump"].pressed.connect(_on_jump_pressed)
	action_buttons["crouch"].pressed.connect(_on_crouch_pressed)
	action_buttons["build"].pressed.connect(_on_build_pressed)
	_pause_button.pressed.connect(_on_pause_pressed)
	_settings_button.pressed.connect(_on_settings_pressed)


func _on_fire_pressed() -> void:
	InputBindings.touch_trigger[&"fire"] = 1.0
	Haptics.vibrate(14, 0.3)


func _on_fire_released() -> void:
	InputBindings.touch_trigger[&"fire"] = 0.0


func _on_aim_pressed() -> void:
	InputBindings.touch_trigger[&"aim"] = 1.0


func _on_aim_released() -> void:
	InputBindings.touch_trigger[&"aim"] = 0.0


func _on_sprint_pressed() -> void:
	InputBindings.touch_trigger[&"sprint"] = 1.0


func _on_sprint_released() -> void:
	InputBindings.touch_trigger[&"sprint"] = 0.0


func _on_reload_pressed() -> void:
	if weapon_holder != null:
		weapon_holder.try_reload()


func _on_swap_pressed() -> void:
	if inventory != null:
		inventory.next_slot()


func _on_jump_pressed() -> void:
	InputBindings.push_touch_action(&"jump")


func _on_crouch_pressed() -> void:
	crouch_toggle = not crouch_toggle


func _on_build_pressed() -> void:
	if building != null:
		building.toggle_build_mode()


func _on_pause_pressed() -> void:
	pause_requested.emit()


func _on_settings_pressed() -> void:
	settings_requested.emit()


func _build_build_palette() -> void:
	build_palette = BuildPalette.new()
	build_palette.name = "BuildPalette"
	_root.add_child(build_palette)
	build_palette.visible = false


func _build_hotbar() -> void:
	hotbar = Hotbar.new()
	hotbar.name = "Hotbar"
	_root.add_child(hotbar)


func _build_vitals() -> void:
	_vitals = VitalsDisplay.new()
	_vitals.name = "Vitals"
	_root.add_child(_vitals)


func _build_weapon_card() -> void:
	_weapon_card_display = WeaponCard.new()
	_weapon_card_display.name = "WeaponCard"
	_root.add_child(_weapon_card_display)


func _build_compass() -> void:
	_compass = CompassBar.new()
	_compass.name = "Compass"
	_root.add_child(_compass)


func _build_objective() -> void:
	_objective = ObjectivePanel.new()
	_objective.name = "Objective"
	_root.add_child(_objective)
	_crosshair = Crosshair.new()
	_crosshair.name = "Crosshair"
	_root.add_child(_crosshair)


func _build_overlays() -> void:
	_fps_label = Label.new()
	_fps_label.name = "FPS"
	_fps_label.add_theme_font_size_override("font_size", 13)
	_fps_label.add_theme_color_override("font_color", Color(1, 1, 1, 0.65))
	_fps_label.visible = GameSettings.show_fps
	_root.add_child(_fps_label)
	PerformanceMonitor.fps_updated.connect(func(fps: float) -> void:
		_fps_label.text = "%d FPS" % int(fps)
	)


func _connect_signals() -> void:
	MatchState.health_changed.connect(func(_c: float, _m: float) -> void: _vitals.queue_redraw())
	MatchState.shield_changed.connect(func(_c: float, _m: float) -> void: _vitals.queue_redraw())
	if weapon_holder != null:
		weapon_holder.ammo_changed.connect(_on_ammo_changed)
		weapon_holder.weapon_equipped.connect(_on_weapon_equipped)
		weapon_holder.hit_confirmed.connect(_on_hit_confirmed)
		weapon_holder.reload_started.connect(_on_reload_started)
		weapon_holder.reload_finished.connect(_on_reload_finished)
		weapon_holder.dry_fire.connect(_on_dry_fire)
	if inventory != null:
		inventory.slot_selected.connect(_on_slot_selected)
		inventory.slots_changed.connect(_on_slots_changed)
	if building != null:
		building.build_mode_changed.connect(_on_build_mode_changed)
		building.piece_selected.connect(_on_piece_selected)
		building.rotation_changed.connect(_on_piece_selected)
		building.ghost_validity.connect(_on_ghost_validity)
		building.placement_denied.connect(_on_placement_denied)
		building.structure_placed.connect(_on_structure_placed)
	if player != null:
		player.jumped.connect(_on_player_jumped)


func _on_ammo_changed(_ammo: int, _reserve: int) -> void:
	_weapon_card_display.queue_redraw()
	hotbar.queue_redraw()


func _on_weapon_equipped(data: WeaponData) -> void:
	_weapon_card_display.queue_redraw()
	_crosshair.set_weapon(data)


func _on_hit_confirmed(headshot: bool) -> void:
	_hit_marker_timer = 0.22
	_crosshair.show_hit(headshot)


func _on_reload_started(duration: float) -> void:
	_crosshair.set_reload(duration)


func _on_reload_finished() -> void:
	_crosshair.clear_reload()


func _on_dry_fire() -> void:
	_toast_message("Carregador vazio - recarregando")


func _on_slot_selected(_index: int) -> void:
	hotbar.redraw()
	_weapon_card_display.queue_redraw()
	_crosshair.set_weapon(inventory.current_weapon())


func _on_slots_changed() -> void:
	hotbar.redraw()
	hotbar.queue_redraw()


func _on_piece_selected(_value: int) -> void:
	build_palette.update_selection()


func _on_ghost_validity(valid: bool) -> void:
	build_palette.set_valid(valid)


func _on_placement_denied(reason: String) -> void:
	_toast_message(reason)


func _on_structure_placed(_s: BuiltStructure) -> void:
	hotbar.queue_redraw()


func _on_player_jumped() -> void:
	var btn: TouchButton = action_buttons["jump"]
	btn._pulse = 1.0


func _get_swap_button() -> TouchButton:
	return action_buttons["swap"]


func _on_look_delta(delta_px: Vector2) -> void:
	if camera_rig != null:
		camera_rig.add_look_delta(delta_px)


func _on_build_mode_changed(active: bool) -> void:
	build_palette.visible = active
	_action_button_visibility()
	_crosshair.visible = not active
	build_palette.update_selection()
	if action_buttons.has("fire"):
		action_buttons["fire"].set_dimmed(active)


func _on_input_mode_changed(_mode: int) -> void:
	_relayout()


# ------------------------------------------------------------------ layout
## UI design-space size. Under "canvas_items + expand" the canvas transform keeps
## a fixed 720 px short side, so the UI space is derived from the window aspect
## rather than from the (already scaled) visible rect.
func _layout_size() -> Vector2:
	var base := Vector2(ProjectSettings.get_setting("display/window/size/viewport_width", 1280),
		ProjectSettings.get_setting("display/window/size/viewport_height", 720))
	var win := Vector2(get_window().size)
	if win.x <= 1.0 or win.y <= 1.0:
		return base
	var aspect := win.x / win.y
	var short_side := minf(base.x, base.y)
	if aspect >= 1.0:
		return Vector2(maxf(base.x, short_side * aspect), short_side)
	return Vector2(short_side, short_side / aspect)


func _relayout() -> void:
	if _root == null:
		return
	## `_root` is a Control anchored to the CanvasLayer's layout rect; using its
	## size keeps the HUD correct under the "canvas_items + expand" stretch mode
	## where the visible rect and the UI space differ on wide screens.
	var viewport := _layout_size()
	var short_side := minf(viewport.x, viewport.y)
	_ui_scale = clampf(short_side / 720.0, 0.62, 1.45) * GameSettings.ui_scale
	var button_size := clampf(short_side * 0.105, 52.0, 96.0) * GameSettings.button_scale
	var margin := SAFE_MARGIN * _ui_scale
	var pad := 8.0 * _ui_scale
	var safe_right := viewport.x - margin
	var safe_bottom := viewport.y - margin
	var safe_top := margin
	var left_handed := GameSettings.left_handed

	## Look area covers the right half (or left when left-handed), under buttons.
	var half := viewport.x * 0.5
	look_area.position = Vector2(half if not left_handed else 0, 0)
	look_area.size = Vector2(half, viewport.y)

	## Joystick bottom-left.
	var js := clampf(short_side * 0.32, 150.0, 300.0) * GameSettings.joystick_size
	joystick.size = Vector2(js, js)
	joystick.position = Vector2(margin + 10.0, safe_bottom - js - 10.0) if not left_handed else Vector2(safe_right - js, safe_bottom - js)

	## Build palette lives above the joystick / bottom-left, hotbar bottom-center.
	var hb_height := 64.0 * _ui_scale
	hotbar.size = Vector2(minf(viewport.x * 0.62, 470.0 * _ui_scale), hb_height)
	hotbar.position = Vector2((viewport.x - hotbar.size.x) * 0.5, safe_bottom - hb_height)

	## Build palette above hotbar on the left.
	var bp_size := Vector2(minf(viewport.x * 0.46, 360.0 * _ui_scale), 122.0 * _ui_scale)
	build_palette.size = bp_size
	build_palette.position = Vector2(margin, safe_bottom - hb_height - bp_size.y - 12.0 * _ui_scale)
	if left_handed:
		build_palette.position.x = safe_right - bp_size.x

	## Action buttons cluster: an explicit grid in button-size units, anchored in
	## the bottom corner (u = distance along the bottom edge, v = height above it).
	## The spacing was chosen so the closest centres are > 1.2 diameters apart, so
	## buttons can never overlap at any scale. (diameter, u, v).
	var cluster_origin := Vector2(safe_right, safe_bottom) if not left_handed else Vector2(margin, safe_bottom)
	var dir := -1.0 if not left_handed else 1.0
	var grid := {
		"fire": Vector3(0.72, 0.72, 1.42),
		"jump": Vector3(2.30, 1.15, 1.12),
		"aim": Vector3(0.75, 2.55, 1.02),
		"reload": Vector3(2.55, 2.35, 0.90),
		"swap": Vector3(4.05, 1.60, 0.90),
		"crouch": Vector3(4.30, 3.25, 0.88),
		"build": Vector3(1.55, 3.95, 0.98),
		"sprint": Vector3(3.15, 4.45, 0.88),
	}
	## Fit: every offset is in `button_size` units, so the largest size that still
	## fits the safe rect is a plain ratio (clamped to a thumb-sized minimum).
	var max_u := 0.0
	var max_v := 0.0
	for key in grid.keys():
		var v: Vector3 = grid[key]
		max_u = maxf(max_u, v.x * button_size + v.z * button_size * 0.5)
		max_v = maxf(max_v, v.y * button_size + v.z * button_size * 0.5)
	var fit_factor := minf((viewport.x - margin * 2.0) / maxf(max_u, 1.0), (viewport.y - margin * 2.0) / maxf(max_v, 1.0))
	button_size *= clampf(fit_factor, 0.72, 1.0)
	for key in grid.keys():
		var v: Vector3 = grid[key]
		var center := cluster_origin + Vector2(dir * v.x * button_size, -v.y * button_size)
		_layout_button(action_buttons[key], center, button_size * v.z)

	var system_btn := maxf(button_size * 0.72, 46.0)
	_layout_button(_pause_button, Vector2(margin + system_btn * 0.62, safe_top + system_btn * 0.62), system_btn)
	_layout_button(_settings_button, Vector2(margin + system_btn * 0.62, safe_top + system_btn * 1.75), system_btn)

	_vitals.size = Vector2(250.0 * _ui_scale, 86.0 * _ui_scale)
	_vitals.position = Vector2(margin + button_size * 1.25, safe_top + 6.0 * _ui_scale)

	_weapon_card_display.size = Vector2(250.0 * _ui_scale, 84.0 * _ui_scale)
	_weapon_card_display.position = Vector2(safe_right - _weapon_card_display.size.x, hotbar.position.y - _weapon_card_display.size.y - 10.0 * _ui_scale)

	_compass.size = Vector2(minf(viewport.x * 0.5, 520.0 * _ui_scale), 36.0 * _ui_scale)
	_compass.position = Vector2((viewport.x - _compass.size.x) * 0.5, safe_top)

	_objective.size = Vector2(230.0 * _ui_scale, 92.0 * _ui_scale)
	_objective.position = Vector2(safe_right - _objective.size.x, safe_top + 4.0 * _ui_scale)

	_fps_label.position = Vector2(viewport.x * 0.5 + _compass.size.x * 0.5 + 12.0, safe_top + 6.0)
	_crosshair.size = Vector2(120, 120)
	_crosshair.position = (viewport - _crosshair.size) * 0.5
	_crosshair.center = _crosshair.size * 0.5
	if _toast != null:
		_toast.position.y = safe_top + 56.0 * _ui_scale

	build_palette.relayout(_ui_scale)
	_action_button_visibility()
	joystick.outer_radius = js * 0.34
	joystick.knob_radius = js * 0.15
	joystick.queue_redraw()


func _layout_button(btn: TouchButton, center: Vector2, size_px: float) -> void:
	btn.size = Vector2(size_px, size_px)
	btn.position = center - btn.size * 0.5
	btn.pivot_offset = btn.size * 0.5


func _action_button_visibility() -> void:
	for key in action_buttons.keys():
		var btn: TouchButton = action_buttons[key]
		btn.visible = true
		if building != null and building.active:
			btn.visible = key in ["jump", "build", "crouch", "sprint"]
	joystick.visible = true
	look_area.visible = true


# ------------------------------------------------------------------ runtime
func _process(delta: float) -> void:
	## Feed the movement axis from the joystick. Values are only pushed while the
	## stick is held (and cleared exactly once on release) so external drivers -
	## a second touch layer or the automated tests - can feed the axis too.
	if joystick != null:
		if joystick.is_active():
			_joystick_was_active = true
			InputBindings.set_touch_axis(joystick.current_value(), Vector2.ZERO)
		elif _joystick_was_active:
			_joystick_was_active = false
			InputBindings.set_touch_axis(Vector2.ZERO, Vector2.ZERO)
	## Touch crouch is a toggle: feed it into the shared sprint/crouch state.
	if crouch_toggle:
		InputBindings.touch_trigger[&"crouch"] = 1.0
	else:
		InputBindings.touch_trigger[&"crouch"] = 0.0
	## Sprint button visual state.
	if action_buttons.has("sprint") and player != null:
		action_buttons["sprint"].set_dimmed(not player.sprinting)
	if action_buttons.has("crouch"):
		action_buttons["crouch"].set_dimmed(not crouch_toggle)
	## Hit marker fade.
	if _hit_marker_timer > 0.0:
		_hit_marker_timer -= delta
		if _hit_marker_timer <= 0.0:
			_crosshair.clear_hit()
	_crosshair.queue_redraw()
	if _compass != null and camera_rig != null:
		_compass.heading = camera_rig.yaw
		_compass.queue_redraw()
	if _toast_timer > 0.0:
		_toast_timer -= delta
		_toast.modulate.a = clampf(_toast_timer * 2.0, 0.0, 1.0)
	if _banner_timer > 0.0 and _banner != null:
		_banner_timer -= delta
		_banner.modulate.a = clampf(_banner_timer, 0.0, 1.0)
	if _weapon_card_display != null:
		_weapon_card_display.queue_redraw()
	if _vitals != null:
		_vitals.queue_redraw()
		if player != null:
			_vitals.storm_inside = MatchState.inside_storm


func _toast_message(text: String) -> void:
	if _toast == null:
		return
	_toast.text = text
	_toast_timer = 1.6
	_toast.modulate.a = 1.0


func show_banner(text: String, duration: float = 2.5) -> void:
	if _banner == null:
		_banner = Label.new()
		_banner.name = "Banner"
		_banner.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
		_banner.position = Vector2(0, get_viewport().get_visible_rect().size.y * 0.22)
		_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_banner.add_theme_font_size_override("font_size", 28)
		_banner.add_theme_color_override("font_color", Color(1.0, 0.85, 0.4))
		_root.add_child(_banner)
	_banner.text = text
	_banner_timer = duration


func set_controls_visible(visible_now: bool) -> void:
	for key in action_buttons.keys():
		(action_buttons[key] as TouchButton).visible = visible_now
	_pause_button.visible = visible_now
	_settings_button.visible = visible_now
	joystick.visible = visible_now
	look_area.visible = visible_now
	hotbar.visible = visible_now
	_weapon_card_display.visible = visible_now
	build_palette.visible = visible_now and building != null and building.active
