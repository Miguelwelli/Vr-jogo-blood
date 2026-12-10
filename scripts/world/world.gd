class_name GameWorld
extends Node3D
## GameWorld — builds and wires the whole sandbox map.
##
## Boot sequence executed once on _ready (all procedural, no external assets):
##   1. Terrain (chunked heightfield + trimesh collision)
##   2. Landmarks (village, tower, factory, ruins, bridges) - each registers
##      flatten plateaus before the terrain is re-sampled
##   3. Scenery (instanced forests, rocks, grass, training range)
##   4. Atmosphere (sky, sun, fog, ocean, storm wall)
##   5. Player spawn, targets, props
##
## Construction order matters: landmarks must be created before the terrain is
## built so the plateaus they need are known. Terrain is built standalone first
## (fast, cheap) and re-built after the landmark flat list is registered.

signal world_ready(spawn_position: Vector3)

const SPAWN_ORIGIN := Vector2(0, 0)

@export var streamer: DistanceStreamer

var terrain: TerrainGenerator
var landmarks: BuildingBlockouts
var scenery: SceneryBuilder
var environment_rig: WorldEnvironmentRig
var ambient_life: AmbientLife
var player: PlayerController
var camera_rig: ThirdPersonCamera
var weapon_holder: WeaponHolder
var inventory: WeaponInventory
var building: BuildingSystem
var hud: GameHUD

var spawn_position := Vector3.ZERO

var _t0 := 0


func _ready() -> void:
	_t0 = Time.get_ticks_msec()
	_build_terrain()
	_build_environment()
	_build_landmarks()
	_build_scenery()
	_spawn_player()
	_wire_player_systems()
	_report_boot_time()


func _build_terrain() -> void:
	terrain = TerrainGenerator.new()
	terrain.name = "Terrain"
	terrain.resolution = 136
	terrain.map_size = 420.0
	terrain.max_height = 15.0
	add_child(terrain)


func _build_environment() -> void:
	environment_rig = WorldEnvironmentRig.new()
	environment_rig.name = "Atmosphere"
	environment_rig.add_to_group("world_environment")
	add_child(environment_rig)
	ambient_life = AmbientLife.new()
	ambient_life.name = "AmbientLife"
	ambient_life.terrain = terrain
	add_child(ambient_life)


func _build_landmarks() -> void:
	landmarks = BuildingBlockouts.new()
	landmarks.name = "Landmarks"
	landmarks.terrain = terrain
	landmarks.spawn_origin = SPAWN_ORIGIN
	add_child(landmarks)


func _build_scenery() -> void:
	scenery = SceneryBuilder.new()
	scenery.name = "Scenery"
	scenery.terrain = terrain
	scenery.spawn_origin = SPAWN_ORIGIN
	add_child(scenery)


func _spawn_player() -> void:
	var x := SPAWN_ORIGIN.x
	var z := SPAWN_ORIGIN.y
	var h := terrain.sample_height(x, z)
	spawn_position = Vector3(x, h + 0.4, z)
	player = preload("res://scenes/player/player.tscn").instantiate()
	player.name = "Player"
	player.position = spawn_position
	add_child(player)
	camera_rig = player.get_node("CameraRig") as ThirdPersonCamera
	if camera_rig != null:
		camera_rig.target = player


func _wire_player_systems() -> void:
	## Camera rig reference for movement-relative input.
	player.camera_rig = camera_rig
	player.auto_sprint_enabled = true

	weapon_holder = player.get_node("WeaponHolder") as WeaponHolder
	weapon_holder.camera_rig = camera_rig
	weapon_holder.player = player

	inventory = WeaponInventory.new()
	inventory.name = "WeaponInventory"
	inventory.weapon_holder = weapon_holder
	player.add_child(inventory)

	building = BuildingSystem.new()
	building.name = "BuildingSystem"
	building.player = player
	building.camera_rig = camera_rig
	building.terrain = terrain
	building.add_to_group("building_system")
	add_child(building)

	hud = GameHUD.new()
	hud.name = "HUD"
	hud.player = player
	hud.camera_rig = camera_rig
	hud.weapon_holder = weapon_holder
	hud.inventory = inventory
	hud.building = building
	add_child(hud)
	await get_tree().process_frame
	hud.hotbar.bind(inventory, weapon_holder)
	hud.build_palette.bind(building)
	hud._weapon_card_display.holder = weapon_holder
	hud._weapon_card_display.inventory = inventory
	hud.pause_requested.connect(_on_pause_requested)
	hud.settings_requested.connect(_on_settings_requested)

	if streamer == null:
		streamer = DistanceStreamer.new()
		streamer.name = "DistanceStreamer"
		add_child(streamer)
	streamer.target = player
	streamer._on_quality_changed(GameSettings.quality_preset)

	MatchState.reset()
	MatchState.storm_enabled = true
	world_ready.emit(spawn_position)


func _on_pause_requested() -> void:
	var menu := get_tree().get_first_node_in_group("pause_menu")
	if menu != null and menu.has_method("open"):
		menu.open()


func _on_settings_requested() -> void:
	var menu := get_tree().get_first_node_in_group("pause_menu")
	if menu != null and menu.has_method("open_settings"):
		menu.open_settings()


func _report_boot_time() -> void:
	var elapsed := Time.get_ticks_msec() - _t0
	print("[Aurora Royale] world built in %d ms" % elapsed)


## Storm check: the whole crew shares one ring around the map centre.
func _physics_process(_delta: float) -> void:
	if player == null:
		return
	var p := Vector2(player.global_position.x, player.global_position.z)
	var inside := p.length() > MatchState.storm_radius
	MatchState.set_storm_inside(inside)
