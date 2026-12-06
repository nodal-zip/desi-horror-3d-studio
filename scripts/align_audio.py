#!/usr/bin/env python3
"""
Automatic Hindi Voiceover Alignment + Syllable Lip-Sync Envelope + 4-Layer Horror Audio Mastering.
Reads:
  audio/voiceover.wav   (User's Google AI Studio narration)
  audio/bgm_suspense.mp3 (Midnight Curiosity.mp3)
  audio/bgm_climax.mp3   (Ghost Encounter.mp3)
Outputs:
  public/episode_sync.json  (Exact synced 14-beat camera timeline + 30fps lip-sync RMS envelope)
  output/master_audio.m4a   (YouTube -14 LUFS 4-layer mastered audio with sidechain ducking + SFX)
"""
import json
import math
import os
import re
import subprocess
import sys
import wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "audio"
PUBLIC_DIR = ROOT / "public"
OUT_DIR = ROOT / "output"
PUBLIC_DIR.mkdir(exist_ok=True)
OUT_DIR.mkdir(exist_ok=True)

FPS = 30
SR = 48000

# Base 14-beat template matching src/timeline.js with anchor keywords for Whisper Hindi alignment
BEATS_TEMPLATE = [
    {
        "id": "intro_jeep_wide",
        "label": "01: Midnight Forest Jeep Drive",
        "ratio": 0.000,
        "keywords": ["रात", "ग्यारह", "जंगल", "जीप"],
        "speaker": "narrator",
        "mode": "driving",
        "showIntroCard": [0.6, 5.2],
        "camera": {"from": [3.6, 2.05, 8.2], "to": [2.2, 1.85, 6.2], "lookFrom": [0.0, 1.35, 0.2], "lookTo": [0.0, 1.45, 0.5], "fov": 46, "shake": 0.025},
    },
    {
        "id": "jeep_banter_windshield",
        "label": "02: Bantu & Chantu Banter",
        "ratio": 0.068,
        "keywords": ["चश्मा", "बंटू ने", "कब्रिस्तान", "अमावस"],
        "speaker": "chantu",
        "mode": "driving",
        "camera": {"from": [-0.25, 1.98, 4.35], "to": [0.35, 2.02, 4.1], "lookFrom": [0.0, 1.62, 0.35], "lookTo": [0.05, 1.66, 0.3], "fov": 40, "shake": 0.018},
    },
    {
        "id": "jeep_tillu_roast",
        "label": "03: Tillu Gets Roasted",
        "ratio": 0.165,
        "keywords": ["शीशे", "शेर", "पैंट", "गुर्दे", "टिल्लू"],
        "speaker": "tillu",
        "mode": "driving",
        "camera": {"from": [1.35, 2.1, 3.65], "to": [-0.95, 2.05, 3.8], "lookFrom": [-0.3, 1.72, -0.5], "lookTo": [0.2, 1.68, -0.4], "fov": 38, "shake": 0.02},
    },
    {
        "id": "arrive_haunted_gate",
        "label": "04: Arrival at Kali Ghati Gate",
        "ratio": 0.265,
        "keywords": ["जंग लगे", "लोहे के गेट", "ईंटों", "खंभों"],
        "speaker": "narrator",
        "mode": "gate_arrival",
        "camera": {"from": [-5.8, 2.8, 12.2], "to": [-2.8, 2.5, 7.6], "lookFrom": [0.0, 2.2, -9.0], "lookTo": [0.0, 2.5, -12.0], "fov": 48, "shake": 0.004},
    },
    {
        "id": "curse_lore_jeep",
        "label": "05: Chantu Tells the 100-Year Curse",
        "ratio": 0.335,
        "keywords": ["इंजन बंद", "काली घाटी", "सौ साल", "चाबी", "कुएं"],
        "speaker": "chantu",
        "mode": "gate_jeep_talk",
        "camera": {"from": [-1.15, 1.98, -2.1], "to": [1.25, 1.95, -1.95], "lookFrom": [0.0, 1.62, 2.1], "lookTo": [0.35, 1.62, 2.0], "fov": 42, "shake": 0.003},
    },
    {
        "id": "meet_vlogger_gate",
        "label": "06: Horror Vlogger & Rs 50,000 Deal",
        "ratio": 0.455,
        "keywords": ["उतरकर", "लंबा आदमी", "चिल्लर", "कैमरा", "व्लॉगर"],
        "speaker": "vlogger",
        "mode": "gate_vlogger",
        "camera": {"from": [-2.1, 1.85, -1.6], "to": [-1.5, 1.72, -3.1], "lookFrom": [1.9, 1.62, -5.8], "lookTo": [2.1, 1.65, -6.2], "fov": 42, "shake": 0.004},
    },
    {
        "id": "friends_huddle_phone",
        "label": "07: Greed Huddle & Mantu Phone",
        "ratio": 0.585,
        "keywords": ["चमक उठीं", "साइड में", "समोसा", "बटन वाला", "स्मार्टफोन"],
        "speaker": "chantu",
        "mode": "gate_huddle",
        "camera": {"from": [-5.6, 1.85, -2.0], "to": [-4.6, 1.78, -3.8], "lookFrom": [-3.4, 1.48, -5.2], "lookTo": [-3.3, 1.52, -5.3], "fov": 42, "shake": 0.003},
    },
    {
        "id": "gate_opens_bars_pov",
        "label": "08: Heavy Iron Gate Opens (Through Bars POV)",
        "ratio": 0.710,
        "keywords": ["तीनों दोस्तों", "भारी लोहे", "चरमराहट", "सलाखों"],
        "speaker": "narrator",
        "mode": "gate_open_enter",
        "camera": {"from": [-1.9, 1.78, -5.4], "to": [-0.9, 1.72, -7.2], "lookFrom": [0.0, 1.55, -14.0], "lookTo": [0.0, 1.45, -18.5], "fov": 46, "shake": 0.005},
    },
    {
        "id": "lantern_path_snuff",
        "label": "09: Spooky Lantern Path & Lantern Goes Out",
        "ratio": 0.762,
        "keywords": ["कदम रखते", "नीला कोहरा", "लालटेन अचानक", "बुझ गई"],
        "speaker": "narrator",
        "mode": "compound_walk",
        "camera": {"from": [3.2, 1.35, -16.8], "to": [2.1, 1.55, -23.5], "lookFrom": [0.1, 1.25, -20.0], "lookTo": [2.4, 0.85, -21.2], "fov": 45, "shake": 0.006},
    },
    {
        "id": "banyan_tree_cocky",
        "label": "10: Giant 100-Year Banyan Tree",
        "ratio": 0.812,
        "keywords": ["बरगद के पेड़", "घंटी", "घड़ी देखी", "मच्छर"],
        "speaker": "chantu",
        "mode": "banyan_tree",
        "camera": {"from": [2.4, 1.35, -31.5], "to": [-1.8, 1.8, -33.2], "lookFrom": [0.0, 2.8, -40.5], "lookTo": [0.0, 2.2, -37.5], "fov": 50, "shake": 0.004},
    },
    {
        "id": "ghost_reveal_fog",
        "label": "11: Ghost Emerges With Red Eyes & Lantern",
        "ratio": 0.862,
        "keywords": ["भारी कदमों", "जंजीर", "ज़ंजीर", "चीरता हुआ", "अंगारों", "लाल आंखें"],
        "speaker": "narrator",
        "mode": "ghost_reveal",
        "camera": {"from": [0.4, 1.55, -33.8], "to": [0.0, 1.85, -36.5], "lookFrom": [0.2, 2.05, -45.5], "lookTo": [0.0, 2.1, -43.0], "fov": 40, "shake": 0.015},
    },
    {
        "id": "chantu_runs_hides",
        "label": "12: Chantu Sprints & Hides Behind Iron Drum",
        "ratio": 0.915,
        "keywords": ["बहादुरी", "उल्टे पांव", "ड्रम", "छुप गया", "झांकने"],
        "speaker": "narrator",
        "mode": "drum_hide_pov",
        "camera": {"from": [4.75, 1.05, -27.2], "to": [4.5, 1.12, -27.6], "lookFrom": [0.4, 1.75, -34.0], "lookTo": [-2.2, 1.7, -30.5], "fov": 46, "shake": 0.012},
    },
    {
        "id": "cliffhanger_behind",
        "label": "13: Forgot Phone & Ghost Lantern Behind Chantu!",
        "ratio": 0.952,
        "keywords": ["बिजली कौंधी", "मोबाइल बाहर", "दबे पांव", "सांस लेने"],
        "speaker": "chantu",
        "mode": "cliffhanger_scare",
        "camera": {"from": [2.8, 1.55, -25.8], "to": [3.2, 1.62, -26.4], "lookFrom": [4.2, 1.55, -28.0], "lookTo": [4.35, 1.72, -28.6], "fov": 38, "shake": 0.028},
    },
    {
        "id": "outro_part2",
        "label": "14: Part 2 Cliffhanger Outro",
        "ratio": 0.978,
        "keywords": ["तो दोस्तों", "ज़िंदा बाहर", "पार्ट टू", "सब्सक्राइब"],
        "speaker": "narrator",
        "mode": "outro_crane",
        "camera": {"from": [2.2, 2.4, -22.0], "to": [0.0, 6.5, -14.0], "lookFrom": [0.0, 2.4, -36.0], "lookTo": [0.0, 2.2, -38.0], "fov": 50, "shake": 0.002},
    },
]


def get_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)


def compute_speech_envelope(wav_path: Path, fps: int = 30) -> tuple[list[float], float]:
    """Decode voiceover to mono 16kHz PCM via ffmpeg and compute normalized 30fps RMS amplitude."""
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(wav_path),
        "-ac", "1", "-ar", "16000", "-f", "s16le", "-"
    ])
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    duration = len(samples) / 16000.0
    total_frames = int(math.ceil(duration * fps))
    hop = 16000.0 / fps
    env = []
    for f in range(total_frames):
        s0 = int(f * hop)
        s1 = min(len(samples), int((f + 1) * hop))
        chunk = samples[s0:s1]
        rms = float(np.sqrt(np.mean(chunk * chunk))) if len(chunk) else 0.0
        env.append(rms)
    arr = np.array(env, dtype=np.float32)
    p95 = float(np.percentile(arr, 95)) if len(arr) else 0.1
    scale = max(p95, 0.02)
    norm = np.clip(arr / scale, 0.0, 1.0)
    # Light 3-frame smoothing so mouth movement looks organic
    smoothed = np.convolve(norm, np.array([0.25, 0.5, 0.25]), mode="same")
    return [round(float(x), 3) for x in smoothed], duration


def align_beats_with_whisper(wav_path: Path, duration: float) -> list[dict]:
    """Align the 14 scene beats to actual Hindi voiceover timestamps using faster-whisper if available."""
    segments = []
    try:
        from faster_whisper import WhisperModel
        print("[Align] Running faster-whisper (small) on voiceover for exact Hindi scene sync...")
        device = "cuda" if os.system("nvidia-smi > /dev/null 2>&1") == 0 else "cpu"
        compute_type = "float16" if device == "cuda" else "int8"
        model = WhisperModel("small", device=device, compute_type=compute_type)
        segs, _ = model.transcribe(str(wav_path), language="hi", vad_filter=True)
        for seg in segs:
            segments.append({"start": float(seg.start), "end": float(seg.end), "text": seg.text.strip()})
        print(f"[Align] Transcribed {len(segments)} Hindi segments.")
    except Exception as exc:
        print(f"[Align] faster-whisper unavailable ({exc}); using proportional script pacing.")

    starts = [0.0]
    last_t = 0.0
    for idx in range(1, len(BEATS_TEMPLATE)):
        b = BEATS_TEMPLATE[idx]
        expected = b["ratio"] * duration
        matched = None
        if segments:
            # Search within a reasonable window around expected ratio to stay monotonic
            win_lo = max(last_t + 3.0, expected - duration * 0.14)
            win_hi = min(duration - 2.0, expected + duration * 0.14)
            for seg in segments:
                if win_lo <= seg["start"] <= win_hi:
                    if any(kw in seg["text"] for kw in b["keywords"]):
                        matched = seg["start"]
                        break
        chosen = matched if matched is not None else max(last_t + 4.0, expected)
        chosen = min(chosen, duration - (len(BEATS_TEMPLATE) - idx) * 2.5)
        starts.append(round(chosen, 2))
        last_t = chosen

    beats = []
    for i, b in enumerate(BEATS_TEMPLATE):
        s_t = starts[i]
        e_t = starts[i + 1] if i + 1 < len(BEATS_TEMPLATE) else round(duration, 2)
        entry = {
            "id": b["id"],
            "label": b["label"],
            "start": s_t,
            "end": e_t,
            "speaker": b["speaker"],
            "mode": b["mode"],
            "camera": b["camera"],
        }
        if "showIntroCard" in b:
            entry["showIntroCard"] = b["showIntroCard"]
        if b["id"] == "outro_part2":
            entry["showOutroCard"] = [round(s_t + 0.5, 2), round(duration, 2)]
        # Populate speaker turn splits inside multi-character banter beats
        bdur = e_t - s_t
        if b["id"] == "jeep_banter_windshield":
            entry["altSpeakers"] = [
                {"t": s_t, "who": "bantu"},
                {"t": round(s_t + bdur * 0.34, 2), "who": "chantu"},
                {"t": round(s_t + bdur * 0.72, 2), "who": "mantu"},
            ]
        elif b["id"] == "jeep_tillu_roast":
            entry["altSpeakers"] = [
                {"t": s_t, "who": "chantu"},
                {"t": round(s_t + bdur * 0.40, 2), "who": "tillu"},
                {"t": round(s_t + bdur * 0.78, 2), "who": "chantu"},
            ]
        elif b["id"] == "curse_lore_jeep":
            entry["altSpeakers"] = [
                {"t": s_t, "who": "chantu"},
                {"t": round(s_t + bdur * 0.68, 2), "who": "bantu"},
                {"t": round(s_t + bdur * 0.85, 2), "who": "chantu"},
            ]
        elif b["id"] == "meet_vlogger_gate":
            entry["altSpeakers"] = [
                {"t": s_t, "who": "narrator"},
                {"t": round(s_t + bdur * 0.20, 2), "who": "vlogger"},
                {"t": round(s_t + bdur * 0.42, 2), "who": "chantu"},
                {"t": round(s_t + bdur * 0.58, 2), "who": "vlogger"},
            ]
        elif b["id"] == "friends_huddle_phone":
            entry["altSpeakers"] = [
                {"t": s_t, "who": "chantu"},
                {"t": round(s_t + bdur * 0.28, 2), "who": "tillu"},
                {"t": round(s_t + bdur * 0.44, 2), "who": "chantu"},
                {"t": round(s_t + bdur * 0.60, 2), "who": "tillu"},
                {"t": round(s_t + bdur * 0.74, 2), "who": "mantu"},
                {"t": round(s_t + bdur * 0.88, 2), "who": "chantu"},
            ]
        beats.append(entry)
    return beats


def write_wav_mono(path: Path, samples: np.ndarray, sr: int = SR):
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def synthesize_sfx_stem(beats: list[dict], duration: float, out_wav: Path):
    """Synthesize clean, non-cheesy procedural horror SFX locked to exact scene timestamps."""
    n = int(math.ceil(duration * SR))
    buf = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(42)

    def add_seg(start_s: float, sig: np.ndarray, gain: float = 1.0):
        i0 = int(start_s * SR)
        if i0 >= n:
            return
        i1 = min(n, i0 + len(sig))
        buf[i0:i1] += sig[: i1 - i0] * gain

    beat_map = {b["id"]: b for b in beats}

    # 1. Subtle night forest wind ambience across whole episode
    t_all = np.linspace(0, duration, n, dtype=np.float32)
    wind = rng.normal(0, 1, n).astype(np.float32)
    # Simple low-pass moving average for soft wind whoosh
    k = 140
    wind = np.convolve(wind, np.ones(k, dtype=np.float32) / k, mode="same")
    wind *= (0.045 + 0.025 * np.sin(2 * np.pi * 0.14 * t_all))
    buf += wind

    # 2. Jeep low engine rumble during Act 1 (0 to arrive_haunted_gate)
    gate_t = beat_map["arrive_haunted_gate"]["start"] + 4.0
    jeep_n = int(min(gate_t, duration) * SR)
    tj = np.linspace(0, jeep_n / SR, jeep_n, dtype=np.float32)
    jeep_sig = (
        0.55 * np.sin(2 * np.pi * 54.0 * tj)
        + 0.30 * np.sin(2 * np.pi * 108.0 * tj + 0.4)
        + 0.15 * np.sin(2 * np.pi * 162.0 * tj)
    ) * (0.85 + 0.15 * np.sin(2 * np.pi * 12.0 * tj))
    fade_len = min(jeep_n, int(2.2 * SR))
    jeep_sig[-fade_len:] *= np.linspace(1.0, 0.0, fade_len)
    add_seg(0.0, jeep_sig, gain=0.11)

    # 3. Heavy rusted iron gate metallic creak at gate_opens_bars_pov
    go_t = beat_map["gate_opens_bars_pov"]["start"] + 0.6
    creak_len = int(2.6 * SR)
    tc = np.linspace(0, 2.6, creak_len, dtype=np.float32)
    freq = 290.0 + 180.0 * np.sin(2 * np.pi * 0.9 * tc) + 60.0 * np.sin(2 * np.pi * 7.5 * tc)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    creak = (np.sin(phase) + 0.45 * np.sin(2.03 * phase)) * np.sin(np.pi * tc / 2.6) ** 1.4
    add_seg(go_t, creak, gain=0.14)

    # 4. Cursed lantern soft air puff / snuff out
    ln_b = beat_map["lantern_path_snuff"]
    snuff_t = ln_b["start"] + (ln_b["end"] - ln_b["start"]) * 0.58
    sn_len = int(0.45 * SR)
    tsn = np.linspace(0, 0.45, sn_len, dtype=np.float32)
    puff = rng.normal(0, 1, sn_len).astype(np.float32)
    puff = np.convolve(puff, np.ones(40, dtype=np.float32) / 40, mode="same")
    puff *= np.exp(-6.5 * tsn)
    add_seg(snuff_t, puff, gain=0.35)

    # 5. Ghost reveal sub-bass boom + heavy ominous footsteps + metallic chain rattle
    gr_t = beat_map["ghost_reveal_fog"]["start"]
    boom_len = int(1.4 * SR)
    tb = np.linspace(0, 1.4, boom_len, dtype=np.float32)
    boom = np.sin(2 * np.pi * (82.0 - 48.0 * tb / 1.4) * tb) * np.exp(-2.8 * tb)
    add_seg(gr_t + 0.4, boom, gain=0.45)

    # 6 heavy footsteps
    for step_i in range(6):
        st = gr_t + 0.8 + step_i * 1.15
        flen = int(0.28 * SR)
        tf = np.linspace(0, 0.28, flen, dtype=np.float32)
        thud = np.sin(2 * np.pi * (95.0 - 55.0 * tf / 0.28) * tf) * np.exp(-12.0 * tf)
        add_seg(st, thud, gain=0.32)

    # 6. Final cliffhanger lantern flash horror stinger boom
    ch_b = beat_map["cliffhanger_behind"]
    scare_t = ch_b["start"] + (ch_b["end"] - ch_b["start"]) * 0.62
    add_seg(scare_t, boom, gain=0.55)

    write_wav_mono(out_wav, buf, SR)
    print(f"[SFX] Synthesized horror SFX stem -> {out_wav}")


def master_audio(vo_path: Path, bgm1_path: Path, bgm2_path: Path, sfx_path: Path, switch_t: float, duration: float, out_m4a: Path):
    """
    4-Layer FFmpeg Broadcast Mix:
    - Voiceover: highpass 80Hz + gentle 3:1 compressor (Priority 1)
    - BGM1 (Midnight Curiosity) crossfades smoothly into BGM2 (Ghost Encounter) at ghost reveal!
    - Speech-pocket EQ carve (-3.5dB @ 2.2kHz) + Sidechain ducking under voiceover (-14dB)
    - SFX stem cleanly layered
    - Final YouTube -14 LUFS / -1.0 dBTP mastering!
    """
    has_bgm1 = bgm1_path.exists()
    has_bgm2 = bgm2_path.exists()

    if has_bgm1 and has_bgm2:
        fade_d = 3.0
        sw = max(5.0, min(duration - 10.0, switch_t))
        cmd = [
            "ffmpeg", "-y",
            "-i", str(vo_path),
            "-stream_loop", "-1", "-i", str(bgm1_path),
            "-stream_loop", "-1", "-i", str(bgm2_path),
            "-i", str(sfx_path),
            "-filter_complex",
            (
                f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,"
                f"highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=10:release=120,asplit=2[vo_mix][vo_sc];"
                f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{sw + fade_d:.2f},asetpts=PTS-STARTPTS[b1];"
                f"[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{duration - sw + 4.0:.2f},asetpts=PTS-STARTPTS[b2];"
                f"[b1][b2]acrossfade=d={fade_d:.2f}:c1=tri:c2=tri,atrim=0:{duration:.2f},"
                f"equalizer=f=2200:t=q:w=1.2:g=-3.5,volume=-7dB[mus_eq];"
                f"[mus_eq][vo_sc]sidechaincompress=threshold=0.025:ratio=6:attack=180:release=550:makeup=1[mus_duck];"
                f"[3:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=-3dB[sfx];"
                f"[vo_mix][mus_duck][sfx]amix=inputs=3:duration=first:dropout_transition=2:normalize=0,"
                f"loudnorm=I=-14:TP=-1.0:LRA=7[out]"
            ),
            "-map", "[out]",
            "-t", f"{duration:.3f}",
            "-ar", "48000", "-c:a", "aac", "-b:a", "320k",
            str(out_m4a),
        ]
    else:
        print("[Audio] One or both BGM files missing; mastering Voiceover + SFX only.")
        cmd = [
            "ffmpeg", "-y",
            "-i", str(vo_path),
            "-i", str(sfx_path),
            "-filter_complex",
            "[0:a]highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=10:release=120[vo];"
            "[1:a]volume=-4dB[sfx];"
            "[vo][sfx]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=7[out]",
            "-map", "[out]", "-t", f"{duration:.3f}",
            "-ar", "48000", "-c:a", "aac", "-b:a", "320k",
            str(out_m4a),
        ]

    subprocess.check_call(cmd)
    print(f"[Audio] Mastered YouTube audio (-14 LUFS) -> {out_m4a}")


def main():
    vo = AUDIO_DIR / "voiceover.wav"
    if not vo.exists():
        # Auto-discover any wav in audio/
        wavs = list(AUDIO_DIR.glob("*.wav"))
        if wavs:
            vo = wavs[0]
        else:
            print("ERROR: Please place your voiceover WAV inside audio/voiceover.wav")
            sys.exit(1)

    bgm1 = AUDIO_DIR / "bgm_suspense.mp3"
    bgm2 = AUDIO_DIR / "bgm_climax.mp3"
    if not bgm1.exists():
        for p in AUDIO_DIR.glob("*Midnight*.mp3"):
            bgm1 = p
    if not bgm2.exists():
        for p in AUDIO_DIR.glob("*Ghost*.mp3"):
            bgm2 = p

    print(f"[Align] Voiceover : {vo.name}")
    print(f"[Align] BGM 1     : {bgm1.name if bgm1.exists() else 'MISSING'}")
    print(f"[Align] BGM 2     : {bgm2.name if bgm2.exists() else 'MISSING'}")

    speech_env, duration = compute_speech_envelope(vo, FPS)
    print(f"[Align] Exact duration: {duration:.2f}s ({len(speech_env)} frames @ {FPS}fps)")

    beats = align_beats_with_whisper(vo, duration)

    sync_payload = {
        "episodeTitle": "काली घाटी हवेली — पार्ट 1",
        "duration": round(duration, 3),
        "fps": FPS,
        "speechEnvelope": speech_env,
        "beats": beats,
    }
    sync_file = PUBLIC_DIR / "episode_sync.json"
    sync_file.write_text(json.dumps(sync_payload, ensure_ascii=False), encoding="utf-8")
    print(f"[Align] Wrote synced timeline + lip-sync envelope -> {sync_file}")

    for b in beats:
        print(f"   {b['start']:6.2f}s - {b['end']:6.2f}s | {b['label']}")

    sfx_wav = OUT_DIR / "sfx_stem.wav"
    synthesize_sfx_stem(beats, duration, sfx_wav)

    ghost_switch_t = next((b["start"] for b in beats if b["id"] == "ghost_reveal_fog"), duration * 0.78)
    master_audio(vo, bgm1, bgm2, sfx_wav, ghost_switch_t, duration, OUT_DIR / "master_audio.m4a")


if __name__ == "__main__":
    main()
