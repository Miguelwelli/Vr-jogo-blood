extends Node
## Haptics — small vibration helper with web/iOS-safe fallbacks.

var _cooldown := 0.0


func _process(delta: float) -> void:
	_cooldown = maxf(0.0, _cooldown - delta)


func vibrate(duration_ms: int = 40, strength: float = 0.6) -> void:
	if not GameSettings.haptics_enabled:
		return
	if _cooldown > 0.0:
		return
	_cooldown = 0.06
	if OS.has_feature("web"):
		_haptic_web(duration_ms)
		return
	if OS.has_feature("mobile"):
		Input.vibrate_handheld(duration_ms, clampf(strength, 0.0, 1.0))


func _haptic_web(duration_ms: int) -> void:
	## Canvas API vibration is the only available path on the web export.
	JavaScriptBridge.eval(
		"(function(){ if (navigator.vibrate) navigator.vibrate(%d); })()" % duration_ms,
		true
	)
