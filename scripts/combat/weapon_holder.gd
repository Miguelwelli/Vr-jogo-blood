class_name WeaponHolder
extends Node3D
## WeaponHolder — equip / fire / reload / aim for the player.
##
## Implements the four fire modes (auto, semi, burst, pump, beam), hitscan
## pellets with spread + bloom, recoil, reload timing, ammo, shell ejection-free
## lightweight tracers, hit markers and weapon switching. The weapon mesh is
## mounted on the humanoid hand so it is always held correctly.

signal weapon_equipped(data: WeaponData)
signal ammo_changed(current: int, reserve: int)
signal fired(recoil_amount: float)
signal reload_started(duration: float)
signal reload_finished
signal hit_confirmed(headshot: bool)
signal dry_fire

const TRACER_LIFETIME := 0.075
const MAX_TRACERS := 10
## World (1) + structures (4) + targets (8). Head hitboxes live on layer 16 and
## are resolved with a separate area query (see `_raycast_head`).
const HIT_MASK := 1 | 4 | 8
const HEAD_MASK := 16

@export var rig: HumanoidRig
@export var camera_rig: ThirdPersonCamera
@export var player: PlayerController

var weapons: Array[WeaponData] = []
var current_index := 0
var current: WeaponData = null
var ammo_in_mag := 0
var reserve_ammo := 0
var is_reloading := false
var reload_timer := 0.0
var fire_cooldown := 0.0
var bloom := 0.0
var total_recoil := 0.0

var _burst_left := 0
var _burst_timer := 0.0
var _trigger_was_down := false
var _muzzle_flash: MeshInstance3D
var _flash_timer := 0.0
var _tracers: Array[MeshInstance3D] = []
var _tracer_timer := 0.0
var _tracer_pool_index := 0
var _weapon_mesh: MeshInstance3D
var _mount: Node3D
var _muzzle_local := Vector3(0, 0, -0.8)
var _hit_ray := PhysicsRayQueryParameters3D.new()
var _effects_root: Node3D
var _draw_line := false
var ammo_pools: Dictionary = {}


func _ready() -> void:
	for w in WeaponDatabase.all():
		weapons.append(w)
		ammo_pools[w.id] = int(w.reserve_ammo)
	if rig == null and player != null:
		rig = player.get_mount_rig()
	_mount = rig.get_mount() if rig != null else self
	_effects_root = _get_effects_root()
	_build_muzzle_flash()
	_build_tracer_pool()
	equip_index(0)


func _get_effects_root() -> Node3D:
	var root := get_tree().current_scene
	if root == null:
		return self
	var effects := root.find_child("CombatEffects", true, false) as Node3D
	if effects != null:
		return effects
	effects = Node3D.new()
	effects.name = "CombatEffects"
	## The holder is created while the player scene is still initialising, so the
	## current scene can be "blocked" for add_child; defer but keep the reference.
	root.add_child.call_deferred(effects)
	return effects


func _build_muzzle_flash() -> void:
	_muzzle_flash = MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = 0.11
	mesh.height = 0.22
	mesh.radial_segments = 6
	mesh.rings = 3
	_muzzle_flash.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = Color(1.0, 0.85, 0.4)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color.a = 0.95
	mat.no_depth_test = true
	_muzzle_flash.material_override = mat
	_muzzle_flash.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_muzzle_flash.visible = false
	_mount.add_child(_muzzle_flash)


func _build_tracer_pool() -> void:
	_draw_line = false
	for i in MAX_TRACERS:
		var mi := MeshInstance3D.new()
		var mesh := BoxMesh.new()
		mesh.size = Vector3(0.02, 0.02, 1.0)
		mi.mesh = mesh
		var mat := StandardMaterial3D.new()
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.albedo_color = Color(1.0, 0.9, 0.55)
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.no_depth_test = false
		mi.material_override = mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		add_child(mi)
		_tracers.append(mi)


func equip_index(index: int) -> void:
	if weapons.is_empty():
		return
	current_index = wrapi(index, 0, weapons.size())
	current = weapons[current_index]
	reserve_ammo = ammo_pools.get(current.id, current.reserve_ammo)
	ammo_in_mag = current.magazine_size
	is_reloading = false
	reload_timer = 0.0
	fire_cooldown = 0.18
	_burst_left = 0
	bloom = 0.0
	_build_weapon_visual()
	weapon_equipped.emit(current)
	ammo_changed.emit(ammo_in_mag, reserve_ammo)
	Sfx.play(&"reload_in", -12.0, 1.2)


func next_weapon() -> void:
	equip_index(current_index + 1)


func equip_slot(slot: int) -> void:
	if slot >= 0 and slot < weapons.size():
		equip_index(slot)


func _build_weapon_visual() -> void:
	if _weapon_mesh != null:
		_weapon_mesh.queue_free()
		_weapon_mesh = null
	_weapon_mesh = MeshInstance3D.new()
	_weapon_mesh.name = "WeaponMesh"
	_weapon_mesh.mesh = WeaponModel.build_mesh(current)
	_weapon_mesh.material_override = LowPolyMesh.flat_material()
	_weapon_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_mount.add_child(_weapon_mesh)
	_muzzle_local = WeaponModel.muzzle_offset(current)
	_muzzle_flash.position = _muzzle_local


func set_ammo_pool(id: StringName, amount: int) -> void:
	ammo_pools[id] = maxi(amount, 0)
	if current != null and current.id == id:
		reserve_ammo = ammo_pools[id]
		ammo_changed.emit(ammo_in_mag, reserve_ammo)


func refill_all_ammo() -> void:
	for w in weapons:
		ammo_pools[w.id] = w.reserve_ammo
	reserve_ammo = ammo_pools.get(current.id, 0)
	ammo_changed.emit(ammo_in_mag, reserve_ammo)


func try_reload() -> void:
	if current == null or is_reloading:
		return
	if ammo_in_mag >= current.magazine_size:
		return
	if reserve_ammo <= 0:
		dry_fire.emit()
		Sfx.play(&"empty", -8.0)
		return
	is_reloading = true
	reload_timer = current.reload_time
	reload_started.emit(reload_timer)
	if rig != null:
		rig.trigger_reload(reload_timer)
	Sfx.play(&"reload_out", -6.0)


func can_fire() -> bool:
	return current != null and not is_reloading and fire_cooldown <= 0.0 and ammo_in_mag > 0


func _process(delta: float) -> void:
	if current == null:
		return
	fire_cooldown = maxf(0.0, fire_cooldown - delta)
	bloom = maxf(0.0, bloom - delta * (2.6 if not InputBindings.is_action(&"fire") else 0.9))
	if _flash_timer > 0.0:
		_flash_timer -= delta
		if _flash_timer <= 0.0:
			_muzzle_flash.visible = false
	_update_tracers(delta)
	_update_reload(delta)
	_handle_trigger(delta)


func _update_reload(delta: float) -> void:
	if not is_reloading:
		return
	reload_timer -= delta
	if reload_timer <= 0.0:
		var needed: int = current.magazine_size - ammo_in_mag
		var available := mini(needed, reserve_ammo)
		ammo_in_mag += available
		reserve_ammo -= available
		ammo_pools[current.id] = reserve_ammo
		is_reloading = false
		reload_finished.emit()
		ammo_changed.emit(ammo_in_mag, reserve_ammo)
		Sfx.play(&"reload_in", -6.0)


func _handle_trigger(_delta: float) -> void:
	var trigger := InputBindings.get_trigger(&"fire") > 0.5
	if _burst_left > 0:
		_burst_timer -= get_process_delta_time()
		if _burst_timer <= 0.0:
			_fire_once()
			_burst_left -= 1
			_burst_timer = current.burst_delay
		return
	match current.fire_mode:
		WeaponData.FireMode.AUTO, WeaponData.FireMode.BEAM:
			if trigger:
				_fire_once()
		WeaponData.FireMode.BURST:
			if trigger and not _trigger_was_down:
				_burst_left = current.burst_count
				_burst_timer = 0.0
		_:
			if trigger and not _trigger_was_down:
				_fire_once()
	_trigger_was_down = trigger


func _fire_once() -> void:
	if not can_fire():
		if ammo_in_mag <= 0:
			dry_fire.emit()
			if current.auto_reload or true:
				try_reload()
		return
	ammo_in_mag -= 1
	fire_cooldown = current.fire_interval()
	ammo_changed.emit(ammo_in_mag, reserve_ammo)
	bloom = minf(bloom + current.bloom_per_shot, 6.0)
	var camera := camera_rig.camera if camera_rig != null else null
	var origin: Vector3
	var base_dir: Vector3
	if camera != null:
		origin = camera.global_position
		base_dir = -camera.global_basis.z
	else:
		origin = global_position
		base_dir = -global_basis.z
	var target_point: Vector3 = origin + base_dir * current.range_meters
	if camera_rig != null:
		target_point = camera_rig.get_aim_point(current.range_meters)
	var spread := current.spread_degrees
	if player != null and player.aiming:
		spread = current.aim_spread_degrees
	spread += current.move_spread_penalty * clampf((player.planar_velocity if player else 0.0) / 9.0, 0.0, 1.0)
	spread += bloom
	var muzzle_world := _muzzle_world()
	var space := get_world_3d().direct_space_state
	var pellets := maxi(current.pellets, 1)
	for i in pellets:
		var dir := _spread_direction(origin, target_point - origin, spread)
		var end := origin + dir * current.range_meters
		var query := PhysicsRayQueryParameters3D.create(origin, end, HIT_MASK)
		if player != null:
			query.exclude = [player.get_rid()]
		var hit := space.intersect_ray(query)
		var hit_point := end
		if not hit.is_empty():
			hit_point = hit["position"]
		## Head hitboxes are Area3D so they never block movement; they need a
		## dedicated area query. Keep whichever is nearer to the muzzle.
		var head_hit := _raycast_head(space, origin, hit_point, player)
		if not head_hit.is_empty():
			hit = head_hit
			hit_point = head_hit["position"]
		if not hit.is_empty():
			_damage_hit(hit, dir)
		_spawn_tracer(muzzle_world, hit_point)
	_recoil()
	_muzzle_flash.visible = true
	_muzzle_flash.rotation.z = randf_range(0.0, TAU)
	_flash_timer = 0.045
	Sfx.play(current.sound, -3.0, randf_range(0.94, 1.06))
	if rig != null:
		rig.trigger_shoot()
	if camera_rig != null:
		camera_rig.add_trauma(current.recoil * 0.07)
	fired.emit(current.recoil)
	if ammo_in_mag <= 0 and reserve_ammo > 0:
		try_reload()


func _spread_direction(origin: Vector3, direction: Vector3, spread_degrees: float) -> Vector3:
	var dir := direction.normalized()
	if spread_degrees <= 0.01:
		return dir
	var yaw := deg_to_rad(randf_range(-spread_degrees, spread_degrees))
	var pitch := deg_to_rad(randf_range(-spread_degrees, spread_degrees))
	var basis := Basis.IDENTITY.rotated(dir.normalized(), randf_range(0.0, TAU))
	var right := dir.cross(Vector3.UP)
	if right.length_squared() < 0.01:
		right = dir.cross(Vector3.RIGHT)
	right = right.normalized()
	var up := right.cross(dir).normalized()
	var rotated := dir * cos(yaw) + right * sin(yaw)
	rotated = rotated * cos(pitch) + up * sin(pitch)
	## Distance-weighted spread: farther hits land within the cone.
	return rotated.normalized()


func _recoil() -> void:
	if camera_rig == null:
		return
	var kick := current.recoil * (0.55 if player != null and player.aiming else 1.0)
	camera_rig._desired_pitch = clampf(camera_rig._desired_pitch + kick * 0.012, camera_rig.min_pitch, camera_rig.max_pitch)
	camera_rig._desired_yaw += randf_range(-1.0, 1.0) * kick * 0.008
	total_recoil += kick


func _damage_hit(hit: Dictionary, _dir: Vector3) -> void:
	var collider = hit.get("collider")
	if collider == null:
		return
	var victim = collider.get_meta("target", collider)
	if victim != null and victim.has_method("take_damage"):
		var headshot: bool = collider.has_meta("is_head")
		victim.take_damage(current.damage, headshot, hit.get("position"))
		hit_confirmed.emit(headshot)
		Sfx.play(&"hit_marker", -8.0, 1.3 if headshot else 1.0)
		Haptics.vibrate(10 if not headshot else 22, 0.35)
		_spawn_impact(hit.get("position"))
	elif collider is RigidBody3D:
		_spawn_impact(hit.get("position"))


func _raycast_head(space: PhysicsDirectSpaceState3D, origin: Vector3, limit_point: Vector3, shooter: Node3D) -> Dictionary:
	## Area raycasts use `collide_with_areas`; the shape index/mask is set here so
	## every weapon benefits without extra per-shot allocations.
	var head_query := PhysicsRayQueryParameters3D.create(origin, limit_point, HEAD_MASK)
	head_query.collide_with_areas = true
	head_query.collide_with_bodies = false
	if shooter != null:
		head_query.exclude = [shooter.get_rid()]
	return space.intersect_ray(head_query)


func _spawn_impact(pos: Vector3) -> void:
	if pos == null:
		return
	if _effects_root == null or not is_instance_valid(_effects_root):
		_effects_root = _get_effects_root()
	var batch := MeshBatcher.new()
	batch.add_box(Transform3D.IDENTITY, Vector3.ZERO, Vector3(0.09, 0.09, 0.09), Color(1.0, 0.9, 0.6))
	var mi := MeshInstance3D.new()
	mi.mesh = batch.commit()
	mi.material_override = LowPolyMesh.flat_material()
	mi.global_position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_effects_root.add_child(mi)
	var tween := mi.create_tween()
	tween.tween_property(mi, "scale", Vector3.ONE * 0.1, 0.12)
	tween.tween_callback(mi.queue_free)


func _muzzle_world() -> Vector3:
	if _weapon_mesh != null and _weapon_mesh.is_inside_tree():
		return _weapon_mesh.global_transform * _muzzle_local
	return global_position


func _spawn_tracer(from: Vector3, to: Vector3) -> void:
	var mi := _tracers[_tracer_pool_index]
	_tracer_pool_index = (_tracer_pool_index + 1) % MAX_TRACERS
	var dist := from.distance_to(to)
	if dist < 0.2:
		return
	var mid := (from + to) * 0.5
	mi.visible = true
	mi.global_transform = Transform3D.IDENTITY.looking_at(to, Vector3.UP if absf((to - from).normalized().dot(Vector3.UP)) < 0.98 else Vector3.RIGHT, true)
	mi.global_position = mid
	mi.scale = Vector3(1.0, 1.0, dist)
	set_meta("tracer_%d" % _tracer_pool_index, 1)


func _update_tracers(delta: float) -> void:
	for mi in _tracers:
		if not mi.visible:
			continue
		var s := mi.scale
		mi.scale = Vector3(s.x, s.y, s.z)
		if mi.has_meta("_ttl"):
			pass
	## Simple lifetime pool: hide tracers after a short delay.
	if delta > 0.0:
		for i in _tracers.size():
			var mi := _tracers[i]
			if mi.visible:
				if not mi.has_meta("born"):
					mi.set_meta("born", Time.get_ticks_msec())
				var born: int = mi.get_meta("born")
				if Time.get_ticks_msec() - born > 60:
					mi.visible = false
					mi.remove_meta("born")


func is_structure_raycast_hit() -> bool:
	return _draw_line
