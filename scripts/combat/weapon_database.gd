class_name WeaponDatabase
extends RefCounted
## WeaponDatabase — the seven original sandbox weapons.
##
## "Aurora" is the setting; every weapon is an original design with its own
## silhouette, sound, stats and behaviour. The database builds WeaponData
## resources at boot and caches them, so gameplay code only needs an id.

static var _weapons: Dictionary = {}
static var _order: Array[StringName] = []


static func all() -> Array[WeaponData]:
	_ensure()
	var result: Array[WeaponData] = []
	for id in _order:
		result.append(_weapons[id])
	return result


static func get_weapon(id: StringName) -> WeaponData:
	_ensure()
	return _weapons.get(id)


static func _ensure() -> void:
	if not _weapons.is_empty():
		return
	_order = [&"ar", &"smg", &"shotgun", &"dmr", &"sniper", &"pistol", &"energy"]
	for id in _order:
		_weapons[id] = _make(id)


static func _make(id: StringName) -> WeaponData:
	var w := WeaponData.new()
	w.id = id
	match id:
		&"ar":
			w.display_name = "Aurora AR-7"
			w.short_name = "AR-7"
			w.category = "Rifle de assalto"
			w.fire_mode = WeaponData.FireMode.AUTO
			w.damage = 19.0
			w.fire_rate = 8.6
			w.magazine_size = 30
			w.reserve_ammo = 210
			w.reload_time = 1.9
			w.spread_degrees = 1.5
			w.aim_spread_degrees = 0.35
			w.move_spread_penalty = 2.2
			w.bloom_per_shot = 0.30
			w.recoil = 0.55
			w.range_meters = 160.0
			w.sound = &"shot_ar"
			w.sprite_color = Color(0.28, 0.44, 0.50)
			w.accent_color = Color(1.0, 0.62, 0.22)
		&"smg":
			w.display_name = "Vespa SMG"
			w.short_name = "VESPA"
			w.category = "Submetralhadora"
			w.fire_mode = WeaponData.FireMode.AUTO
			w.damage = 12.0
			w.fire_rate = 13.5
			w.magazine_size = 32
			w.reserve_ammo = 256
			w.reload_time = 1.55
			w.spread_degrees = 2.8
			w.aim_spread_degrees = 1.1
			w.move_spread_penalty = 1.4
			w.bloom_per_shot = 0.26
			w.recoil = 0.35
			w.range_meters = 70.0
			w.sound = &"shot_smg"
			w.sprite_color = Color(0.36, 0.36, 0.42)
			w.accent_color = Color(0.40, 0.92, 0.74)
		&"shotgun":
			w.display_name = "Brasa 12"
			w.short_name = "BRASA"
			w.category = "Escopeta"
			w.fire_mode = WeaponData.FireMode.PUMP
			w.damage = 9.0
			w.pellets = 9
			w.fire_rate = 1.05
			w.magazine_size = 6
			w.reserve_ammo = 42
			w.reload_time = 2.6
			w.spread_degrees = 6.2
			w.aim_spread_degrees = 4.2
			w.move_spread_penalty = 1.0
			w.bloom_per_shot = 0.0
			w.recoil = 1.4
			w.range_meters = 34.0
			w.sound = &"shot_shotgun"
			w.sprite_color = Color(0.46, 0.30, 0.22)
			w.accent_color = Color(1.0, 0.42, 0.24)
		&"dmr":
			w.display_name = "Corvo DMR"
			w.short_name = "CORVO"
			w.category = "Rifle de precisão"
			w.fire_mode = WeaponData.FireMode.SEMI
			w.damage = 38.0
			w.fire_rate = 3.4
			w.magazine_size = 12
			w.reserve_ammo = 96
			w.reload_time = 2.1
			w.spread_degrees = 0.9
			w.aim_spread_degrees = 0.12
			w.move_spread_penalty = 3.2
			w.bloom_per_shot = 1.1
			w.recoil = 1.0
			w.range_meters = 220.0
			w.sound = &"shot_dmr"
			w.sprite_color = Color(0.30, 0.36, 0.30)
			w.accent_color = Color(0.98, 0.86, 0.35)
		&"sniper":
			w.display_name = "Glaciar .50"
			w.short_name = "GLACIAR"
			w.category = "Sniper"
			w.fire_mode = WeaponData.FireMode.SEMI
			w.damage = 96.0
			w.fire_rate = 0.72
			w.magazine_size = 5
			w.reserve_ammo = 25
			w.reload_time = 3.1
			w.spread_degrees = 2.6
			w.aim_spread_degrees = 0.03
			w.move_spread_penalty = 6.0
			w.bloom_per_shot = 2.4
			w.recoil = 2.2
			w.range_meters = 260.0
			w.sound = &"shot_sniper"
			w.sprite_color = Color(0.22, 0.28, 0.36)
			w.accent_color = Color(0.55, 0.82, 1.0)
		&"pistol":
			w.display_name = "Semente P-9"
			w.short_name = "P-9"
			w.category = "Pistola"
			w.fire_mode = WeaponData.FireMode.SEMI
			w.damage = 24.0
			w.fire_rate = 5.4
			w.magazine_size = 15
			w.reserve_ammo = 90
			w.reload_time = 1.35
			w.spread_degrees = 1.9
			w.aim_spread_degrees = 0.55
			w.move_spread_penalty = 1.6
			w.bloom_per_shot = 0.7
			w.recoil = 0.6
			w.range_meters = 90.0
			w.sound = &"shot_pistol"
			w.sprite_color = Color(0.34, 0.34, 0.38)
			w.accent_color = Color(0.86, 0.86, 0.92)
		&"energy":
			w.display_name = "Prisma-3"
			w.short_name = "PRISMA"
			w.category = "Arma de energia"
			w.fire_mode = WeaponData.FireMode.BURST
			w.damage = 16.0
			w.fire_rate = 6.0
			w.burst_count = 3
			w.burst_delay = 0.055
			w.magazine_size = 24
			w.reserve_ammo = 144
			w.reload_time = 1.8
			w.spread_degrees = 1.1
			w.aim_spread_degrees = 0.2
			w.move_spread_penalty = 1.2
			w.bloom_per_shot = 0.2
			w.recoil = 0.25
			w.range_meters = 150.0
			w.sound = &"shot_energy"
			w.sprite_color = Color(0.34, 0.28, 0.52)
			w.accent_color = Color(0.72, 0.52, 1.0)
	w.model = WeaponModel.new()
	return w
