class_name CompassBar
extends Control
## CompassBar — heading strip with cardinal marks (N/L/S/O + degrees).

var heading := 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _draw() -> void:
	var font := get_theme_default_font()
	var bg := Rect2(Vector2.ZERO, size)
	draw_rect(bg, Color(0.04, 0.07, 0.11, 0.42), true)
	draw_rect(bg, Color(1, 1, 1, 0.18), false, 1.0)
	var mid := size.x * 0.5
	var pixels_per_degree := size.x / 180.0
	var degrees := rad_to_deg(heading)
	## Normalise: camera yaw 0 faces -Z (north). Compass shows -180..180 mapped.
	for i in range(-180, 181, 15):
		var offset := wrapf(float(i) - degrees, -180.0, 180.0)
		var x := mid + offset * pixels_per_degree
		if x < 0.0 or x > size.x:
			continue
		var major := i % 45 == 0
		var h := 12.0 if major else 6.0
		draw_line(Vector2(x, size.y), Vector2(x, size.y - h), Color(1, 1, 1, 0.55 if major else 0.25), 1.5, true)
		if major:
			var label := _cardinal(i)
			var w := font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
			var color := Color(1.0, 0.85, 0.4) if label in ["N", "L", "S", "O"] else Color(1, 1, 1, 0.75)
			draw_string(font, Vector2(x - w * 0.5, 13), label, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, color)
	## Center marker + storm pill.
	draw_line(Vector2(mid, 0), Vector2(mid, size.y), Color(1.0, 0.78, 0.3, 0.9), 2.0, true)
	var storm_text := "ZONA SEGURA" if not MatchState.inside_storm else "TEMPESTADE"
	var w2 := font.get_string_size(storm_text, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
	var pill := Rect2(Vector2(mid - w2 * 0.5 - 8, size.y + 3), Vector2(w2 + 16, 17))
	draw_rect(pill, Color(0.04, 0.08, 0.12, 0.6), true)
	draw_rect(pill, Color(0.6, 0.5, 0.95, 0.65) if MatchState.inside_storm else Color(0.4, 0.9, 0.6, 0.5), false, 1.0)
	draw_string(font, pill.position + Vector2(8, 13), storm_text, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(1, 1, 1, 0.9))


func _cardinal(deg: int) -> String:
	var d := wrapi(deg, -180, 180)
	match d:
		-180, 180, 0:
			return "N"
		45:
			return "NE"
		-45:
			return "NO"
		90:
			return "L"
		-90:
			return "O"
		135:
			return "SE"
		-135:
			return "SO"
	return str(d)
