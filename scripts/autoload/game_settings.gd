extends Node
## GameSettings — persistence + quality presets + sensitivity + control options.
##
## Everything readable by gameplay lives here as a property and is persisted to
## `user://settings.cfg`. The Graphics section applies live changes to the
## PerformanceMonitor / WorldEnvironment without requiring a restart.

signal settings_changed
signal quality_changed(preset: int)

enum Quality { LOW, MEDIUM, HIGH }

const CONFIG_PATH := "user://settings.cfg"

const QUALITY_PROFILES: Array[Dictionary] = [
	{
		"name": "Baixa",
		"shadow": false,
		"shadow_distance": 24.0,
		"render_distance": 110.0,
		"fps": 30,
		"msaa": Viewport.MSAA_DISABLED,
		"fog": true,
		"grass": false,
		"props": 0.55,
		"particles": 0.6,
	},
	{
		"name": "Média",
		"shadow": true,
		"shadow_distance": 40.0,
		"render_distance": 170.0,
		"fps": 45,
		"msaa": Viewport.MSAA_DISABLED,
		"fog": true,
		"grass": true,
		"props": 0.8,
		"particles": 0.8,
	},
	{
		"name": "Alta",
		"shadow": true,
		"shadow_distance": 70.0,
		"render_distance": 240.0,
		"fps": 60,
		"msaa": Viewport.MSAA_2X,
		"fog": true,
		"grass": true,
		"props": 1.0,
		"particles": 1.0,
	},
]

# --- Gameplay ---------------------------------------------------------------
var mouse_sensitivity := 1.0
var touch_sensitivity := 1.0
var gamepad_sensitivity := 1.0
var invert_look_y := false
var camera_distance := 4.6
var auto_sprint := false
var haptics_enabled := true
var master_volume := 1.0
var sfx_volume := 1.0

# --- Controls ---------------------------------------------------------------
var joystick_size := 1.0
var button_scale := 1.0
var ui_scale := 1.0
var left_handed := false
var show_fps := false

# --- Graphics ---------------------------------------------------------------
var quality_preset: int = Quality.LOW
var target_fps := 30

var _cfg := ConfigFile.new()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_load()
	var mobile := OS.has_feature("mobile")
	if not _cfg.has_section_key("game", "quality_preset"):
		quality_preset = Quality.LOW if mobile else Quality.MEDIUM
		target_fps = QUALITY_PROFILES[quality_preset]["fps"]
	# Apply once the whole tree exists (world environment is created by Main).
	call_deferred("apply_graphics")


func profile() -> Dictionary:
	return QUALITY_PROFILES[clampi(quality_preset, 0, QUALITY_PROFILES.size() - 1)]


func apply_graphics() -> void:
	var p := profile()
	target_fps = int(p["fps"])
	Engine.max_fps = target_fps
	if OS.has_feature("mobile"):
		DisplayServer.screen_set_keep_on(true)
	_apply_rendering_scale()
	quality_changed.emit(quality_preset)
	settings_changed.emit()


## Resolution scale keeps low-end GPUs from being fill-rate bound.
func _apply_rendering_scale() -> void:
	var root := get_tree().root if get_tree() != null else null
	if root == null:
		return
	match quality_preset:
		Quality.LOW:
			root.scaling_3d_scale = 0.8
			root.msaa_3d = Viewport.MSAA_DISABLED
		Quality.MEDIUM:
			root.scaling_3d_scale = 0.92
			root.msaa_3d = Viewport.MSAA_DISABLED
		_:
			root.scaling_3d_scale = 1.0
			root.msaa_3d = Viewport.MSAA_2X


func set_quality(preset: int) -> void:
	quality_preset = clampi(preset, 0, QUALITY_PROFILES.size() - 1)
	apply_graphics()
	save()


func cycle_quality() -> void:
	set_quality((quality_preset + 1) % QUALITY_PROFILES.size())


func set_fps_cap(value: int) -> void:
	target_fps = clampi(value, 15, 120)
	Engine.max_fps = target_fps
	save()


func effective_sensitivity(device: int) -> float:
	match device:
		InputBindings.Mode.TOUCH:
			return touch_sensitivity
		InputBindings.Mode.GAMEPAD:
			return gamepad_sensitivity
		_:
			return mouse_sensitivity


func save() -> void:
	_cfg.set_value("game", "mouse_sensitivity", mouse_sensitivity)
	_cfg.set_value("game", "touch_sensitivity", touch_sensitivity)
	_cfg.set_value("game", "gamepad_sensitivity", gamepad_sensitivity)
	_cfg.set_value("game", "invert_look_y", invert_look_y)
	_cfg.set_value("game", "camera_distance", camera_distance)
	_cfg.set_value("game", "auto_sprint", auto_sprint)
	_cfg.set_value("game", "haptics", haptics_enabled)
	_cfg.set_value("game", "master_volume", master_volume)
	_cfg.set_value("game", "sfx_volume", sfx_volume)
	_cfg.set_value("controls", "joystick_size", joystick_size)
	_cfg.set_value("controls", "button_scale", button_scale)
	_cfg.set_value("controls", "ui_scale", ui_scale)
	_cfg.set_value("controls", "left_handed", left_handed)
	_cfg.set_value("controls", "show_fps", show_fps)
	_cfg.set_value("game", "quality_preset", quality_preset)
	_cfg.set_value("game", "target_fps", target_fps)
	_cfg.save(CONFIG_PATH)
	_apply_audio()
	settings_changed.emit()


func _load() -> void:
	if _cfg.load(CONFIG_PATH) != OK:
		return
	mouse_sensitivity = _cfg.get_value("game", "mouse_sensitivity", mouse_sensitivity)
	touch_sensitivity = _cfg.get_value("game", "touch_sensitivity", touch_sensitivity)
	gamepad_sensitivity = _cfg.get_value("game", "gamepad_sensitivity", gamepad_sensitivity)
	invert_look_y = _cfg.get_value("game", "invert_look_y", invert_look_y)
	camera_distance = _cfg.get_value("game", "camera_distance", camera_distance)
	auto_sprint = _cfg.get_value("game", "auto_sprint", auto_sprint)
	haptics_enabled = _cfg.get_value("game", "haptics", haptics_enabled)
	master_volume = _cfg.get_value("game", "master_volume", master_volume)
	sfx_volume = _cfg.get_value("game", "sfx_volume", sfx_volume)
	joystick_size = _cfg.get_value("controls", "joystick_size", joystick_size)
	button_scale = _cfg.get_value("controls", "button_scale", button_scale)
	ui_scale = _cfg.get_value("controls", "ui_scale", ui_scale)
	left_handed = _cfg.get_value("controls", "left_handed", left_handed)
	show_fps = _cfg.get_value("controls", "show_fps", show_fps)
	quality_preset = _cfg.get_value("game", "quality_preset", quality_preset)
	target_fps = _cfg.get_value("game", "target_fps", target_fps)
	_apply_audio()


func _apply_audio() -> void:
	var master := AudioServer.get_bus_index("Master")
	if master >= 0:
		AudioServer.set_bus_volume_db(master, linear_to_db(maxf(master_volume, 0.001)))
	var sfx := AudioServer.get_bus_index("SFX")
	if sfx >= 0:
		AudioServer.set_bus_volume_db(sfx, linear_to_db(maxf(sfx_volume, 0.001)))
