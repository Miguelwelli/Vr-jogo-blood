class_name WeaponData
extends Resource
## WeaponData — data-driven weapon definition.
##
## All 7 sandbox weapons are instances of this resource; the WeaponDatabase
## builds them in code so the project has no binary resources to maintain.
## Fire modes are implemented in weapon_holder.gd, stats live here.

enum FireMode { AUTO, SEMI, BURST, PUMP, BEAM }

@export var id: StringName = &""
@export var display_name := "Arma"
@export var short_name := "GUN"
@export var category := "Rifle"
@export var fire_mode: FireMode = FireMode.AUTO
@export var damage := 20.0
@export var headshot_multiplier := 2.0
@export var pellets := 1
@export var fire_rate := 8.0
@export var burst_count := 3
@export var burst_delay := 0.07
@export var magazine_size := 30
@export var reserve_ammo := 180
@export var reload_time := 1.7
@export var spread_degrees := 1.6
@export var aim_spread_degrees := 0.45
@export var move_spread_penalty := 2.4
@export var bloom_per_shot := 0.5
@export var recoil := 0.7
@export var projectile_speed := 0.0 ## 0 = hitscan
@export var range_meters := 180.0
@export var auto_reload := true
@export var sprite_color := Color(0.30, 0.34, 0.40)
@export var accent_color := Color(0.95, 0.62, 0.20)
@export var sound := &"shot_ar"
var model: WeaponModel = null


func fire_interval() -> float:
	return 1.0 / maxf(fire_rate, 0.05)


func is_automatic() -> bool:
	return fire_mode == FireMode.AUTO or fire_mode == FireMode.BEAM
