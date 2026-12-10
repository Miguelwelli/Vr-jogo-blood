class_name WeaponInventory
extends Node
## WeaponInventory — five-slot loadout (Fortnite-style hotbar).
##
## The sandbox starts with slot 1..5 pre-filled with the primary weapons so the
## player can immediately compare behaviour; slot switching feeds WeaponHolder.
## Slots are int indices 0..4; `-1` means empty. Signals let the HUD + touch
## controls rebuild the hotbar without polling.

signal slots_changed
signal slot_selected(index: int)

const SLOT_COUNT := 5

@export var weapon_holder: WeaponHolder

var slots: Array[StringName] = [&"", &"", &"", &"", &""]
var selected_index := 0


func _ready() -> void:
	slots = [&"ar", &"smg", &"shotgun", &"dmr", &"sniper"]
	if weapon_holder != null:
		## Ensure the holder only exposes the five loadout weapons (energy stays
		## available in code for future pick-ups).
		var loadout: Array[WeaponData] = []
		for id in slots:
			var data := WeaponDatabase.get_weapon(id)
			if data != null:
				loadout.append(data)
		weapon_holder.weapons = loadout
		weapon_holder.equip_index(0)
	selected_index = 0
	slots_changed.emit()


func _input(event: InputEvent) -> void:
	if event.is_action_pressed(&"slot_1"):
		select_slot(0)
	elif event.is_action_pressed(&"slot_2"):
		select_slot(1)
	elif event.is_action_pressed(&"slot_3"):
		select_slot(2)
	elif event.is_action_pressed(&"slot_4"):
		select_slot(3)
	elif event.is_action_pressed(&"slot_5"):
		select_slot(4)
	elif event.is_action_pressed(&"switch_weapon"):
		next_slot()


func select_slot(index: int) -> void:
	if index < 0 or index >= SLOT_COUNT:
		return
	if slots[index] == &"":
		return
	selected_index = index
	if weapon_holder != null:
		weapon_holder.equip_index(index)
	slot_selected.emit(index)
	Sfx.play(&"ui_click", -14.0, 1.0)


func next_slot() -> void:
	for offset in range(1, SLOT_COUNT + 1):
		var idx := (selected_index + offset) % SLOT_COUNT
		if slots[idx] != &"":
			select_slot(idx)
			return


func weapon_at(index: int) -> WeaponData:
	if index < 0 or index >= SLOT_COUNT or slots[index] == &"":
		return null
	return WeaponDatabase.get_weapon(slots[index])


func current_weapon() -> WeaponData:
	return weapon_at(selected_index)


func slot_label(index: int) -> String:
	var w := weapon_at(index)
	if w == null:
		return "-"
	return w.short_name
