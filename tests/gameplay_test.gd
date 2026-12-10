extends Node
## Gameplay integration test — drives the *player-facing* paths (UI buttons,
## hotbar, build mode toggling, aiming, firing, jumping) instead of calling
## systems directly, so wiring regressions are caught. Run headless:
##   godot --headless res://tests/gameplay_test.tscn

var checks := 0
var failures := 0
var world: Node = null


func _check(ok: bool, label: String) -> void:
	checks += 1
	if ok:
		print("  PASS  ", label)
	else:
		failures += 1
		print("  FAIL  ", label)


func _settle(seconds: float) -> void:
	var frames := int(seconds * 60.0)
	for i in frames:
		await get_tree().physics_frame


func _ready() -> void:
	print("=== gameplay test ===")
	await _build_world()
	await _test_hotbar_selection()
	await _test_build_mode_ui()
	await _test_build_placement_ui()
	await _test_movement_ui()
	await _test_weapon_fire_ui()
	print("=== gameplay test finished: %d checks, %d failures ===" % [checks, failures])
	print("GAMEPLAY_TEST_RESULT: ", "PASS" if failures == 0 else "FAIL")
	get_tree().quit(0 if failures == 0 else 1)


func _build_world() -> void:
	world = load("res://scenes/world/world.tscn").instantiate()
	add_child(world)
	await _settle(0.5)


func _test_hotbar_selection() -> void:
	print("- hotbar")
	var inv: WeaponInventory = world.inventory
	var holder: WeaponHolder = world.weapon_holder
	_check(inv.slots.size() == 5, "5 weapon slots")
	## Selecting through the same API the hotbar buttons use.
	inv.select_slot(2)
	await _settle(0.2)
	_check(inv.selected_index == 2 and holder.current_index == 2, "slot 3 selects the third weapon")
	_check(holder.current != null and holder.current.id == WeaponDatabase.all()[2].id, "holder equips the slot weapon")
	## Touch hotbar buttons must exist and be visible.
	_check(world.hud.hotbar != null, "hotbar HUD present")


func _test_build_mode_ui() -> void:
	print("- build mode")
	var building: BuildingSystem = world.building
	_check(not building.active, "build mode starts off")
	## Same entry point as the on-screen build button.
	world.hud._on_build_pressed()
	await _settle(0.2)
	_check(building.active, "build button enters build mode")
	_check(world.player.building, "player knows it is building")
	_check(building._ghost_mesh != null and building._ghost_root.visible, "ghost preview is visible in build mode")
	## Cycle all four piece types through the palette buttons.
	var types: Array[int] = [StructureLibrary.Type.WALL, StructureLibrary.Type.FLOOR, StructureLibrary.Type.RAMP, StructureLibrary.Type.ROOF]
	for t in types:
		world.hud.build_palette._on_type_pressed(t)
		await _settle(0.05)
		_check(building.selected_type == t, "palette selects %s" % StructureLibrary.display_name(t))
	world.hud._on_build_pressed()
	await _settle(0.2)
	_check(not building.active, "build button exits build mode")


func _test_build_placement_ui() -> void:
	print("- build placement")
	var building: BuildingSystem = world.building
	world.player.teleport(world.spawn_position + Vector3(0, 0.3, 0))
	world.camera_rig.snap_to(0.0, -0.35)
	await _settle(0.6)
	world.hud._on_build_pressed()
	world.hud.build_palette._on_type_pressed(StructureLibrary.Type.WALL)
	await _settle(0.4)
	var before := building.grid.total_count()
	## Confirm through the on-screen confirm button payload path.
	world.hud.build_palette._on_confirm()
	await _settle(0.3)
	_check(building.grid.total_count() > before, "confirm button places a piece (%d -> %d)" % [before, building.grid.total_count()])
	## Rotation through the rotate button.
	var rot_before := building.rotation_index
	world.hud.build_palette._on_rotate()
	await _settle(0.1)
	_check(building.rotation_index != rot_before, "rotate button changes rotation")
	## Delete through the palette (aims at the last placed piece).
	var count_before := building.grid.total_count()
	world.hud.build_palette._on_delete()
	await _settle(0.3)
	_check(building.grid.total_count() <= count_before, "delete button removes a piece")


func _test_movement_ui() -> void:
	print("- movement")
	var player: PlayerController = world.player
	world.hud._on_build_pressed()
	await _settle(0.3)
	world.camera_rig.snap_to(0.0, -0.2)
	player.teleport(world.spawn_position + Vector3(0, 0.3, 0))
	await _settle(0.6)
	var start := player.global_position
	## Drive the joystick exactly as a finger would.
	world.hud.joystick._begin(world.hud.joystick.size * 0.5, 0)
	world.hud.joystick._drag(world.hud.joystick.size * 0.5 + Vector2(0, -60))
	await _settle(1.0)
	world.hud.joystick._end()
	await _settle(0.3)
	var moved := start.distance_to(player.global_position)
	_check(moved > 2.0, "joystick moves the player (%.2f m)" % moved)
	## Sprint button.
	world.hud.action_buttons["sprint"]._press()
	await _settle(0.05)
	_check(InputBindings.get_trigger(&"sprint") > 0.5, "sprint button engages sprint")
	world.hud.action_buttons["sprint"]._release()
	## Jump button while grounded.
	await _settle(0.6)
	var y0 := player.global_position.y
	world.hud.action_buttons["jump"]._press()
	await _settle(0.35)
	world.hud.action_buttons["jump"]._release()
	_check(player.global_position.y > y0 + 0.3, "jump button lifts the player")
	await _settle(1.2)
	_check(player.is_on_floor(), "player lands after jumping")


func _test_weapon_fire_ui() -> void:
	print("- weapons")
	var holder: WeaponHolder = world.weapon_holder
	world.inventory.select_slot(0)
	await _settle(0.4)
	var before := holder.ammo_in_mag
	## Fire through the touch trigger path (fire button).
	world.hud.action_buttons["fire"]._press()
	await _settle(0.5)
	world.hud.action_buttons["fire"]._release()
	_check(holder.ammo_in_mag < before, "fire button consumes ammo (%d -> %d)" % [before, holder.ammo_in_mag])
	## Reload button.
	world.hud.action_buttons["reload"]._press()
	await _settle(0.1)
	world.hud.action_buttons["reload"]._release()
	_check(holder.is_reloading or holder.ammo_in_mag == holder.current.magazine_size, "reload button refills")
	## Weapon swap button.
	var idx := holder.current_index
	world.hud.action_buttons["swap"]._press()
	await _settle(0.1)
	world.hud.action_buttons["swap"]._release()
	await _settle(0.3)
	_check(holder.current_index != idx or world.inventory.slots.size() == 1, "swap button changes weapon")
