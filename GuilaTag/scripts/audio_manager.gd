extends Node
class_name AudioManager
## Tiny synthesized sound effects (no audio assets needed).

const MIX_RATE := 22050

var _players: Array[AudioStreamPlayer] = []
var _sounds: Dictionary = {}


func _ready() -> void:
	for i in 8:
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
	_sounds["tag"] = _melody([880.0, 587.0], 0.08, 0.45, true)
	_sounds["tagged"] = _melody([220.0, 165.0], 0.14, 0.5, true)
	_sounds["start"] = _melody([523.0, 659.0, 784.0], 0.1, 0.45, false)
	_sounds["win"] = _melody([523.0, 659.0, 784.0, 1046.0], 0.12, 0.45, false)
	_sounds["lose"] = _melody([392.0, 330.0, 262.0], 0.14, 0.45, false)
	_sounds["jump"] = _melody([300.0, 520.0], 0.06, 0.22, false)
	_sounds["click"] = _melody([700.0], 0.05, 0.35, false)


func play(sound_name: String) -> void:
	if not _sounds.has(sound_name):
		return
	for p in _players:
		if not p.playing:
			p.stream = _sounds[sound_name]
			p.play()
			return


func _melody(freqs: Array, note_dur: float, volume: float, square: bool) -> AudioStreamWAV:
	var total := int(MIX_RATE * note_dur * freqs.size())
	var data := PackedByteArray()
	data.resize(total * 2)
	for i in total:
		var t := float(i) / MIX_RATE
		var note := int(t / note_dur)
		if note >= freqs.size():
			note = freqs.size() - 1
		var f: float = freqs[note]
		var s := sin(TAU * f * t)
		if square:
			s = (1.0 if s >= 0.0 else -1.0) * 0.6
		# Envelope: quick attack, smooth decay per note
		var note_t := t - note * note_dur
		var env := clampf(note_t / 0.01, 0.0, 1.0) * (1.0 - note_t / note_dur * 0.6)
		var v := int(clampf(s * env * volume, -1.0, 1.0) * 32767.0)
		data[i * 2] = v & 0xFF
		data[i * 2 + 1] = (v >> 8) & 0xFF
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = MIX_RATE
	stream.stereo = false
	stream.data = data
	return stream
