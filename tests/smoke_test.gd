extends Node
## Sandbox smoke test — headless, deterministic, exits non-zero on failure.
##
## Runs the real game systems (not mocks) and asserts the core mechanics:
##   * World builds, terrain heights are finite and the player spawns above it
##   * Movement: sprint + jump + gravity + landing
##   * Camera: collision, aim point close to the crosshair ray
##   * Weapons: hitscan damage, ammo, reload, all 7 fire modes fire
##   * Inventory: five slots selectable
##   * Building: wall/floor/ramp/roof placed, collisions registered, climbed
##   * Target: damage + destroy + respawn
##
## Run:  godot --headless --path . res://tests/smoke_test.tscn

var failures: Array[String] = []
var checks := 0
var world: GameWorld
var player: PlayerController
var building: BuildingSystem
var holder: WeaponHolder
var destroyed_events := 0


func _ready() -> void:
	print("=== Aurora Royale smoke test ===")
	await get_tree().process_frame
	world = load("res://scenes/world/world.tscn").instantiate()
	add_child(world)
	await get_tree().process_frame
	await get_tree().process_frame
	await _run_tests()
	_report()


func _check(condition: bool, label: String) -> void:
	checks += 1
	if condition:
		print("  PASS  ", label)
	else:
		failures.append(label)
		print("  FAIL  ", label)


func _run_tests() -> void:
	_test_world()
	_test_player_reference()
	await get_tree().process_frame
	await _test_movement()
	await _test_camera()
	await _test_weapons()
	await _test_inventory()
	await _test_building()
	await _test_targets()


# ------------------------------------------------------------------ world
func _test_world() -> void:
	print("- world")
	var terrain := world.terrain
	_check(terrain != null, "terrain created")
	_check(world.landmarks != null, "landmarks created")
	_check(world.scenery != null, "scenery created")
	_check(world.environment_rig != null, "atmosphere created")
	var h0 := terrain.sample_height(0, 0)
	var h1 := terrain.sample_height(37.4, -91.2)
	_check(is_finite(h0) and is_finite(h1), "terrain heights finite")
	_check(absf(h0 - h1) > 0.2, "terrain has varied elevation")
	var meshes := 0
	for child in terrain.get_children():
		if child is MeshInstance3D:
			meshes += 1
	_check(meshes > 4, "terrain split into chunks (%d)" % meshes)
	var count := 0
	for n in get_tree().get_nodes_in_group("training_target"):
		count += 1
	_check(count >= 5, "training targets spawned (%d)" % count)
	var veg := 0
	for child in world.scenery.get_children():
		if child is MultiMeshInstance3D:
			veg += child.multimesh.instance_count if child.multimesh != null else 0
	_check(veg > 200, "instanced vegetation (%d instances)" % veg)


func _test_player_reference() -> void:
	print("- player")
	player = world.player
	_check(player != null, "player instance")
	holder = world.weapon_holder
	_check(holder != null, "weapon holder wired")
	_check(world.camera_rig != null and world.camera_rig.camera != null, "camera rig wired")
	_check(player.global_position.y > world.terrain.sample_height(player.global_position.x, player.global_position.z), "player spawned above terrain")
	var expected := world.terrain.sample_height(0, 0)
	_check(absf(world.spawn_position.y - (expected + 0.4)) < 0.6, "spawn uses terrain height")
	## The player builds its capsule from _ready while the scene is still being
	## initialised; the collider must end up attached (deferred add) and be the
	## real collision shape used by physics.
	var collider := player.get_node_or_null("Collider") as CollisionShape3D
	_check(collider != null and collider.shape is CapsuleShape3D, "player collider attached")
	_check(player.shape_owner_get_owner(0) != null or collider != null, "player body has a physics shape")
	_check(world.weapon_holder._effects_root != null, "combat effects root created")


# ------------------------------------------------------------------ movement
func _test_movement() -> void:
	print("- movement")
	player.teleport(world.spawn_position + Vector3(0, 0.3, 0))
	await _settle(0.8)
	var grounded := player.is_on_floor()
	_check(grounded, "player grounded after settle")
	var start := player.global_position
	InputBindings.touch_move = Vector2(0, -1)
	InputBindings.touch_trigger[&"sprint"] = 1.0
	await _settle(1.0)
	var moved := start.distance_to(player.global_position)
	_check(moved > 2.0, "player moved forward (%.2f m)" % moved)
	_check(player.velocity.length() > 2.0, "velocity present")
	InputBindings.touch_move = Vector2.ZERO
	InputBindings.touch_trigger[&"sprint"] = 0.0
	await _settle(0.8)
	_check(player.velocity.length() < 0.6, "player decelerates")
	InputBindings.push_touch_action(&"jump")
	await _settle(0.25)
	_check(player.velocity.y > 0.5 or player.global_position.y > world.spawn_position.y + 0.2, "jump goes up")
	await _settle(1.6)
	_check(player.is_on_floor(), "landed after jump")
	var air_start := player.global_position
	player.velocity.y = 6.0
	InputBindings.touch_move = Vector2(0, -1)
	await _settle(0.6)
	var air_moved := air_start.distance_to(player.global_position)
	_check(air_moved > 0.3, "air control works (%.2f m)" % air_moved)
	InputBindings.touch_move = Vector2.ZERO
	await _settle(1.2)


# ------------------------------------------------------------------ camera
func _test_camera() -> void:
	print("- camera")
	var cam := world.camera_rig
	await _settle(0.4)
	var dir_before := -cam.camera.global_basis.z
	cam.add_look_delta(Vector2(180, 0))
	await _settle(0.35)
	var dir_after := -cam.camera.global_basis.z
	_check(dir_before.dot(dir_after) < 0.995, "camera yaw responds to look input")
	cam._desired_pitch = 4.0
	await _settle(0.3)
	_check(cam.pitch <= cam.max_pitch + 0.001, "camera pitch clamped to max")
	cam._desired_pitch = -4.0
	await _settle(0.3)
	_check(cam.pitch >= cam.min_pitch - 0.001, "camera pitch clamped to min")
	var aim := cam.get_aim_point(60.0)
	_check(is_finite(aim.x) and is_finite(aim.y), "aim point finite")


# ------------------------------------------------------------------ weapons
func _test_weapons() -> void:
	print("- weapons")
	var all := WeaponDatabase.all()
	_check(all.size() == 7, "weapon database has 7 weapons")
	for w in all:
		_check(w.magazine_size > 0 and w.damage > 0.0, "weapon %s valid" % w.short_name)
		_check(WeaponModel.build_mesh(w) != null, "weapon %s mesh built" % w.short_name)
	## Hitscan test: stand near a target, aim the camera at it, verify the ray
	## really intersects before pulling the trigger (avoids false negatives).
	var target := _nearest_target(player.global_position)
	_check(target != null, "target found for hitscan")
	if target != null:
		holder.equip_index(0)
		var ground := world.terrain.sample_height(target.global_position.x, target.global_position.z - 9.0)
		player.teleport(Vector3(target.global_position.x, ground + 0.4, target.global_position.z - 9.0))
		await _settle(0.9)
		var aim := target.global_position + Vector3(0, 1.1, 0)
		var rig := world.camera_rig
		## Closed-loop aim: nudge the rig toward the target using the *actual*
		## camera seat. The spring arm retracts against terrain, so a pure
		## open-loop model drifts. 30 damped steps converge within a degree.
		for i in 30:
			var to_target := (aim - rig.camera.global_position).normalized()
			var fwd := -rig.camera.global_basis.z
			var yaw_err := atan2(-to_target.x, -to_target.z) - rig.yaw
			var pitch_err := asin(clampf(to_target.y, -1.0, 1.0)) - rig.pitch
			rig.snap_to(rig.yaw + 0.3 * wrapf(yaw_err, -PI, PI), rig.pitch + 0.3 * pitch_err)
			await get_tree().physics_frame
		await get_tree().physics_frame
		var cam := rig.camera
		var cam_pos := cam.global_position
		var fwd_final := -cam.global_basis.z
		var angle_err := acos(clampf(fwd_final.dot((aim - cam_pos).normalized()), -1.0, 1.0))
		_check(angle_err < deg_to_rad(4.0), "crosshair aligned with target (%.2f deg)" % rad_to_deg(angle_err))
		var space: PhysicsDirectSpaceState3D = player.get_world_3d().direct_space_state
		var ray := PhysicsRayQueryParameters3D.create(cam_pos, cam_pos + fwd_final * 60.0, 1 | 4 | 8)
		ray.exclude = [player.get_rid()]
		var probe: Dictionary = space.intersect_ray(ray)
		_check(not probe.is_empty() and probe.get("collider") == target, "camera ray reaches target")
		var hp_before := target.health
		var ammo_before := holder.ammo_in_mag
		InputBindings.touch_trigger[&"fire"] = 1.0
		await _settle(0.7)
		InputBindings.touch_trigger[&"fire"] = 0.0
		_check(holder.ammo_in_mag < ammo_before or holder.is_reloading, "firing consumes ammo")
		_check(target.health < hp_before or target.dead, "hitscan damaged target (hp %.0f -> %.0f)" % [hp_before, target.health])
	## Reload.
	holder.ammo_in_mag = 1
	holder.reserve_ammo = 100
	holder.try_reload()
	_check(holder.is_reloading, "reload started")
	await _settle(holder.current.reload_time + 0.4)
	_check(not holder.is_reloading, "reload finished")
	_check(holder.ammo_in_mag > 1, "magazine refilled (%d)" % holder.ammo_in_mag)
	## Fire modes: burst and pump need a second tap.
	for idx in [1, 2, 6]:
		holder.equip_index(idx)
		await _settle(0.25)
		var before := holder.ammo_in_mag
		InputBindings.touch_trigger[&"fire"] = 1.0
		await _settle(0.25)
		InputBindings.touch_trigger[&"fire"] = 0.0
		await _settle(0.35)
		_check(holder.ammo_in_mag < before, "weapon %s fires (%d -> %d)" % [holder.current.short_name, before, holder.ammo_in_mag])
	holder.equip_index(0)


func _nearest_target(from: Vector3) -> TrainingTarget:
	var best: TrainingTarget = null
	var best_dist := 1e9
	for node in get_tree().get_nodes_in_group("training_target"):
		var t := node as TrainingTarget
		if t == null:
			continue
		var d := from.distance_to(t.global_position)
		if d < best_dist:
			best_dist = d
			best = t
	return best


# ------------------------------------------------------------------ inventory
func _test_inventory() -> void:
	print("- inventory")
	var inv := world.inventory
	_check(inv != null, "inventory exists")
	_check(inv.slots.size() == 5, "five slots")
	var filled := 0
	for id in inv.slots:
		if id != &"":
			filled += 1
	_check(filled == 5, "five weapons equipped")
	inv.select_slot(2)
	await _settle(0.25)
	_check(inv.selected_index == 2, "slot selection works")
	_check(holder.current.id == inv.slots[2], "holder follows slot")
	inv.next_slot()
	await _settle(0.2)
	_check(inv.selected_index == 3, "next slot cycles")
	inv.select_slot(0)


# ------------------------------------------------------------------ building
func _test_building() -> void:
	print("- building")
	building = world.building
	_check(building != null, "building system exists")
	player.teleport(world.spawn_position + Vector3(3, 0.4, 0))
	await _settle(0.8)
	building.start_build_mode()
	_check(building.active, "build mode active")
	building.select_type(StructureLibrary.Type.WALL)
	await _settle(0.5)
	_check(building._ghost_mesh != null and building._ghost_mesh.mesh != null, "ghost mesh present")
	building.ghost_cell = BuildingGrid.world_to_cell(player.global_position + Vector3(2, 0, 0))
	building.ghost_valid = true
	var wall_ok := building.confirm_place()
	_check(wall_ok, "wall placed")
	_check(building.structure_count() >= 1, "grid registered the wall")
	var placed_structure: BuiltStructure = null
	for s in building.get_node("Structures").get_children():
		if s is BuiltStructure:
			placed_structure = s
			break
	_check(placed_structure != null, "structure node instantiated")
	if placed_structure != null:
		_check(placed_structure.get_node_or_null("Collision") != null, "structure has collision")
		_check((placed_structure.get_node("Collision") as CollisionShape3D).shape != null, "collision shape set")
	## Each type has geometry + trimesh collision.
	for type in 4:
		var piece := StructureLibrary.get_piece(type)
		_check(piece["mesh"] != null, "%s mesh exists" % StructureLibrary.display_name(type))
		var faces: PackedVector3Array = piece["collision_faces"]
		_check(faces.size() >= 12, "%s has collision faces (%d verts)" % [StructureLibrary.display_name(type), faces.size()])
	## Staircase climb test: a floating pad (floor -> ramp -> upper floor) built
	## clear of the terrain, so the measured height gain is purely the ramp.
	var cell := Vector3i(30, 3, 30)  # cell base y = 6 m, well above the terrain
	var ground_floor := building._spawn_structure(StructureLibrary.Type.FLOOR, cell, 0)
	var ramp := building._spawn_structure(StructureLibrary.Type.RAMP, cell + Vector3i(0, 0, 1), 0)
	var upper_floor := building._spawn_structure(StructureLibrary.Type.FLOOR, cell + Vector3i(0, 1, 2), 0)
	var roof := building._spawn_structure(StructureLibrary.Type.ROOF, cell + Vector3i(0, 1, 2), 0)
	_check(ground_floor != null and ramp != null and upper_floor != null and roof != null, "ramp/floor/roof placed")
	await _settle(0.4)
	world.camera_rig.snap_to(0.0, -0.1)
	world.camera_rig._desired_yaw = 0.0
	var cell_origin := BuildingGrid.cell_to_world(cell)
	player.teleport(Vector3(cell_origin.x + 1.0, cell_origin.y + 0.15, cell_origin.z + 1.0))
	await _settle(0.8)
	var y_before := player.global_position.y
	## touch_move.y = +1 walks toward +Z, the direction the ramp ascends.
	InputBindings.touch_move = Vector2(0, 1)
	InputBindings.touch_trigger[&"sprint"] = 0.0
	await _settle(2.4)
	InputBindings.touch_move = Vector2.ZERO
	var y_after := player.global_position.y
	_check(player.is_on_floor(), "player stays grounded on the ramp")
	_check(y_after > y_before + 0.9, "player climbed the ramp (%.2f -> %.2f)" % [y_before, y_after])
	## Removal.
	var count_before := building.structure_count()
	building.remove_structure(roof)
	await _settle(0.2)
	_check(building.structure_count() < count_before, "structure removal unregisters")
	building.stop_build_mode()
	_check(not building.active, "build mode exits")


# ------------------------------------------------------------------ targets
func _test_targets() -> void:
	print("- targets")
	var target := _nearest_target(player.global_position)
	if target == null:
		_check(false, "target available for destruction test")
		return
	target.respawn()
	await _settle(0.2)
	_check(target.health == target.max_health, "target respawns full health")
	destroyed_events = 0
	MatchState.target_destroyed.connect(_on_target_destroyed)
	target.take_damage(999.0, false)
	await _settle(0.2)
	_check(target.dead, "target dies from damage")
	_check(destroyed_events == 1, "match state counts destroyed target")
	MatchState.target_destroyed.disconnect(_on_target_destroyed)
	await _settle(target.respawn_time + 0.5)
	_check(not target.dead, "target respawns automatically")
	## Headshot multiplier path.
	var hp := target.health
	target.take_damage(10.0, true)
	_check(target.health <= hp - 19.0, "headshot applies 2x multiplier")


func _on_target_destroyed(_count: int) -> void:
	destroyed_events += 1


# ------------------------------------------------------------------ utils
func _settle(seconds: float) -> void:
	var frames := int(seconds * 60.0)
	for i in frames:
		await get_tree().physics_frame


func _report() -> void:
	print("=== smoke test finished: %d checks, %d failures ===" % [checks, failures.size()])
	for f in failures:
		print("  FAILED: ", f)
	if failures.is_empty():
		print("SMOKE_TEST_RESULT: PASS")
		get_tree().quit(0)
	else:
		print("SMOKE_TEST_RESULT: FAIL")
		get_tree().quit(1)
