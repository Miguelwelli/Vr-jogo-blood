extends Node
## Sfx — procedural audio engine.
##
## The whole soundtrack and every sound effect is synthesised at boot with
## AudioStreamWAV buffers so the project ships without a single audio asset
## (tiny download, no external licensing). Sounds are stereo/mono 22 kHz 16-bit,
## mono for one-shots (cheapest on mobile) and mixed through the SFX bus.
##
## Each weapon profile has its own placeholder shot, the storm has a looping
## rumble and there is a small adaptive music bed.

const RATE := 22050
const MAX_VOICES := 12

var sounds: Dictionary = {}

var _voices: Array[AudioStreamPlayer] = []
var _pool_index := 0
var _music: AudioStreamPlayer


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_generate_library()
	for i in MAX_VOICES:
		var p := AudioStreamPlayer.new()
		p.bus = &"SFX"
		add_child(p)
		_voices.append(p)
	_music = AudioStreamPlayer.new()
	_music.bus = &"Ambience"
	add_child(_music)


func play(sound_name: StringName, volume_db: float = 0.0, pitch: float = 1.0) -> void:
	var stream: AudioStreamWAV = sounds.get(sound_name)
	if stream == null:
		return
	var p := _voices[_pool_index]
	_pool_index = (_pool_index + 1) % _voices.size()
	p.stream = stream
	p.volume_db = volume_db
	p.pitch_scale = clampf(pitch, 0.6, 1.6)
	p.play()


func play_at(sound_name: StringName, position: Vector3, camera: Camera3D = null, volume_db: float = 0.0) -> void:
	## Cheap positional falloff: only attenuates, never spawns emitters.
	var vol := volume_db
	if camera != null:
		var dist := camera.global_position.distance_to(position)
		if dist > 60.0:
			return
		vol -= clampf(dist * 0.55, 0.0, 26.0)
	play(sound_name, vol)


func start_music() -> void:
	var stream: AudioStreamWAV = sounds.get(&"music_loop")
	if stream != null:
		_music.stream = stream
		_music.volume_db = -14.0
		_music.play()


func stop_music() -> void:
	_music.stop()


# ------------------------------------------------------------------ synthesis
func _generate_library() -> void:
	sounds[&"ui_click"] = _tone(0.05, 1100.0, 0.28, "square")
	sounds[&"ui_confirm"] = _tone(0.10, 760.0, 0.30, "triangle")
	sounds[&"build_place"] = _thud(0.16, 130.0, 0.55)
	sounds[&"build_denied"] = _tone(0.12, 220.0, 0.30, "square")
	sounds[&"jump"] = _sweep(0.16, 380.0, 720.0, 0.25)
	sounds[&"land"] = _thud(0.12, 95.0, 0.35)
	sounds[&"footstep"] = _noise_burst(0.05, 0.10, 0.65)
	sounds[&"hit_marker"] = _tone(0.055, 1500.0, 0.24, "sine")
	sounds[&"target_down"] = _sweep(0.35, 680.0, 220.0, 0.30)
	sounds[&"reload_out"] = _tone(0.07, 320.0, 0.22, "square")
	sounds[&"reload_in"] = _tone(0.07, 520.0, 0.22, "square")
	sounds[&"empty"] = _tone(0.05, 180.0, 0.22, "square")
	sounds[&"sword_swing"] = _noise_burst(0.18, 0.18, 1.0)
	sounds[&"victory"] = _arpeggio([523.0, 659.0, 784.0, 1046.0], 0.12, 0.3)
	## Weapons: punchier placeholders per archetype.
	sounds[&"shot_ar"] = _gunshot(0.10, 900.0, 0.42)
	sounds[&"shot_shotgun"] = _gunshot(0.24, 420.0, 0.85)
	sounds[&"shot_smg"] = _gunshot(0.06, 1200.0, 0.34)
	sounds[&"shot_sniper"] = _gunshot(0.34, 300.0, 0.9)
	sounds[&"shot_pistol"] = _gunshot(0.08, 800.0, 0.36)
	sounds[&"shot_dmr"] = _gunshot(0.16, 640.0, 0.6)
	sounds[&"shot_energy"] = _sweep(0.20, 1400.0, 240.0, 0.35)
	sounds[&"music_loop"] = _music_bed()


func _to_stream(data: PackedFloat32Array, loop: bool = false) -> AudioStreamWAV:
	var bytes := PackedByteArray()
	bytes.resize(data.size() * 2)
	for i in data.size():
		var s := clampf(data[i], -1.0, 1.0)
		bytes.encode_s16(i * 2, int(s * 32767.0))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = RATE
	stream.stereo = false
	stream.data = bytes
	if loop:
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin = 0
		stream.loop_end = data.size()
	return stream


func _envelope(t: float, length: float, attack: float = 0.005, release: float = 0.6) -> float:
	var a := clampf(t / attack, 0.0, 1.0) if attack > 0.0 else 1.0
	var r := clampf((length - t) / (length * release), 0.0, 1.0)
	return a * r


func _tone(duration: float, freq: float, gain: float, shape: String = "sine") -> AudioStreamWAV:
	var n := int(duration * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	for i in n:
		var t := float(i) / RATE
		var phase := fmod(t * freq, 1.0)
		var v := 0.0
		match shape:
			"square":
				v = 1.0 if phase < 0.5 else -1.0
			"triangle":
				v = 4.0 * absf(phase - 0.5) - 1.0
			_:
				v = sin(phase * TAU)
		data[i] = v * gain * _envelope(t, duration, 0.004, 0.85)
	return _to_stream(data)


func _sweep(duration: float, f0: float, f1: float, gain: float) -> AudioStreamWAV:
	var n := int(duration * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	var phase := 0.0
	for i in n:
		var t := float(i) / RATE
		var k := t / duration
		var f := lerpf(f0, f1, k)
		phase = fmod(phase + f / RATE, 1.0)
		data[i] = sin(phase * TAU) * gain * _envelope(t, duration, 0.004, 0.9)
	return _to_stream(data)


func _noise_burst(duration: float, gain: float, decay: float) -> AudioStreamWAV:
	var n := int(duration * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	var rng := RandomNumberGenerator.new()
	rng.seed = 1337
	var last := 0.0
	for i in n:
		var t := float(i) / RATE
		last = lerpf(last, rng.randf_range(-1.0, 1.0), 0.55)
		data[i] = last * gain * pow(1.0 - t / duration, 1.0 + decay)
	return _to_stream(data)


func _thud(duration: float, freq: float, gain: float) -> AudioStreamWAV:
	var n := int(duration * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	for i in n:
		var t := float(i) / RATE
		var f := freq * (1.0 - 0.45 * (t / duration))
		data[i] = sin(TAU * f * t) * gain * pow(1.0 - t / duration, 2.0)
	return _to_stream(data)


func _gunshot(duration: float, freq: float, gain: float) -> AudioStreamWAV:
	var n := int(duration * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	var rng := RandomNumberGenerator.new()
	rng.seed = int(freq * 3.0)
	var noise := 0.0
	for i in n:
		var t := float(i) / RATE
		noise = lerpf(noise, rng.randf_range(-1.0, 1.0), 0.9)
		var body := sin(TAU * freq * t * (1.0 - t * 4.0)) * exp(-t * 22.0)
		var crack := noise * exp(-t * 90.0)
		data[i] = (body * 0.7 + crack * 0.6) * gain
	return _to_stream(data)


func _arpeggio(freqs: Array, note: float, gain: float) -> AudioStreamWAV:
	var total := note * freqs.size()
	var n := int(total * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	for idx in freqs.size():
		var start := int(idx * note * RATE)
		var f: float = freqs[idx]
		for i in int(note * RATE):
			if start + i >= n:
				break
			var t := float(i) / RATE
			data[start + i] += sin(TAU * f * t) * gain * exp(-t * 6.0)
	return _to_stream(data)


func _music_bed() -> AudioStreamWAV:
	## 8 s warm pad with slow chord motion, loops seamlessly.
	var duration := 8.0
	var n := int(duration * RATE)
	var data := PackedFloat32Array()
	data.resize(n)
	var chords := [
		[220.0, 261.63, 329.63],
		[196.0, 246.94, 293.66],
		[174.61, 220.0, 261.63],
		[196.0, 246.94, 329.63],
	]
	for i in n:
		var t := float(i) / RATE
		var chord_index := int(t / 2.0) % chords.size()
		var chord: Array = chords[chord_index]
		var v := 0.0
		for f in chord:
			v += sin(TAU * f * t) * 0.16
			v += sin(TAU * f * 2.0 * t) * 0.03
		var fade_in := clampf(t / 0.4, 0.0, 1.0)
		var fade_out := clampf((duration - t) / 0.4, 0.0, 1.0)
		data[i] = v * 0.5 * fade_in * fade_out
	return _to_stream(data, true)
