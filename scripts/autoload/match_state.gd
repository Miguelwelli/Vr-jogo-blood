extends Node
## MatchState — sandbox progression, player vitals and storm ring.
##
## The sandbox starts with the player inside a shrinking safe zone (the storm
## gives the sandbox a sense of purpose without a full BR match). Targets
## eliminated and structures built drive a small challenge list.

signal health_changed(current: float, maximum: float)
signal shield_changed(current: float, maximum: float)
signal storm_changed(inside: bool, phase: int)
signal target_destroyed(count: int)
signal structure_built(count: int)
signal eliminated

const MAX_HEALTH := 100.0
const MAX_SHIELD := 50.0

var health := MAX_HEALTH
var shield := MAX_SHIELD
var alive := true
var storm_enabled := true
var storm_phase := 0
var storm_radius := 185.0
var storm_damage := 2.0
var inside_storm := false
var targets_destroyed := 0
var structures_built := 0

var _phase_timer := 0.0
var _damage_accum := 0.0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS


func reset() -> void:
	health = MAX_HEALTH
	shield = MAX_SHIELD
	alive = true
	storm_phase = 0
	storm_radius = 185.0
	storm_damage = 2.0
	inside_storm = false
	targets_destroyed = 0
	structures_built = 0
	_phase_timer = 0.0
	_damage_accum = 0.0
	health_changed.emit(health, MAX_HEALTH)
	shield_changed.emit(shield, MAX_SHIELD)


func _process(delta: float) -> void:
	if not alive:
		return
	_phase_timer += delta
	if storm_enabled and _phase_timer >= 22.0 and storm_phase < 4:
		_phase_timer = 0.0
		storm_phase += 1
		storm_radius = maxf(storm_radius * 0.82, 55.0)
		storm_damage += 1.5
		storm_changed.emit(inside_storm, storm_phase)
	if inside_storm:
		_damage_accum += delta
		if _damage_accum >= 0.5:
			_damage_accum = 0.0
			take_damage(storm_damage * 0.5, false)


func set_storm_inside(inside: bool) -> void:
	if inside == inside_storm:
		return
	inside_storm = inside
	storm_changed.emit(inside_storm, storm_phase)


func take_damage(amount: float, from_hit: bool = true) -> void:
	if not alive or amount <= 0.0:
		return
	var remaining := amount
	if shield > 0.0:
		var absorbed := minf(shield, remaining)
		shield -= absorbed
		remaining -= absorbed
		shield_changed.emit(shield, MAX_SHIELD)
	if remaining > 0.0:
		health = maxf(0.0, health - remaining)
		health_changed.emit(health, MAX_HEALTH)
	if from_hit:
		Haptics.vibrate(55, 0.7)
	if health <= 0.0:
		alive = false
		eliminated.emit()


func heal(amount: float) -> void:
	health = minf(MAX_HEALTH, health + amount)
	health_changed.emit(health, MAX_HEALTH)


func add_shield(amount: float) -> void:
	shield = minf(MAX_SHIELD, shield + amount)
	shield_changed.emit(shield, MAX_SHIELD)


func register_target_destroyed() -> void:
	targets_destroyed += 1
	target_destroyed.emit(targets_destroyed)


func register_structure() -> void:
	structures_built += 1
	structure_built.emit(structures_built)
