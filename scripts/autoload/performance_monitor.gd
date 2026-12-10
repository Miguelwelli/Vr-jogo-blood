extends Node
## PerformanceMonitor — adaptive quality for low-end devices.
##
## Samples the frame time average and, when the GPU/CPU cannot sustain the
## configured target FPS for a sustained window, steps the quality preset down
## (never up, to avoid oscillation) and reports the change in the HUD.
## Also exposes helpers used by the world to scale vegetation density and
## shadow distances.

signal fps_updated(fps: float)
signal quality_stepped_down(new_preset: int)

const SAMPLE_WINDOW := 90  ## samples (~1.5 s at 60 fps)
const STEP_COOLDOWN := 2.5 ## seconds between downgrades

var current_fps := 0.0
var frame_time_ms := 0.0
var adaptive_enabled := true

var _samples: PackedFloat32Array = []
var _cooldown := 0.0
var _last_step := 0
var _fps_timer := 0.0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_last_step = Time.get_ticks_msec()


func _process(delta: float) -> void:
	frame_time_ms = delta * 1000.0
	current_fps = Engine.get_frames_per_second()
	_fps_timer += delta
	if _fps_timer >= 0.25:
		_fps_timer = 0.0
		fps_updated.emit(current_fps)
	_samples.append(delta)
	if _samples.size() > SAMPLE_WINDOW:
		_samples.remove_at(0)
	if not adaptive_enabled:
		return
	_cooldown -= delta
	if _samples.size() < SAMPLE_WINDOW or _cooldown > 0.0:
		return
	var avg := _average(_samples)
	var target := 1.0 / float(maxi(GameSettings.target_fps, 15))
	## Only downgrade when we are well below target (>18% slower than required).
	if avg > target * 1.18:
		_step_down()


func _average(values: PackedFloat32Array) -> float:
	if values.is_empty():
		return 0.0
	var sum := 0.0
	for v in values:
		sum += v
	return sum / float(values.size())


func _step_down() -> void:
	if GameSettings.quality_preset <= GameSettings.Quality.LOW:
		return
	_samples.clear()
	_cooldown = STEP_COOLDOWN
	GameSettings.set_quality(GameSettings.quality_preset - 1)
	quality_stepped_down.emit(GameSettings.quality_preset)


func suggested_fps_label() -> String:
	return "%d FPS" % int(current_fps)
