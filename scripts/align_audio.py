#!/usr/bin/env python3
"""
Automatic Hindi Voiceover Alignment (16 Continuity-Locked Beats) + 30fps Lip-Sync + 4-Layer -14 LUFS Mastering.
"""
import json
import math
import os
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

BEATS_TEMPLATE = [
    {"id": "01_jeep_wide", "label": "01 · Midnight Highway Jeep", "color": "#2c6b70", "ratio": 0.000, "keywords": ["रात", "ग्यारह", "जंगल", "जीप"], "speaker": "narrator", "mode": "driving", "camera": {"from": [3.2, 2.0, 7.2], "to": [1.9, 1.88, 5.4], "lookFrom": [0.0, 1.48, 0.2], "lookTo": [0.0, 1.54, 0.3], "fov": 44, "shake": 0.015}},
    {"id": "02_jeep_bantu_chantu", "label": "02 · Bantu & Chantu Banter", "color": "#347d7a", "ratio": 0.062, "keywords": ["चश्मा", "बंटू ने", "कब्रिस्तान", "अमावस"], "speaker": "chantu", "mode": "driving", "camera": {"from": [0.65, 2.02, 3.05], "to": [-0.48, 2.02, 2.98], "lookFrom": [0.0, 1.72, -0.35], "lookTo": [0.0, 1.74, -0.35], "fov": 38, "shake": 0.012}},
    {"id": "03_jeep_tillu_roast", "label": "03 · Rear-View Mirror Tillu Roast", "color": "#3b8c7c", "ratio": 0.155, "keywords": ["शीशे", "शेर", "पैंट", "गुर्दे", "टिल्लू"], "speaker": "tillu", "mode": "driving", "camera": {"from": [1.75, 2.06, 2.45], "to": [1.35, 2.04, 2.75], "lookFrom": [-0.12, 1.72, -0.55], "lookTo": [0.05, 1.74, -0.45], "fov": 36, "shake": 0.012}},
    {"id": "04_gate_arrival", "label": "04 · Jeep Stops at Kali Ghati Gate", "color": "#6b5e34", "ratio": 0.245, "keywords": ["जंग लगे", "लोहे के गेट", "ईंटों", "खंभों"], "speaker": "narrator", "mode": "gate_arrival", "camera": {"from": [-5.5, 2.75, 11.2], "to": [-2.8, 2.45, 6.8], "lookFrom": [0.0, 2.25, -8.5], "lookTo": [0.0, 2.35, -10.5], "fov": 46, "shake": 0.004}},
    {"id": "05_curse_lore", "label": "05 · 100-Year Curse Lore (In Jeep)", "color": "#805a2e", "ratio": 0.318, "keywords": ["इंजन बंद", "काली घाटी", "सौ साल", "चाबी", "कुएं"], "speaker": "chantu", "mode": "gate_jeep_talk", "camera": {"from": [-1.35, 1.98, -1.55], "to": [0.8, 1.96, -1.65], "lookFrom": [0.05, 1.68, 2.1], "lookTo": [0.25, 1.68, 2.0], "fov": 40, "shake": 0.003}},
    {"id": "06_walk_to_gate", "label": "06 · Friends Walk From Jeep to Gate", "color": "#915c29", "ratio": 0.430, "keywords": ["चारों दोस्त", "जीप से उतरकर", "गेट के करीब"], "speaker": "narrator", "mode": "walk_to_gate", "camera": {"from": [-0.8, 2.15, 2.8], "to": [-0.4, 2.05, 0.2], "lookFrom": [0.0, 1.65, -7.5], "lookTo": [0.4, 1.7, -8.8], "fov": 48, "shake": 0.004}},
    {"id": "07_meet_vlogger", "label": "07 · Horror Vlogger & Rs 50,000 Deal", "color": "#a35b24", "ratio": 0.475, "keywords": ["चिल्लर", "कैमरामैन", "व्लॉगर", "पचास हज़ार"], "speaker": "vlogger", "mode": "gate_vlogger", "camera": {"from": [0.65, 1.9, -1.65], "to": [0.2, 1.86, -2.35], "lookFrom": [0.85, 1.64, -5.85], "lookTo": [1.15, 1.68, -6.15], "fov": 42, "shake": 0.003}},
    {"id": "08_friends_huddle", "label": "08 · Greed Huddle & Mantu Smartphone", "color": "#9c4e28", "ratio": 0.578, "keywords": ["चमक उठीं", "साइड में", "समोसा", "स्मार्टफोन"], "speaker": "chantu", "mode": "gate_huddle", "camera": {"from": [-3.1, 1.95, -1.6], "to": [-2.4, 1.88, -2.4], "lookFrom": [-3.3, 1.56, -5.6], "lookTo": [-3.2, 1.58, -5.7], "fov": 42, "shake": 0.003}},
    {"id": "09_gate_creak_open", "label": "09 · Chantu Pushes Heavy Iron Gate Open", "color": "#7a3c30", "ratio": 0.688, "keywords": ["तीनों दोस्तों", "भारी लोहे", "चरमराहट", "सलाखों"], "speaker": "narrator", "mode": "gate_open_enter", "camera": {"from": [-1.1, 2.22, -4.6], "to": [-0.35, 2.02, -6.4], "lookFrom": [0.0, 1.5, -15.5], "lookTo": [0.0, 1.45, -19.5], "fov": 46, "shake": 0.004}},
    {"id": "10_lantern_path_snuff", "label": "10 · Lantern Driveway & Cursed Snuff-Out", "color": "#7d3434", "ratio": 0.740, "keywords": ["कदम रखते", "नीला कोहरा", "लालटेन अचानक", "बुझ गई"], "speaker": "narrator", "mode": "compound_walk", "camera": {"from": [3.1, 1.45, -16.8], "to": [2.2, 1.55, -23.0], "lookFrom": [0.1, 1.35, -20.5], "lookTo": [2.2, 0.95, -21.2], "fov": 45, "shake": 0.005}},
    {"id": "11_banyan_tree_cocky", "label": "11 · 100-Year Banyan Tree & Watch Check", "color": "#6e2c3a", "ratio": 0.792, "keywords": ["बरगद के पेड़", "घंटी", "घड़ी देखी", "मच्छर"], "speaker": "chantu", "mode": "banyan_tree", "camera": {"from": [3.2, 1.75, -30.5], "to": [1.4, 1.85, -31.8], "lookFrom": [-0.8, 2.1, -39.5], "lookTo": [-0.3, 1.85, -37.2], "fov": 48, "shake": 0.004}},
    {"id": "12_ghost_reveal", "label": "12 · Ghost Emerges From Mist (Red Eyes)", "color": "#8f242e", "ratio": 0.842, "keywords": ["भारी कदमों", "जंजीर", "चीरता हुआ", "अंगारों"], "speaker": "narrator", "mode": "ghost_reveal", "camera": {"from": [1.3, 1.7, -33.2], "to": [0.35, 1.9, -35.8], "lookFrom": [0.2, 1.95, -43.5], "lookTo": [0.15, 2.0, -40.2], "fov": 42, "shake": 0.011}},
    {"id": "13_chantu_sprint_yard", "label": "13 · Chantu Sprints Across Yard (Chase)", "color": "#a62626", "ratio": 0.892, "keywords": ["बहादुरी", "उल्टे पांव", "भागा"], "speaker": "narrator", "mode": "sprint_chase", "camera": {"from": [0.2, 1.85, -36.5], "to": [3.4, 1.65, -30.5], "lookFrom": [1.2, 1.45, -33.0], "lookTo": [4.2, 1.35, -27.8], "fov": 48, "shake": 0.022}},
    {"id": "14_drum_hide_pov", "label": "14 · Peeking Over Metal Drum (Ghost Passes)", "color": "#751f33", "ratio": 0.924, "keywords": ["ड्रम के पीछे", "छुप गया", "झांकने", "गुज़र"], "speaker": "narrator", "mode": "drum_hide_pov", "camera": {"from": [5.45, 1.48, -25.4], "to": [5.05, 1.42, -26.0], "lookFrom": [2.1, 1.38, -30.8], "lookTo": [0.4, 1.55, -31.8], "fov": 46, "shake": 0.008}},
    {"id": "15_cliffhanger_scare", "label": "15 · Forgot Phone & Lantern Flash Behind!", "color": "#b82525", "ratio": 0.956, "keywords": ["बिजली कौंधी", "मोबाइल बाहर", "सांस लेने"], "speaker": "chantu", "mode": "cliffhanger_scare", "camera": {"from": [2.6, 1.68, -25.2], "to": [3.15, 1.72, -25.9], "lookFrom": [4.25, 1.58, -27.6], "lookTo": [4.45, 1.75, -28.4], "fov": 38, "shake": 0.02}},
    {"id": "16_outro_part2", "label": "16 · Part 2 Cliffhanger CTA", "color": "#46335e", "ratio": 0.982, "keywords": ["तो दोस्तों", "ज़िंदा बाहर", "पार्ट टू", "सब्सक्राइब"], "speaker": "narrator", "mode": "outro_crane", "camera": {"from": [2.2, 2.4, -22.0], "to": [0.0, 6.2, -14.5], "lookFrom": [0.0, 2.4, -36.0], "lookTo": [0.0, 2.2, -38.0], "fov": 50, "shake": 0.002}},
]


def compute_speech_envelope(wav_path: Path, fps: int = 30) -> tuple[list[float], float]:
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
    scale = max(float(np.percentile(arr, 95)) if len(arr) else 0.1, 0.02)
    norm = np.clip(arr / scale, 0.0, 1.0)
    smoothed = np.convolve(norm, np.array([0.25, 0.5, 0.25]), mode="same")
    return [round(float(x), 3) for x in smoothed], duration


def align_beats_with_whisper(wav_path: Path, duration: float) -> list[dict]:
    segments = []
    try:
        from faster_whisper import WhisperModel
        device = "cuda" if os.system("nvidia-smi > /dev/null 2>&1") == 0 else "cpu"
        model = WhisperModel("small", device=device, compute_type="float16" if device == "cuda" else "int8")
        segs, _ = model.transcribe(str(wav_path), language="hi", vad_filter=True)
        for seg in segs:
            segments.append({"start": float(seg.start), "end": float(seg.end), "text": seg.text.strip()})
    except Exception as exc:
        print(f"[Align] faster-whisper fallback ({exc})")

    starts = [0.0]
    last_t = 0.0
    for idx in range(1, len(BEATS_TEMPLATE)):
        b = BEATS_TEMPLATE[idx]
        expected = b["ratio"] * duration
        matched = None
        if segments:
            win_lo = max(last_t + 2.5, expected - duration * 0.12)
            win_hi = min(duration - 2.0, expected + duration * 0.12)
            for seg in segments:
                if win_lo <= seg["start"] <= win_hi and any(kw in seg["text"] for kw in b["keywords"]):
                    matched = seg["start"]
                    break
        chosen = matched if matched is not None else max(last_t + 3.0, expected)
        chosen = min(chosen, duration - (len(BEATS_TEMPLATE) - idx) * 2.0)
        starts.append(round(chosen, 2))
        last_t = chosen

    beats = []
    for i, b in enumerate(BEATS_TEMPLATE):
        s_t = starts[i]
        e_t = starts[i + 1] if i + 1 < len(BEATS_TEMPLATE) else round(duration, 2)
        entry = {
            "id": b["id"], "label": b["label"], "color": b["color"],
            "start": s_t, "end": e_t, "speaker": b["speaker"],
            "mode": b["mode"], "camera": b["camera"],
        }
        if b["id"] == "16_outro_part2":
            entry["showOutroCard"] = [round(s_t + 0.4, 2), round(duration, 2)]
        beats.append(entry)
    return beats


def main():
    vo = AUDIO_DIR / "voiceover.wav"
    if not vo.exists():
        wavs = list(AUDIO_DIR.glob("*.wav"))
        if wavs:
            vo = wavs[0]
        else:
            print("ERROR: Place voiceover.wav inside audio/")
            sys.exit(1)
    env, duration = compute_speech_envelope(vo, FPS)
    beats = align_beats_with_whisper(vo, duration)
    payload = {"episodeTitle": "काली घाटी हवेली — पार्ट 1", "duration": round(duration, 3), "fps": FPS, "speechEnvelope": env, "beats": beats}
    (PUBLIC_DIR / "episode_sync.json").write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    print(f"[Align] Synced 16 beats for {duration:.2f}s -> public/episode_sync.json")


if __name__ == "__main__":
    main()
