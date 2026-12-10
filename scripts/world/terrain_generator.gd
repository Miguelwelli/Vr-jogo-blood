class_name TerrainGenerator
extends StaticBody3D
## TerrainGenerator — hills, valleys, highlands and a beach ring.
##
## Produces a chunked, flat-shaded height-map mesh with vertex colours that
## contain noise detail (so the whole terrain uses ONE material and no
## texture). The same `sample_height` function is the single source of truth
## for placing props and the player, so gameplay and visuals can never
## disagree. Pure mesh + trimesh collision, nothing per-frame.

const CHUNK_SEGMENTS := 34

@export var map_size := 420.0
@export var resolution := 136
@export var max_height := 15.0
@export var water_level := 0.9
@export var seed_value := 202603
@export var add_collision := true

## Primary colours used by the terrain and sampled by the prop scatterer.
const COLOR_GRASS_A := Color(0.36, 0.58, 0.26)
const COLOR_GRASS_B := Color(0.46, 0.66, 0.29)
const COLOR_GRASS_HILL := Color(0.58, 0.62, 0.32)
const COLOR_SAND := Color(0.86, 0.77, 0.54)
const COLOR_ROCK := Color(0.45, 0.45, 0.42)
const COLOR_SNOW := Color(0.80, 0.85, 0.84)

var heights: PackedFloat32Array = []
var colors: PackedColorArray = []

var _noise_large := FastNoiseLite.new()
var _noise_medium := FastNoiseLite.new()
var _noise_detail := FastNoiseLite.new()
var _step := 1.0
var _half := 0.0
var _mat: StandardMaterial3D
var _meshes: Array[ArrayMesh] = []

## Flattened areas (towns / arena plateaus). Each entry: {pos:Vector2, radius:float, height:float, blend:float}
var _flats: Array[Dictionary] = []


func _ready() -> void:
	_setup_noise()
	_step = map_size / float(resolution - 1)
	_half = map_size * 0.5
	_mat = LowPolyMesh.flat_material()
	_build_heightfield()
	_build_mesh()
	if add_collision:
		_build_collision()


func _setup_noise() -> void:
	_noise_large.seed = seed_value
	_noise_large.frequency = 0.0042
	_noise_large.fractal_octaves = 3
	_noise_medium.seed = seed_value + 11
	_noise_medium.frequency = 0.013
	_noise_medium.fractal_octaves = 3
	_noise_detail.seed = seed_value + 29
	_noise_detail.frequency = 0.052
	_noise_detail.fractal_octaves = 2


## Registers plateaus (used by the town builder and the spawn area).
func add_flat_area(world_pos: Vector2, radius: float, height: float, blend: float = 18.0) -> void:
	_flats.append({"pos": world_pos, "radius": radius, "height": height, "blend": blend})


## Re-samples + rebuilds the whole heightfield and collision after flats change.
func rebuild() -> void:
	_build_heightfield()
	for child in get_children():
		if child is MeshInstance3D or child is StaticBody3D:
			## remove_child first so the node names are free immediately for the
			## rebuilt chunks (queue_free alone would keep them reserved a frame).
			remove_child(child)
			child.queue_free()
	_meshes.clear()
	_build_mesh()
	if add_collision:
		_build_collision()


## Single source of truth for terrain height anywhere in the world.
func sample_height(x: float, z: float) -> float:
	var h := 0.0
	var large := _noise_large.get_noise_2d(x, z)
	var medium := _noise_medium.get_noise_2d(x, z)
	var detail := _noise_detail.get_noise_2d(x, z)
	## Base rolling hills shaped by a ridge-like curve for readable silhouettes.
	h += large * max_height
	h += medium * 3.4
	h += detail * 0.55
	h += 3.2 * pow(clampf(1.0 - absf(large) * 1.6, 0.0, 1.0), 2.0)
	## Outer rim: raised highlands feel like a natural arena boundary.
	var d := Vector2(x, z).length()
	var rim_start := map_size * 0.30
	var rim_end := map_size * 0.5
	if d > rim_start:
		var t := clampf((d - rim_start) / (rim_end - rim_start), 0.0, 1.0)
		h += pow(t, 2.2) * 26.0
		h += medium * t * 4.0
	## Beach: low ring outside the rim so the map reads as an island.
	if d > rim_end * 0.94:
		h = lerpf(h, -2.2, clampf((d - rim_end * 0.94) / (rim_end * 0.12), 0.0, 1.0))
	## Flatten for towns.
	for flat in _flats:
		var p: Vector2 = flat["pos"]
		var dist := Vector2(x, z).distance_to(p)
		var r: float = flat["radius"]
		var blend: float = flat["blend"]
		if dist < r + blend:
			var t := clampf((r + blend - dist) / blend, 0.0, 1.0)
			h = lerpf(h, flat["height"], t * t * (3.0 - 2.0 * t))
	return h


func sample_height_world(world_pos: Vector3) -> float:
	return sample_height(world_pos.x, world_pos.z)


func sample_normal(x: float, z: float) -> Vector3:
	var e := 0.9
	var hl := sample_height(x - e, z)
	var hr := sample_height(x + e, z)
	var hd := sample_height(x, z - e)
	var hu := sample_height(x, z + e)
	return Vector3(hl - hr, 2.0 * e, hd - hu).normalized()


func is_water(x: float, z: float) -> bool:
	return sample_height(x, z) < water_level


func _build_heightfield() -> void:
	var count := resolution * resolution
	heights.resize(count)
	colors.resize(count)
	for z in resolution:
		for x in resolution:
			var wx := -_half + x * _step
			var wz := -_half + z * _step
			var h := sample_height(wx, wz)
			var idx := z * resolution + x
			heights[idx] = h
			colors[idx] = _color_for(h, wx, wz)


func _color_for(h: float, wx: float, wz: float) -> Color:
	var c := COLOR_GRASS_A.lerp(COLOR_GRASS_B, clampf(_noise_medium.get_noise_2d(wx * 2.0, wz * 2.0) * 0.5 + 0.5, 0.0, 1.0))
	if h > max_height * 0.62:
		c = c.lerp(COLOR_GRASS_HILL, clampf((h - max_height * 0.62) / (max_height * 0.35), 0.0, 1.0))
	if h > max_height * 1.28:
		c = c.lerp(COLOR_ROCK, clampf((h - max_height * 1.28) / 9.0, 0.0, 1.0))
	if h > max_height * 1.8:
		c = c.lerp(COLOR_SNOW, clampf((h - max_height * 1.8) / 9.0, 0.0, 1.0))
	if h < water_level + 1.4:
		c = c.lerp(COLOR_SAND, clampf((water_level + 1.4 - h) / 1.9, 0.0, 1.0))
	## Subtle per-vertex variation keeps the flat lighting from banding.
	var jitter := _noise_detail.get_noise_2d(wx * 6.0, wz * 6.0) * 0.045
	return Color(c.r + jitter, c.g + jitter, c.b + jitter)


func _build_mesh() -> void:
	var quads := resolution - 1
	var per_chunk := CHUNK_SEGMENTS
	var chunk_count := int(ceil(float(quads) / per_chunk))
	_meshes.clear()
	for cz in chunk_count:
		for cx in chunk_count:
			var v := PackedVector3Array()
			var n := PackedVector3Array()
			var c := PackedColorArray()
			var uv := PackedVector2Array()
			var idx := PackedInt32Array()
			var x0 := cx * per_chunk
			var z0 := cz * per_chunk
			var x1 := mini(x0 + per_chunk, quads)
			var z1 := mini(z0 + per_chunk, quads)
			## Make chunk borders share vertices by extending one cell and only
			## emitting the owned cells; a one-vertex overlap keeps cracks away.
			var x_end := mini(x1 + 1, resolution)
			var z_end := mini(z1 + 1, resolution)
			var local_index := {}
			for z in range(z0, z_end):
				for x in range(x0, x_end):
					local_index[Vector2i(x, z)] = v.size()
					var wx := -_half + x * _step
					var wz := -_half + z * _step
					v.append(Vector3(wx, heights[z * resolution + x], wz))
					c.append(colors[z * resolution + x])
					uv.append(Vector2(wx, wz) * 0.08)
					n.append(Vector3.UP)
			for z in range(z0, z1):
				for x in range(x0, x1):
					var i00: int = local_index[Vector2i(x, z)]
					var i10: int = local_index[Vector2i(x + 1, z)]
					var i01: int = local_index[Vector2i(x, z + 1)]
					var i11: int = local_index[Vector2i(x + 1, z + 1)]
					## Split quads along a diagonal chosen for the flatter result.
					var h00 := v[i00].y
					var h10 := v[i10].y
					var h01 := v[i01].y
					var h11 := v[i11].y
					if absf(h00 - h11) <= absf(h10 - h01):
						_add_tri(v, n, c, idx, i00, i01, i11)
						_add_tri(v, n, c, idx, i00, i11, i10)
					else:
						_add_tri(v, n, c, idx, i00, i01, i10)
						_add_tri(v, n, c, idx, i10, i01, i11)
			if idx.is_empty():
				continue
			var arrays := []
			arrays.resize(Mesh.ARRAY_MAX)
			arrays[Mesh.ARRAY_VERTEX] = v
			arrays[Mesh.ARRAY_NORMAL] = n
			arrays[Mesh.ARRAY_COLOR] = c
			arrays[Mesh.ARRAY_TEX_UV] = uv
			arrays[Mesh.ARRAY_INDEX] = idx
			var mesh := ArrayMesh.new()
			mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
			var mi := MeshInstance3D.new()
			mi.name = "Chunk_%d_%d" % [cx, cz]
			mi.mesh = mesh
			mi.material_override = _mat
			mi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
			add_child(mi)
			_meshes.append(mesh)


func _add_tri(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, idx: PackedInt32Array, a: int, b: int, d: int) -> void:
	## Smooth normals are fine for terrain (keeps low-poly silhouette without
	## faceted noise); the colour variation supplies the stylisation.
	var normal := (v[b] - v[a]).cross(v[d] - v[a]).normalized()
	if normal.y < 0.0:
		normal = -normal
		var tmp := b
		b = d
		d = tmp
	n[a] = (n[a] + normal).normalized()
	n[b] = (n[b] + normal).normalized()
	n[d] = (n[d] + normal).normalized()
	idx.append(a)
	idx.append(b)
	idx.append(d)


func _build_collision() -> void:
	## Collision is generated from the heightfield itself (not from the render
	## mesh) so it is identical to the visual surface on every renderer - and it
	## works in headless/test runs where the mesh resource has no GPU surfaces.
	var body := StaticBody3D.new()
	body.name = "TerrainBody"
	body.collision_layer = 1
	body.collision_mask = 0
	var shape := ConcavePolygonShape3D.new()
	var faces := PackedVector3Array()
	var quads := resolution - 1
	faces.resize(quads * quads * 6)
	var write := 0
	for z in quads:
		for x in quads:
			var i00 := z * resolution + x
			var i10 := z * resolution + x + 1
			var i01 := (z + 1) * resolution + x
			var i11 := (z + 1) * resolution + x + 1
			var p00 := Vector3(-_half + x * _step, heights[i00], -_half + z * _step)
			var p10 := Vector3(-_half + (x + 1) * _step, heights[i10], -_half + z * _step)
			var p01 := Vector3(-_half + x * _step, heights[i01], -_half + (z + 1) * _step)
			var p11 := Vector3(-_half + (x + 1) * _step, heights[i11], -_half + (z + 1) * _step)
			if absf(heights[i00] - heights[i11]) <= absf(heights[i10] - heights[i01]):
				faces[write] = p00
				faces[write + 1] = p01
				faces[write + 2] = p11
				faces[write + 3] = p00
				faces[write + 4] = p11
				faces[write + 5] = p10
			else:
				faces[write] = p00
				faces[write + 1] = p01
				faces[write + 2] = p10
				faces[write + 3] = p10
				faces[write + 4] = p01
				faces[write + 5] = p11
			write += 6
	shape.set_faces(faces)
	## Double-sided so the island is solid from below too (spectators/falling).
	shape.backface_collision = true
	var col := CollisionShape3D.new()
	col.name = "TerrainCollision"
	col.shape = shape
	body.add_child(col)
	add_child(body)


func apply_material(mat: StandardMaterial3D) -> void:
	_mat = mat
	for mesh in _meshes:
		mesh.surface_set_material(0, mat)


func get_material() -> StandardMaterial3D:
	return _mat


## Highest point around a position (used to place props without intersections).
func highest_in_radius(center: Vector3, radius: float) -> float:
	var best := sample_height(center.x, center.z)
	for i in 8:
		var a := TAU * float(i) / 8.0
		best = maxf(best, sample_height(center.x + cos(a) * radius, center.z + sin(a) * radius))
	return best


func slope_at(x: float, z: float) -> float:
	return sample_normal(x, z).y
