# 🎬 Desi Horror 3D Studio

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/nodal-zip/desi-horror-3d-studio/blob/main/render_colab.ipynb)

100% Free, Zero-Slop **Three.js + Custom GLSL + Headless GPU Render Pipeline** for Indian 3D Horror-Comedy YouTube Episodes.

### Episode 1: काली घाटी हवेली — ₹50,000 का भूतिया चैलेंज (Part 1)

## What's Inside
* **Procedural PBR Materials (`src/textures.js`)**: Wet rainwater-puddle asphalt, weathered mossy brick pillars, gnarled Banyan bark, rusted metal drum & iron gate, tattered alpha-cutout spectral ghost cloak.
* **Articulated Expressive 3D Cast (`src/characters.js`)**: Original MJH-inspired stylized characters (**Chantu, Bantu, Mantu, Tillu, Horror Vlogger**) with eye-blinking, eyebrow moods, real-time speech lip-sync, plus a towering **Kali Ghati Ghost** with wind-rippled cloak, glowing red eyes, and swaying brass lantern.
* **Atmospheric Night World (`src/environment.js`)**: Deep teal exponential night fog, open olive-green vintage Jeep with volumetric headlight cones & split windshield, ornate animated wrought-iron gate, 14 flickering lanterns (with cursed snuff-out lantern), 100-year Banyan tree, dry well, and hiding metal drum.
* **Cinematic Post-Processing (`src/main.js`)**: ACES Filmic tone mapping, selective `UnrealBloomPass`, custom Teal-Shadow / Amber-Highlight horror LUT + vignette + subtle film grain, plus crisp Devanagari vector intro/outro cards.
* **Automatic Hindi Audio Sync & Mastering (`scripts/align_audio.py`)**: Whisper-based Hindi beat alignment, 30fps RMS lip-sync amplitude envelope, synthesized horror SFX (jeep rumble, night wind, iron gate creak, lantern snuff, footsteps, horror booms), crossfaded 2-track BGM with `-3.5dB` speech-pocket EQ & sidechain ducking, mastered to YouTube **`-14 LUFS / -1.0 dBTP`**.

## 1-Click Cloud GPU Render (Recommended)
1. Click **[Open in Google Colab](https://colab.research.google.com/github/nodal-zip/desi-horror-3d-studio/blob/main/render_colab.ipynb)** and select **T4 GPU**.
2. Run Cells 1–3 and upload your 3 audio files (`voiceover.wav`, `Midnight Curiosity.mp3`, `Ghost Encounter.mp3`).
3. Run Cell 4 to generate **`output/contact_sheet.jpg`** (9 storyboard frames in ~15 seconds) for instant visual review.
4. Run Cell 5 to export **`output/Episode1_Kali_Ghati_Haveli_FINAL.mp4`**.

## Local Preview (Windows PowerShell)
```powershell
git clone https://github.com/nodal-zip/desi-horror-3d-studio.git
cd desi-horror-3d-studio
npm install
npm run dev
```
Open `http://localhost:4173` in Chrome to scrub through all 14 scenes live.
