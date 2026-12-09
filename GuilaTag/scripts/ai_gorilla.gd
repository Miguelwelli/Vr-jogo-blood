extends Gorilla
class_name AIGorilla
## Simple AI: lava monkeys chase the nearest survivor, survivors flee from
## the nearest lava monkey and sometimes climb to high places.

var game = null  # Main, assigned on spawn (untyped to avoid cyclic classes)

var _think_timer: float = 0.0
var _waypoint: Vector3 = Vector3.ZERO
var _has_waypoint: bool = false
var _last_pos: Vector3 = Vector3.ZERO
var _stuck_timer: float = 0.0
var _noise_seed: float = 0.0


func _ready() -> void:
	super._ready()
	_noise_seed = randf() * 100.0


func _physics_process(delta: float) -> void:
	_think_timer -= delta
	if _think_timer <= 0.0:
		_think_timer = 0.12
		_think()
	_check_stuck(delta)
	super._physics_process(delta)


func _think() -> void:
	if game == null:
		return
	if game.round_state == "menu":
		_wander()
		return

	var gorillas: Array = game.get_gorillas()
	var nearest_lava: Gorilla = null
	var nearest_free: Gorilla = null
	var d_lava := INF
	var d_free := INF
	for g in gorillas:
		if g == self:
			continue
		var d := global_position.distance_squared_to(g.global_position)
		if g.is_infected and d < d_lava:
			d_lava = d
			nearest_lava = g
		elif not g.is_infected and d < d_free:
			d_free = d
			nearest_free = g

	var dir := Vector3.ZERO
	if is_infected:
		# Chase the closest survivor
		if nearest_free != null:
			dir = nearest_free.global_position - global_position
			dir.y = 0.0
			if dir.length() > 0.1:
				dir = dir.normalized()
				# A bit of wobble so chases feel organic
				var wobble := sin(Time.get_ticks_msec() / 1000.0 * 2.0 + _noise_seed) * 0.25
				dir = (dir + Vector3(wobble, 0.0, cos(_noise_seed)) * 0.3).normalized()
			# Jump when close to catch the target
			if global_position.distance_to(nearest_free.global_position) < 3.2 and is_on_floor():
				if randf() < 0.35:
					want_jump = true
	else:
		# Flee from the closest lava monkey
		if nearest_lava != null:
			var away := global_position - nearest_lava.global_position
			away.y = 0.0
			if away.length() > 0.01:
				away = away.normalized()
			if sqrt(d_lava) < 7.0:
				dir = away
				if is_on_floor() and randf() < 0.25:
					want_jump = true
			else:
				_wander()
				return
		else:
			dir = Vector3.ZERO

	_set_wish(dir)


func _wander() -> void:
	if not _has_waypoint or global_position.distance_to(_waypoint) < 2.0:
		if randf() < 0.3:
			_waypoint = game.get_random_high_point()
		else:
			var a := randf() * TAU
			_waypoint = game.clamp_to_map(global_position + Vector3(cos(a), 0.0, sin(a)) * 10.0)
		_has_waypoint = true
	var to_wp := _waypoint - global_position
	to_wp.y = 0.0
	if to_wp.length() > 0.5:
		_set_wish(to_wp.normalized())
	else:
		_set_wish(Vector3.ZERO)


func _set_wish(dir: Vector3) -> void:
	if dir.length() > 0.01:
		wish_dir = dir
		wish_strength = 1.0
	else:
		wish_dir = Vector3.ZERO
		wish_strength = 0.0


func _check_stuck(delta: float) -> void:
	_stuck_timer += delta
	if _stuck_timer >= 0.7:
		_stuck_timer = 0.0
		if wish_strength > 0.5 and global_position.distance_to(_last_pos) < 0.6:
			want_jump = true
			_has_waypoint = false
			# Sidestep to get unstuck
			var side := Vector3(-wish_dir.z, 0.0, wish_dir.x)
			wish_dir = (wish_dir + side * (1.0 if randf() < 0.5 else -1.0)).normalized()
		_last_pos = global_position
