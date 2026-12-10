class_name WorldEnvironmentRig
extends Node3D
## WorldEnvironmentRig — stylised sky, sun, fog, water and the storm wall.
##
## Tuned for the Compatibility renderer: a single directional light with a small
## shadow atlas, a ProceduralSkyMaterial (no textures), linear fog for depth and
## a low-poly animated ocean built from one shader plane.

const WATER_SHADER := """
shader_type spatial;
render_mode blend_mix, depth_draw_always, cull_disabled, specular_disabled;

uniform vec4 shallow_color : source_color = vec4(0.32, 0.72, 0.78, 1.0);
uniform vec4 deep_color : source_color = vec4(0.09, 0.34, 0.52, 1.0);
uniform float wave_height = 0.16;
uniform float wave_speed = 0.9;

varying vec3 world_pos;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w = sin(wp.x * 0.22 + TIME * wave_speed) * cos(wp.z * 0.19 + TIME * wave_speed * 1.3);
	VERTEX.y += w * wave_height;
	world_pos = wp;
}

void fragment() {
	float band = smoothstep(-0.6, 0.8, sin(world_pos.x * 0.12 + world_pos.z * 0.09 + TIME * 0.6));
	vec3 col = mix(deep_color.rgb, shallow_color.rgb, band * 0.75 + 0.15);
	ALBEDO = col;
	ALPHA = 0.88;
	ROUGHNESS = 0.25;
	EMISSION = col * 0.06;
}
"""

const STORM_SHADER := """
shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled;

uniform vec4 storm_color : source_color = vec4(0.42, 0.16, 0.62, 0.35);
uniform float intensity = 1.0;

varying float v_height;

void vertex() {
	v_height = UV.y;
}

void fragment() {
	float bands = 0.55 + 0.45 * sin(UV.x * 60.0 + TIME * 1.6 + UV.y * 14.0);
	float fade = smoothstep(0.0, 0.18, UV.y) * (1.0 - smoothstep(0.55, 1.0, UV.y));
	ALBEDO = storm_color.rgb * (0.6 + bands * 0.7);
	ALPHA = storm_color.a * fade * intensity * bands;
}
"""

var environment: Environment
var world_env: WorldEnvironment
var sun: DirectionalLight3D
var water: MeshInstance3D
var storm: MeshInstance3D
var _storm_mat: ShaderMaterial
var _time := 0.0

static var _shared_env: Environment


func _ready() -> void:
	_build_environment()
	_build_sun()
	_build_water()
	_build_storm()
	GameSettings.quality_changed.connect(_on_quality_changed)
	_on_quality_changed(GameSettings.quality_preset)


func _build_environment() -> void:
	environment = Environment.new()
	environment.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.23, 0.46, 0.78)
	sky_mat.sky_horizon_color = Color(0.72, 0.84, 0.92)
	sky_mat.sky_curve = 0.18
	sky_mat.ground_bottom_color = Color(0.18, 0.24, 0.22)
	sky_mat.ground_horizon_color = Color(0.66, 0.74, 0.66)
	sky_mat.sun_angle_max = 22.0
	sky_mat.sun_curve = 0.08
	sky_mat.use_debanding = false
	sky.sky_material = sky_mat
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.ambient_light_energy = 0.85
	environment.ambient_light_sky_contribution = 1.0
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 1.05
	# Fog gives the low-poly depth read and hides the draw distance.
	environment.fog_enabled = true
	environment.fog_light_color = Color(0.70, 0.80, 0.88)
	environment.fog_light_energy = 0.9
	environment.fog_density = 0.0062
	environment.fog_sky_affect = 0.35
	environment.fog_height = 2.0
	environment.fog_height_density = 0.02
	environment.glow_enabled = false
	environment.ssao_enabled = false
	environment.sdfgi_enabled = false
	environment.adjustment_enabled = true
	environment.adjustment_contrast = 1.06
	environment.adjustment_saturation = 1.12
	world_env = WorldEnvironment.new()
	world_env.name = "WorldEnvironment"
	world_env.environment = environment
	add_child(world_env)
	_shared_env = environment


func _build_sun() -> void:
	sun = DirectionalLight3D.new()
	sun.name = "Sun"
	sun.rotation_degrees = Vector3(-48, -34, 0)
	sun.light_color = Color(1.0, 0.95, 0.86)
	sun.light_energy = 1.25
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.directional_shadow_max_distance = 45.0
	sun.directional_shadow_split_1 = 0.18
	sun.shadow_bias = 0.06
	sun.shadow_normal_bias = 1.2
	sun.shadow_blur = 1.0
	add_child(sun)


func _build_water() -> void:
	var plane := PlaneMesh.new()
	plane.size = Vector2(760, 760)
	plane.subdivide_width = 24
	plane.subdivide_depth = 24
	water = MeshInstance3D.new()
	water.name = "Ocean"
	water.mesh = plane
	water.position = Vector3(0, 0.45, 0)
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := ShaderMaterial.new()
	var shader := Shader.new()
	shader.code = WATER_SHADER
	mat.shader = shader
	water.material_override = mat
	add_child(water)


func _build_storm() -> void:
	var cylinder := CylinderMesh.new()
	cylinder.top_radius = 1.0
	cylinder.bottom_radius = 1.0
	cylinder.height = 1.0
	cylinder.radial_segments = 48
	cylinder.rings = 1
	cylinder.cap_top = false
	cylinder.cap_bottom = false
	storm = MeshInstance3D.new()
	storm.name = "StormWall"
	storm.mesh = cylinder
	storm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	storm.scale = Vector3(MatchState.storm_radius * 2.0, 70.0, MatchState.storm_radius * 2.0)
	storm.position = Vector3(0, 28, 0)
	_storm_mat = ShaderMaterial.new()
	var shader := Shader.new()
	shader.code = STORM_SHADER
	_storm_mat.shader = shader
	storm.material_override = _storm_mat
	storm.visible = false
	add_child(storm)
	MatchState.storm_changed.connect(_on_storm_changed)


func _on_storm_changed(_inside: bool, phase: int) -> void:
	if phase <= 0:
		storm.visible = false
		return
	storm.visible = true
	var radius := MatchState.storm_radius
	tween_radius(radius)


func tween_radius(radius: float) -> void:
	storm.visible = true
	var tween := create_tween()
	tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tween.tween_property(storm, "scale", Vector3(radius * 2.0, 70.0, radius * 2.0), 3.0)


func _on_quality_changed(preset: int) -> void:
	var profile: Dictionary = GameSettings.QUALITY_PROFILES[preset]
	sun.shadow_enabled = bool(profile["shadow"])
	sun.directional_shadow_max_distance = float(profile["shadow_distance"])
	environment.fog_enabled = bool(profile["fog"])
	water.visible = true
	water.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	storm.visible = MatchState.storm_phase > 0
	if sun.shadow_enabled:
		sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS


func _process(delta: float) -> void:
	_time += delta


## Global environment instance for code that needs to tweak fog at runtime.
static func shared_environment() -> Environment:
	var rigs := Engine.get_main_loop().get_nodes_in_group("world_environment") as Array
	if rigs.is_empty():
		return _shared_env
	return (rigs[0] as WorldEnvironmentRig).environment
