class_name BuildingGrid
extends RefCounted
## BuildingGrid — occupancy + snap helpers for the modular construction system.
##
## Cells are 2 m cubes. A cell key is Vector3i(x, level, z) where x/z are grid
## coordinates (world / 2, floored) and level is height / 2. Pieces occupy one
## cell; the system also stores which type/rotation sits in the cell so editing
## (replace/remove) is O(1).

const CELL_SIZE := 2.0

var occupancy: Dictionary = {}       ## Vector3i -> BuiltStructure
var supports: Dictionary = {}        ## Vector3i -> BuiltStructure that can support at that cell
var counts: Dictionary = {}          ## type -> int
var _next_id := 1


static func world_to_cell(world_pos: Vector3) -> Vector3i:
	return Vector3i(
		int(floor(world_pos.x / CELL_SIZE)),
		int(floor(world_pos.y / CELL_SIZE)),
		int(floor(world_pos.z / CELL_SIZE))
	)


static func cell_to_world(cell: Vector3i) -> Vector3:
	return Vector3(cell.x * CELL_SIZE, cell.y * CELL_SIZE, cell.z * CELL_SIZE)


static func cell_to_world_center(cell: Vector3i) -> Vector3:
	return Vector3(
		cell.x * CELL_SIZE + CELL_SIZE * 0.5,
		cell.y * CELL_SIZE + CELL_SIZE * 0.5,
		cell.z * CELL_SIZE + CELL_SIZE * 0.5
	)


func register(structure: BuiltStructure) -> void:
	occupancy[structure.cell] = structure
	if structure.rot % 2 == 0:
		## At 0/180 the piece's +Z edge is at the cell's +Z boundary, which is the
		## neighbouring cell's -Z edge. Register support for that neighbour too.
		pass
	counts[structure.structure_type] = counts.get(structure.structure_type, 0) + 1


func unregister(structure: BuiltStructure) -> void:
	occupancy.erase(structure.cell)
	counts[structure.structure_type] = maxi(0, counts.get(structure.structure_type, 0) - 1)


func is_occupied(cell: Vector3i) -> bool:
	return occupancy.has(cell)


func get_at(cell: Vector3i) -> BuiltStructure:
	return occupancy.get(cell)


func clear() -> void:
	occupancy.clear()
	counts.clear()


func next_id() -> int:
	_next_id += 1
	return _next_id


func total_count() -> int:
	return occupancy.size()


## True when the cell above/below shares an edge that a new piece can attach to
## (structural rule: every piece must be supported by the ground or a piece).
func has_neighbour(cell: Vector3i) -> bool:
	var offsets := [
		Vector3i(1, 0, 0), Vector3i(-1, 0, 0), Vector3i(0, 0, 1), Vector3i(0, 0, -1),
		Vector3i(0, 1, 0), Vector3i(0, -1, 0),
	]
	for o in offsets:
		if occupancy.has(cell + o):
			return true
	return false


func neighbour_types(cell: Vector3i) -> Array[int]:
	var result: Array[int] = []
	var offsets := [
		Vector3i(1, 0, 0), Vector3i(-1, 0, 0), Vector3i(0, 0, 1), Vector3i(0, 0, -1),
		Vector3i(0, 1, 0), Vector3i(0, -1, 0),
	]
	for o in offsets:
		var s: BuiltStructure = occupancy.get(cell + o)
		if s != null:
			result.append(s.structure_type)
	return result
