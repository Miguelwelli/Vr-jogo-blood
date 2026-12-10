class_name WeaponModel
extends RefCounted
## WeaponModel — procedural low-poly firearm geometry.
##
## Each weapon is authored from boxes (receiver, barrel, stock, magazine, scope)
## and batched into one ArrayMesh. Because the mesh is centred on the grip the
## PlayerController can mount it straight on the hand bone (no sliding guns).


static func build_batch(data: WeaponData) -> MeshBatcher:
	var b := MeshBatcher.new()
	var body: Color = data.sprite_color
	var accent: Color = data.accent_color
	var dark := body.darkened(0.35)
	var steel := Color(0.22, 0.24, 0.27)
	var xform := Transform3D.IDENTITY
	match data.id:
		&"smg":
			_smg(b, xform, body, accent, dark, steel)
		&"shotgun":
			_shotgun(b, xform, body, accent, dark, steel)
		&"sniper":
			_sniper(b, xform, body, accent, dark, steel)
		&"pistol":
			_pistol(b, xform, body, accent, dark, steel)
		&"dmr":
			_dmr(b, xform, body, accent, dark, steel)
		&"energy":
			_energy(b, xform, body, accent, dark, steel)
		_:
			_rifle(b, xform, body, accent, dark, steel)
	return b


static func build_mesh(data: WeaponData) -> ArrayMesh:
	return build_batch(data).commit()


## Local authoring space: origin at the grip, forward = -Z (Godot forward).
static func _rifle(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.02, -0.25), Vector3(0.075, 0.10, 0.52), body)          # receiver
	b.add_box(x, Vector3(0, 0.10, -0.30), Vector3(0.055, 0.035, 0.42), dark)          # rail
	b.add_box(x, Vector3(0, 0.02, -0.62), Vector3(0.042, 0.042, 0.30), steel)         # barrel shroud
	b.add_box(x, Vector3(0, 0.02, -0.80), Vector3(0.032, 0.032, 0.10), dark)          # muzzle
	b.add_box(x, Vector3(0, -0.09, -0.20), Vector3(0.05, 0.16, 0.11), dark)           # magazine
	b.add_box(x, Vector3(0, -0.07, 0.02), Vector3(0.05, 0.14, 0.08), body)            # grip
	b.add_box(x, Vector3(0, 0.01, 0.10), Vector3(0.055, 0.08, 0.22), body)            # stock
	b.add_box(x, Vector3(0, 0.10, -0.24), Vector3(0.036, 0.036, 0.10), accent, accent) # sight
	b.add_box(x, Vector3(0, 0.02, -0.40), Vector3(0.02, 0.05, 0.14), accent, accent)


static func _smg(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.02, -0.14), Vector3(0.07, 0.09, 0.34), body)
	b.add_box(x, Vector3(0, 0.02, -0.36), Vector3(0.036, 0.036, 0.16), steel)
	b.add_box(x, Vector3(0, -0.10, -0.10), Vector3(0.042, 0.18, 0.07), dark)
	b.add_box(x, Vector3(0, -0.06, 0.02), Vector3(0.05, 0.12, 0.07), body)
	b.add_box(x, Vector3(0, 0.02, 0.06), Vector3(0.045, 0.045, 0.12), steel, steel)
	b.add_box(x, Vector3(0, 0.09, -0.12), Vector3(0.03, 0.03, 0.12), accent, accent)


static func _shotgun(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.02, -0.30), Vector3(0.08, 0.10, 0.60), body)
	b.add_box(x, Vector3(0, 0.06, -0.62), Vector3(0.07, 0.06, 0.55), steel)
	b.add_box(x, Vector3(0, -0.03, -0.58), Vector3(0.05, 0.05, 0.40), dark)   # pump
	b.add_box(x, Vector3(0, -0.08, -0.02), Vector3(0.05, 0.14, 0.08), body)   # grip
	b.add_box(x, Vector3(0, 0.01, 0.14), Vector3(0.06, 0.10, 0.26), body)     # stock
	b.add_box(x, Vector3(0, 0.10, -0.02), Vector3(0.04, 0.03, 0.10), accent, accent)


static func _sniper(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.02, -0.28), Vector3(0.07, 0.10, 0.62), body)
	b.add_box(x, Vector3(0, 0.02, -0.80), Vector3(0.032, 0.032, 0.46), steel)
	b.add_box(x, Vector3(0, 0.13, -0.28), Vector3(0.05, 0.05, 0.30), dark)    # scope
	b.add_box(x, Vector3(0, 0.13, -0.44), Vector3(0.04, 0.04, 0.06), accent, accent)
	b.add_box(x, Vector3(0, -0.10, -0.18), Vector3(0.05, 0.16, 0.10), dark)
	b.add_box(x, Vector3(0, -0.07, 0.04), Vector3(0.05, 0.14, 0.08), body)
	b.add_box(x, Vector3(0, 0.01, 0.16), Vector3(0.06, 0.11, 0.26), body)
	b.add_box(x, Vector3(0, 0.02, -1.02), Vector3(0.05, 0.05, 0.08), dark, dark)


static func _pistol(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.05, -0.16), Vector3(0.06, 0.09, 0.30), body)
	b.add_box(x, Vector3(0, 0.02, -0.30), Vector3(0.035, 0.035, 0.10), steel)
	b.add_box(x, Vector3(0, -0.06, -0.06), Vector3(0.05, 0.16, 0.08), dark)
	b.add_box(x, Vector3(0, 0.10, -0.16), Vector3(0.03, 0.02, 0.10), accent, accent)


static func _dmr(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.02, -0.30), Vector3(0.075, 0.10, 0.60), body)
	b.add_box(x, Vector3(0, 0.02, -0.70), Vector3(0.036, 0.036, 0.34), steel)
	b.add_box(x, Vector3(0, 0.11, -0.24), Vector3(0.04, 0.03, 0.16), accent, accent)
	b.add_box(x, Vector3(0, -0.10, -0.16), Vector3(0.05, 0.18, 0.10), dark)
	b.add_box(x, Vector3(0, -0.07, 0.02), Vector3(0.05, 0.14, 0.08), body)
	b.add_box(x, Vector3(0, 0.01, 0.14), Vector3(0.06, 0.09, 0.24), body)
	b.add_box(x, Vector3(0, 0.10, -0.30), Vector3(0.05, 0.05, 0.22), dark, dark)


static func _energy(b: MeshBatcher, x: Transform3D, body: Color, accent: Color, dark: Color, steel: Color) -> void:
	b.add_box(x, Vector3(0, 0.02, -0.28), Vector3(0.09, 0.12, 0.55), body)
	b.add_box(x, Vector3(0, 0.02, -0.60), Vector3(0.07, 0.09, 0.22), dark)
	b.add_cylinder(x, Vector3(0, 0.02, -0.74), 0.035, 0.05, 0.12, 6, accent, accent)
	b.add_box(x, Vector3(0, 0.02, -0.10), Vector3(0.10, 0.05, 0.16), accent, accent)
	b.add_box(x, Vector3(0, -0.10, -0.16), Vector3(0.05, 0.15, 0.10), dark)
	b.add_box(x, Vector3(0, -0.07, 0.02), Vector3(0.05, 0.14, 0.08), body)
	b.add_box(x, Vector3(0, 0.02, 0.12), Vector3(0.07, 0.10, 0.20), body)


## Muzzle position in weapon-local space (used for flash + tracer origin).
static func muzzle_offset(data: WeaponData) -> Vector3:
	match data.id:
		&"smg":
			return Vector3(0, 0.02, -0.46)
		&"shotgun":
			return Vector3(0, 0.06, -0.92)
		&"sniper":
			return Vector3(0, 0.02, -1.06)
		&"pistol":
			return Vector3(0, 0.02, -0.37)
		&"energy":
			return Vector3(0, 0.02, -0.82)
		_:
			return Vector3(0, 0.02, -0.88)
