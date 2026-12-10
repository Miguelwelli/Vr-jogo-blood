class_name LowPolyMesh
extends RefCounted
## LowPolyMesh — procedural mesh toolkit (flat-shaded, vertex colour driven).
##
## The whole world is built from a handful of small, flat-shaded ArrayMeshes so
## the project ships without any imported 3D model, keeps draw calls low and
## allows colour variation without extra materials (vertex colours).


## Builds an ArrayMesh from explicit arrays.
static func from_arrays(vertices: PackedVector3Array, normals: PackedVector3Array, colors: PackedColorArray, uvs: PackedVector2Array, indices: PackedInt32Array) -> ArrayMesh:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh


## Appends one flat-shaded triangle (vertices in counter-clockwise order).
static func push_tri(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, a: Vector3, b: Vector3, cpos: Vector3, color: Color, uvs: Array = [Vector2(0, 0), Vector2(1, 0), Vector2(0.5, 1)] ) -> void:
	var base := v.size()
	var normal := (b - a).cross(cpos - a)
	if normal.length_squared() < 0.0000001:
		normal = Vector3.UP
	else:
		normal = normal.normalized()
	v.append(a)
	v.append(b)
	v.append(cpos)
	n.append(normal)
	n.append(normal)
	n.append(normal)
	c.append(color)
	c.append(color)
	c.append(color)
	uv.append(uvs[0])
	uv.append(uvs[1])
	uv.append(uvs[2])
	idx.append(base)
	idx.append(base + 1)
	idx.append(base + 2)


## Appends a flat-shaded quad (a,b,c,d counter-clockwise seen from outside).
static func push_quad(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, a: Vector3, b: Vector3, cpos: Vector3, d: Vector3, color: Color, uv_scale: Vector2 = Vector2.ONE) -> void:
	var base := v.size()
	var normal := (b - a).cross(d - a)
	if normal.length_squared() < 0.0000001:
		normal = (cpos - a).cross(b - a)
	if normal.length_squared() < 0.0000001:
		normal = Vector3.UP
	else:
		normal = normal.normalized()
	v.append(a)
	v.append(b)
	v.append(cpos)
	v.append(d)
	for i in 4:
		n.append(normal)
		c.append(color)
	uv.append(Vector2(0, 0))
	uv.append(Vector2(uv_scale.x, 0))
	uv.append(Vector2(uv_scale.x, uv_scale.y))
	uv.append(Vector2(0, uv_scale.y))
	idx.append(base)
	idx.append(base + 1)
	idx.append(base + 2)
	idx.append(base)
	idx.append(base + 2)
	idx.append(base + 3)


## Box helper. `sides_mask` allows skipping hidden faces (bit 0..5 = +X,-X,+Y,-Y,+Z,-Z).
static func push_box(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, center: Vector3, size: Vector3, color: Color, top_color: Color = Color(0, 0, 0, 0), sides_mask: int = 63) -> void:
	var h := size * 0.5
	var top_c := top_color if top_color.a > 0.0 else color
	var p := [
		center + Vector3(-h.x, -h.y, -h.z),
		center + Vector3(h.x, -h.y, -h.z),
		center + Vector3(h.x, -h.y, h.z),
		center + Vector3(-h.x, -h.y, h.z),
		center + Vector3(-h.x, h.y, -h.z),
		center + Vector3(h.x, h.y, -h.z),
		center + Vector3(h.x, h.y, h.z),
		center + Vector3(-h.x, h.y, h.z),
	]
	if sides_mask & 1: # +X
		push_quad(v, n, c, uv, idx, p[1], p[5], p[6], p[2], color)
	if sides_mask & 2: # -X
		push_quad(v, n, c, uv, idx, p[0], p[3], p[7], p[4], color)
	if sides_mask & 4: # +Y
		push_quad(v, n, c, uv, idx, p[4], p[7], p[6], p[5], top_c)
	if sides_mask & 8: # -Y
		push_quad(v, n, c, uv, idx, p[0], p[1], p[2], p[3], color.darkened(0.35))
	if sides_mask & 16: # +Z
		push_quad(v, n, c, uv, idx, p[3], p[2], p[6], p[7], color)
	if sides_mask & 32: # -Z
		push_quad(v, n, c, uv, idx, p[0], p[4], p[5], p[1], color)


## Cylinder helper aligned to +Y, flat shaded.
static func push_cylinder(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, center: Vector3, radius_bottom: float, radius_top: float, height: float, segments: int, color: Color, color_top: Color = Color(0, 0, 0, 0)) -> void:
	var top_c := color_top if color_top.a > 0.0 else color
	var bottom := center - Vector3(0, height * 0.5, 0)
	var top := center + Vector3(0, height * 0.5, 0)
	for i in segments:
		var a0 := TAU * float(i) / segments
		var a1 := TAU * float(i + 1) / segments
		var b0 := bottom + Vector3(cos(a0) * radius_bottom, 0, -sin(a0) * radius_bottom)
		var b1 := bottom + Vector3(cos(a1) * radius_bottom, 0, -sin(a1) * radius_bottom)
		var t0 := top + Vector3(cos(a0) * radius_top, 0, -sin(a0) * radius_top)
		var t1 := top + Vector3(cos(a1) * radius_top, 0, -sin(a1) * radius_top)
		push_quad(v, n, c, uv, idx, b0, b1, t1, t0, color)
		# Top cap fan
		push_tri(v, n, c, uv, idx, top, t0, t1, top_c, [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1)])
		# Bottom cap fan (facing down)
		push_tri(v, n, c, uv, idx, bottom, b1, b0, color.darkened(0.3), [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1)])


## Icosahedron-ish faceted sphere used for rocks, bushes and characters' heads.
static func push_icosphere(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, center: Vector3, radius: float, color: Color, roughness: float = 0.0) -> void:
	var t := (1.0 + sqrt(5.0)) * 0.5
	var verts := [
		Vector3(-1, t, 0), Vector3(1, t, 0), Vector3(-1, -t, 0), Vector3(1, -t, 0),
		Vector3(0, -1, t), Vector3(0, 1, t), Vector3(0, -1, -t), Vector3(0, 1, -t),
		Vector3(t, 0, -1), Vector3(t, 0, 1), Vector3(-t, 0, -1), Vector3(-t, 0, 1),
	]
	for i in verts.size():
		var vv: Vector3 = verts[i]
		vv = vv.normalized()
		if roughness > 0.0:
			vv = vv.normalized() * (1.0 + sin(float(i) * 12.9898) * roughness)
		verts[i] = vv
	var faces := [
		[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
		[1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
		[3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
		[4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
	]
	for f in faces:
		var a: Vector3 = center + verts[f[0]] * radius
		var b: Vector3 = center + verts[f[1]] * radius
		var d: Vector3 = center + verts[f[2]] * radius
		push_tri(v, n, c, uv, idx, a, b, d, color)


## Dragon/leaf-like fan: a few triangles fanned out (palm leaves, shrubs, grass).
static func push_leaf_fan(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, origin: Vector3, direction: Vector3, length: float, width: float, color: Color) -> void:
	var side := direction.cross(Vector3.UP).normalized()
	if side.length_squared() < 0.01:
		side = Vector3.RIGHT
	var mid := origin + direction * length * 0.55
	var tip := origin + direction * length
	push_tri(v, n, c, uv, idx, origin, mid + side * width, tip, color, [Vector2(0, 0), Vector2(1, 0), Vector2(0.5, 1)])
	push_tri(v, n, c, uv, idx, origin, tip, mid - side * width, color, [Vector2(0, 0), Vector2(1, 0), Vector2(0.5, 1)])
	push_tri(v, n, c, uv, idx, origin, mid - side * width, mid + side * width, color.lightened(0.08), [Vector2(0, 0), Vector2(1, 0), Vector2(0.5, 1)])


## Convenience: creates the flat-coloured material shared across the world.
static func flat_material(vertex_color: bool = true) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = vertex_color
	mat.vertex_color_is_srgb = true
	mat.roughness = 0.92
	mat.metallic = 0.0
	mat.specular_mode = BaseMaterial3D.SPECULAR_DISABLED
	if DisplayServer.is_touchscreen_available():
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	return mat
