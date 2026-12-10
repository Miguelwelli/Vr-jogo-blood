class_name MeshBatcher
extends RefCounted
## MeshBatcher — merges many small procedural pieces into few ArrayMeshes.
##
## Used by the town builder and the structure library: dozens of boxes/planes
## collapse into one surface with vertex colours, so a whole village is 1-2 draw
## calls and buildings stay cheap on a mobile GPU.

var vertices := PackedVector3Array()
var normals := PackedVector3Array()
var colors := PackedColorArray()
var uvs := PackedVector2Array()
var indices := PackedInt32Array()


func clear() -> void:
	vertices.clear()
	normals.clear()
	colors.clear()
	uvs.clear()
	indices.clear()


func is_empty() -> bool:
	return vertices.is_empty()


## Axis-aligned box placed at a world-space transform.
func add_box(xform: Transform3D, center: Vector3, size: Vector3, color: Color, top_color: Color = Color(0, 0, 0, 0)) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	LowPolyMesh.push_box(v, n, c, uv, idx, center, size, color, top_color)
	_append_transformed(v, n, c, uv, idx, xform)


## Quad (floor / wall panel) at a world transform.
func add_quad(xform: Transform3D, a: Vector3, b: Vector3, cpos: Vector3, d: Vector3, color: Color) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	LowPolyMesh.push_quad(v, n, c, uv, idx, a, b, cpos, d, color)
	_append_transformed(v, n, c, uv, idx, xform)


func add_tri(xform: Transform3D, a: Vector3, b: Vector3, cpos: Vector3, color: Color) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	LowPolyMesh.push_tri(v, n, c, uv, idx, a, b, cpos, color)
	_append_transformed(v, n, c, uv, idx, xform)


func add_cylinder(xform: Transform3D, center: Vector3, r_bottom: float, r_top: float, height: float, segments: int, color: Color, top_color: Color = Color(0, 0, 0, 0)) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	LowPolyMesh.push_cylinder(v, n, c, uv, idx, center, r_bottom, r_top, height, segments, color, top_color)
	_append_transformed(v, n, c, uv, idx, xform)


func add_icosphere(xform: Transform3D, center: Vector3, radius: float, color: Color, roughness: float = 0.0) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	LowPolyMesh.push_icosphere(v, n, c, uv, idx, center, radius, color, roughness)
	_append_transformed(v, n, c, uv, idx, xform)


## Appends another mesh (already in local space) under a transform.
func add_mesh(mesh: Mesh, xform: Transform3D, tint: Color = Color(1, 1, 1, 1)) -> void:
	if mesh == null or mesh.get_surface_count() == 0:
		return
	var arrays := mesh.surface_get_arrays(0)
	var v: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var n: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var c: PackedColorArray = arrays[Mesh.ARRAY_COLOR]
	var uv: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
	var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
	if c.size() != v.size():
		c.resize(v.size())
		c.fill(tint)
	elif tint != Color(1, 1, 1, 1):
		for i in c.size():
			c[i] = Color(c[i].r * tint.r, c[i].g * tint.g, c[i].b * tint.b, c[i].a)
	_append_transformed(v, n, c, uv, idx, xform)


func _append_transformed(v: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, uv: PackedVector2Array, idx: PackedInt32Array, xform: Transform3D) -> void:
	var base := vertices.size()
	var basis := xform.basis
	var origin := xform.origin
	for i in v.size():
		vertices.append(basis * v[i] + origin)
		normals.append((basis * n[i]).normalized())
		colors.append(c[i])
		if uv.size() == v.size():
			uvs.append(uv[i])
		else:
			uvs.append(Vector2.ZERO)
	for i in idx.size():
		indices.append(idx[i] + base)


func commit() -> ArrayMesh:
	if is_empty():
		return null
	var mesh := LowPolyMesh.from_arrays(vertices, normals, colors, uvs, indices)
	return mesh


## Commits onto an existing MeshInstance3D (creating the mesh if needed).
func commit_into(instance: MeshInstance3D) -> void:
	var mesh := commit()
	if mesh != null:
		instance.mesh = mesh
