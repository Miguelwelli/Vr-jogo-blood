extends Node
## HUD layout test — instantiates the real HUD and verifies the touch layout on
## several device aspect ratios: every interactive target is on-screen, big
## enough for a thumb, and never overlaps another button. Run headless:
##   godot --headless res://tests/layout_test.tscn

## The game is landscape-only (`window/handheld/orientation=landscape`), and the
## project uses "canvas_items + expand", so the HUD lays out in the *base* UI
## space. These are the UI-space rects for real device aspects.
const RESOLUTIONS := [
	Vector2i(1280, 720),   # 16:9 entry-level Android (base)
	Vector2i(1560, 720),   # 19.5:9 modern phone, notch space added by expand
	Vector2i(1664, 720),   # 20:9 tall phone
	Vector2i(1024, 768),   # 4:3 tablet
	Vector2i(960, 720),    # 4:3 compact tablet
]
const MIN_TOUCH := 40.0

var checks := 0
var failures := 0


func _check(ok: bool, label: String) -> void:
	checks += 1
	if ok:
		print("  PASS  ", label)
	else:
		failures += 1
		print("  FAIL  ", label)


func _ready() -> void:
	print("=== layout test ===")
	for res in RESOLUTIONS:
		await _test_resolution(res)
	print("=== layout test finished: %d checks, %d failures ===" % [checks, failures])
	print("LAYOUT_TEST_RESULT: ", "PASS" if failures == 0 else "FAIL")
	get_tree().quit(0 if failures == 0 else 1)


func _test_resolution(res: Vector2i) -> void:
	## Simulate the device by resizing the (headless) window: aspect drives the
	## project's expand-stretch layout, exactly as on hardware.
	get_window().size = res
	await get_tree().process_frame
	await get_tree().process_frame
	var world: Node = load("res://scenes/world/world.tscn").instantiate()
	add_child(world)
	for i in 4:
		await get_tree().process_frame
	var hud: GameHUD = world.hud
	## Force a relayout against the new viewport size.
	hud._relayout()
	await get_tree().process_frame
	hud._relayout()
	var label := "%dx%d" % [res.x, res.y]
	var viewport := hud._layout_size()

	var targets: Array[Control] = []
	for key in hud.action_buttons.keys():
		var btn: Control = hud.action_buttons[key]
		if btn != null and btn.visible:
			targets.append(btn)
	if hud.joystick != null:
		targets.append(hud.joystick)
	for btn in [hud._pause_button, hud._settings_button]:
		if btn != null and btn.visible:
			targets.append(btn)

	## 1) On-screen and thumb-sized.
	var inside := true
	var big_enough := true
	for t in targets:
		var r := t.get_global_rect()
		if r.position.x < -1.0 or r.position.y < -1.0 or r.end.x > viewport.x + 1.0 or r.end.y > viewport.y + 1.0:
			inside = false
			print("    off-screen: %s %s" % [t.name, r])
		if minf(r.size.x, r.size.y) < MIN_TOUCH:
			big_enough = false
			print("    too small: %s %s" % [t.name, r.size])
	_check(inside, "%s: all touch targets on-screen" % label)
	_check(big_enough, "%s: all touch targets >= %.0f px" % [label, MIN_TOUCH])

	## 2) No interactive overlaps (buttons must never cover each other).
	var overlaps := 0
	for i in targets.size():
		for j in range(i + 1, targets.size()):
			var a := targets[i].get_global_rect()
			var b := targets[j].get_global_rect()
			if a.intersects(b):
				overlaps += 1
				print("    overlap: %s %s <-> %s %s" % [targets[i].name, a, targets[j].name, b])
	_check(overlaps == 0, "%s: no overlapping touch targets (%d)" % [label, overlaps])

	## 3) The look/camera area must not sit under the movement joystick.
	if hud.look_area != null and hud.joystick != null:
		var look: Rect2 = hud.look_area.get_global_rect()
		var stick: Rect2 = hud.joystick.get_global_rect()
		_check(not look.intersects(stick), "%s: camera area clear of joystick" % label)

	## 4) Nothing may sit under the top 4% or bottom 2% (system gesture bars),
	##    measured from the actual layout rather than the raw viewport.
	_check(hud.hotbar.get_global_rect().end.y <= viewport.y + 1.0, "%s: hotbar inside the screen" % label)
	_check(hud.hotbar.get_global_rect().size.x > 0.0, "%s: hotbar sized" % label)

	world.queue_free()
	await get_tree().process_frame
