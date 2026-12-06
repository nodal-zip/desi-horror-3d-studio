import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createHumanCharacter, createGhostEntity, updateHumanPose, updateGhostPose } from './characters.js';
import { createVintageJeep, createNightWorld } from './environment.js';
import { DEFAULT_TIMELINE } from './timeline.js';

const params = new URLSearchParams(window.location.search);
const IS_RENDER_MODE = params.get('render') === '1';

const wrap = document.getElementById('canvas-wrap');
const introCard = document.getElementById('intro-card');
const outroCard = document.getElementById('outro-card');
const cinemaFade = document.getElementById('cinema-fade');
const previewHud = document.getElementById('preview-hud');
const btnPlay = document.getElementById('btn-play');
const timeSlider = document.getElementById('time-slider');
const hudTime = document.getElementById('hud-time');
const hudScene = document.getElementById('hud-scene');

if (IS_RENDER_MODE && previewHud) previewHud.classList.add('hidden');

// --- Renderer ---
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: IS_RENDER_MODE,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(IS_RENDER_MODE ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
wrap.appendChild(renderer.domElement);

// --- Scene & Deep Teal Night Fog (Exact MJH Horror Mood) ---
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c2023');
scene.fog = new THREE.FogExp2('#10282b', 0.036);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 220);

// --- Post-Processing: Bloom + Horror Teal/Orange Grade + Vignette + Subtle Film Grain ---
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.52,
  0.65,
  0.76
);
composer.addPass(bloomPass);

const horrorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.42 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle cinematic Teal-Shadow / Warm-Amber-Highlight split toning
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shadowTint = vec3(0.86, 1.02, 1.04);
      vec3 highTint = vec3(1.06, 0.99, 0.92);
      col *= mix(shadowTint, highTint, smoothstep(0.12, 0.72, luma));

      // Gentle contrast curve
      col = smoothstep(vec3(0.015), vec3(0.985), col);

      // Soft cinema vignette
      float d = distance(vUv, vec2(0.5, 0.5));
      float vig = 1.0 - smoothstep(0.42, 0.96, d) * uVignette;
      col *= vig;

      // Very subtle organic film grain
      float grain = (hash(vUv * 900.0 + fract(uTime * 17.3)) - 0.5) * 0.022;
      col += grain;

      gl_FragColor = vec4(max(col, 0.0), tex.a);
    }
  `,
};
const gradePass = new ShaderPass(horrorGradeShader);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// --- Build World, Jeep & Cast ---
const world = createNightWorld(scene);
const jeepRig = createVintageJeep();
scene.add(jeepRig.jeep);

const chantu = createHumanCharacter({
  name: 'chantu',
  shirtColor: '#d99824',
  pantsColor: '#222b35',
  skinColor: '#e0ad86',
  hairColor: '#1a120c',
  goatee: true,
  spikyHair: true,
  scale: 1.04,
  emblem: 'KGH',
});
const bantu = createHumanCharacter({
  name: 'bantu',
  shirtColor: '#b92e2b',
  pantsColor: '#252a30',
  skinColor: '#e4b48e',
  hairColor: '#1c1612',
  glasses: true,
  spikyHair: true,
  scale: 0.97,
  emblem: 'KGH',
});
const mantu = createHumanCharacter({
  name: 'mantu',
  shirtColor: '#235e6d',
  pantsColor: '#1e242b',
  skinColor: '#dca680',
  hairColor: '#17120e',
  spikyHair: false,
  scale: 1.0,
  emblem: 'KGH',
});
const tillu = createHumanCharacter({
  name: 'tillu',
  shirtColor: '#66408f',
  pantsColor: '#252630',
  skinColor: '#e2b28b',
  hairColor: '#201812',
  spikyHair: true,
  scale: 0.95,
  emblem: 'KGH',
});
const vlogger = createHumanCharacter({
  name: 'vlogger',
  shirtColor: '#22282d',
  pantsColor: '#161a1d',
  skinColor: '#d6a078',
  hairColor: '#111111',
  isVlogger: true,
  scale: 1.14,
});
const ghost = createGhostEntity();

const cast = { chantu, bantu, mantu, tillu, vlogger };
Object.values(cast).forEach((c) => scene.add(c.root));
scene.add(ghost.root);

// Dramatic Rim/Fill Light that subtly tracks active scene center so character faces stay clear & readable
const faceKeyLight = new THREE.PointLight('#8ad0d4', 1.6, 9, 1.4);
scene.add(faceKeyLight);

// Extra dramatic cliffhanger lantern flash light
const scareFlashLight = new THREE.PointLight('#ffaa28', 0, 8, 1.3);
scene.add(scareFlashLight);

// --- Helpers ---
function easeEditorialOut(x) {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec3(a, b, t, out = new THREE.Vector3()) {
  return out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
}

function seatCharactersInJeep() {
  const jPos = jeepRig.jeep.position;
  const jRotY = jeepRig.jeep.rotation.y;
  const placeSeat = (char, seatOffset) => {
    const v = seatOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), jRotY);
    char.root.position.copy(jPos).add(v);
    char.root.rotation.set(0, jRotY, 0);
  };
  placeSeat(chantu, jeepRig.seats.driver);
  placeSeat(bantu, jeepRig.seats.frontPass);
  placeSeat(mantu, jeepRig.seats.rearRight);
  placeSeat(tillu, jeepRig.seats.rearLeft);
}

// --- Timeline State (dynamically loads /episode_sync.json if generated by align_audio.py) ---
let TIMELINE = structuredClone(DEFAULT_TIMELINE);

function getSpeechAmpAt(t) {
  const env = TIMELINE.speechEnvelope;
  if (env && env.length > 0) {
    const idx = Math.min(env.length - 1, Math.max(0, Math.floor(t * (TIMELINE.fps || 30))));
    return env[idx];
  }
  // Natural rhythmic fallback speech pattern when previewing without WAV envelope
  const pauseGate = Math.sin(t * 0.75) > -0.62 ? 1 : 0;
  return pauseGate * (0.28 + 0.55 * Math.abs(Math.sin(t * 8.2) * Math.cos(t * 3.1)));
}

function getActiveBeat(t) {
  const beats = TIMELINE.beats;
  for (let i = 0; i < beats.length; i++) {
    if (t >= beats[i].start && t < beats[i].end) return beats[i];
  }
  return beats[beats.length - 1];
}

function getActiveSpeaker(beat, t) {
  if (beat.altSpeakers && beat.altSpeakers.length > 0) {
    let who = beat.altSpeakers[0].who;
    for (const s of beat.altSpeakers) {
      if (t >= s.t) who = s.who;
    }
    return who;
  }
  return beat.speaker || 'narrator';
}

const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();

/**
 * Deterministic master frame renderer — called both in live preview and Puppeteer offline export.
 */
function renderFrame(t) {
  const duration = TIMELINE.duration || 315;
  const clampedT = Math.max(0, Math.min(duration, t));
  const beat = getActiveBeat(clampedT);
  const beatDur = Math.max(0.001, beat.end - beat.start);
  const p = Math.max(0, Math.min(1, (clampedT - beat.start) / beatDur));
  const easedP = easeEditorialOut(p);
  const speechAmp = getSpeechAmpAt(clampedT);
  const speaker = getActiveSpeaker(beat, clampedT);

  gradePass.uniforms.uTime.value = clampedT;
  scareFlashLight.intensity = 0;

  // Flicker all lanterns warmly
  world.lanterns.forEach((ln, i) => {
    if (ln === world.cursedLantern) return;
    const flick = 0.88 + Math.sin(clampedT * (7.5 + i * 0.9) + i * 2.1) * 0.14;
    if (ln.light) ln.light.intensity = (i < 2 ? 7.5 : 4.2) * flick;
    ln.glassMat.emissiveIntensity = 3.4 * flick;
  });

  // Drift mist & fireflies
  world.mistSprites.forEach((sp) => {
    sp.position.x = sp.userData.baseX + Math.sin(clampedT * sp.userData.speed) * 1.8;
  });
  world.motes.position.y = Math.sin(clampedT * 0.8) * 0.25;

  // Defaults
  world.leftGate.rotation.y = 0;
  world.rightGate.rotation.y = 0;
  vlogger.root.visible = false;
  ghost.root.visible = false;
  mantu.phoneProp.visible = false;
  if (world.cursedLantern) {
    world.cursedLantern.group.rotation.set(0, 0, 0);
    world.cursedLantern.glassMat.emissiveIntensity = 3.6;
    if (world.cursedLantern.light) world.cursedLantern.light.intensity = 6.2;
  }

  // --- SCENE MODE CHOREOGRAPHY ---
  const mode = beat.mode;

  if (mode === 'driving') {
    world.drivingGroup.visible = true;
    world.compoundGroup.visible = false;
    jeepRig.jeep.visible = true;
    jeepRig.jeep.rotation.set(0, 0, 0);
    jeepRig.jeep.position.set(
      Math.sin(clampedT * 1.8) * 0.08,
      Math.abs(Math.sin(clampedT * 14.0)) * 0.028,
      0
    );
    jeepRig.steering.rotation.z = Math.sin(clampedT * 1.4) * 0.25;
    jeepRig.wheels.forEach((w) => (w.rotation.x = clampedT * 11.0));
    jeepRig.headLights.forEach((h) => {
      h.spot.intensity = 18;
      h.beam.visible = true;
    });

    // Scroll road texture & roadside trees toward -Z (since Jeep faces +Z)
    world.roadTex.map.offset.y = -(clampedT * 1.65) % 1;
    world.roadTex.roughnessMap.offset.y = world.roadTex.map.offset.y;
    world.roadTex.bumpMap.offset.y = world.roadTex.map.offset.y;
    world.scrollingTrees.forEach((tr, idx) => {
      const span = 92;
      const baseZ = -46 + idx * 3.8;
      let z = ((baseZ - clampedT * 14.0) % span);
      if (z < -48) z += span;
      tr.position.z = z;
    });

    seatCharactersInJeep();
    updateHumanPose(
      chantu,
      clampedT,
      'sit_drive',
      speaker === 'chantu' ? speechAmp : 0,
      beat.id === 'jeep_tillu_roast' ? 'smug' : 'normal',
      beat.id === 'jeep_tillu_roast' ? -0.35 : 0.1
    );
    updateHumanPose(
      bantu,
      clampedT,
      'sit_passenger',
      speaker === 'bantu' ? speechAmp : 0,
      'worried',
      -0.25
    );
    updateHumanPose(
      mantu,
      clampedT,
      'sit_passenger',
      speaker === 'mantu' ? speechAmp : 0,
      'normal',
      0.15
    );
    updateHumanPose(
      tillu,
      clampedT,
      'sit_passenger',
      speaker === 'tillu' ? speechAmp : 0,
      beat.id === 'jeep_tillu_roast' ? 'angry' : 'worried',
      0.22
    );
    faceKeyLight.position.set(0.2, 2.3, 2.4);
  } else {
    // Compound & Gate Acts
    world.drivingGroup.visible = false;
    world.compoundGroup.visible = true;
    world.roadTex.map.offset.y = 0;

    if (mode === 'gate_arrival') {
      jeepRig.jeep.visible = true;
      const stopT = easeEditorialOut(Math.min(1, p * 1.6));
      jeepRig.jeep.position.set(0, 0, lerp(11.5, 2.2, stopT));
      jeepRig.jeep.rotation.set(0, Math.PI, 0); // facing -Z (toward gate!)
      jeepRig.wheels.forEach((w) => (w.rotation.x = (1 - stopT) * 14));
      jeepRig.headLights.forEach((h) => {
        h.spot.intensity = 16;
        h.beam.visible = true;
      });
      seatCharactersInJeep();
      updateHumanPose(chantu, clampedT, 'sit_drive', 0, 'normal', 0);
      updateHumanPose(bantu, clampedT, 'sit_passenger', 0, 'worried', 0);
      updateHumanPose(mantu, clampedT, 'sit_passenger', 0, 'normal', 0);
      updateHumanPose(tillu, clampedT, 'sit_passenger', 0, 'worried', 0);
      faceKeyLight.position.set(0, 3.0, -3.0);
    } else if (mode === 'gate_jeep_talk') {
      jeepRig.jeep.visible = true;
      jeepRig.jeep.position.set(0, 0, 2.2);
      jeepRig.jeep.rotation.set(0, Math.PI, 0);
      jeepRig.headLights.forEach((h) => {
        h.spot.intensity = 10;
        h.beam.visible = true;
      });
      seatCharactersInJeep();
      // Bantu steps slightly out beside front of Jeep on his line
      if (p > 0.65) {
        bantu.root.position.set(1.55, 0, 1.35);
        bantu.root.rotation.y = -Math.PI * 0.72;
        updateHumanPose(bantu, clampedT, 'talk_gesturing', speaker === 'bantu' ? speechAmp : 0, 'worried', 0);
      } else {
        updateHumanPose(bantu, clampedT, 'sit_passenger', speaker === 'bantu' ? speechAmp : 0, 'worried', 0.35);
      }
      updateHumanPose(
        chantu,
        clampedT,
        'sit_drive',
        speaker === 'chantu' ? speechAmp : 0,
        'smug',
        -0.25
      );
      updateHumanPose(mantu, clampedT, 'sit_passenger', 0, 'worried', 0);
      updateHumanPose(tillu, clampedT, 'sit_passenger', 0, 'scared', 0);
      faceKeyLight.position.set(0.0, 2.3, -0.8);
    } else if (mode === 'gate_vlogger') {
      jeepRig.jeep.visible = true;
      jeepRig.jeep.position.set(-2.2, 0, 3.8);
      jeepRig.jeep.rotation.set(0, Math.PI, 0);
      jeepRig.headLights.forEach((h) => {
        h.spot.intensity = 4;
        h.beam.visible = false;
      });

      // Friends standing near gate facing Vlogger
      chantu.root.position.set(-0.2, 0, -4.7);
      chantu.root.rotation.y = 2.4;
      bantu.root.position.set(-1.35, 0, -4.2);
      bantu.root.rotation.y = 2.25;
      mantu.root.position.set(-1.7, 0, -5.2);
      mantu.root.rotation.y = 2.0;
      tillu.root.position.set(-0.85, 0, -3.5);
      tillu.root.rotation.y = 2.3;

      vlogger.root.visible = true;
      vlogger.root.position.set(2.0, 0, -6.2);
      vlogger.root.rotation.y = -0.85;

      updateHumanPose(chantu, clampedT, speaker === 'chantu' ? 'talk_gesturing' : 'idle', speaker === 'chantu' ? speechAmp : 0, 'smug', 0);
      updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
      updateHumanPose(mantu, clampedT, 'idle', 0, 'normal', 0);
      updateHumanPose(tillu, clampedT, 'idle', 0, 'worried', 0);
      updateHumanPose(vlogger, clampedT, 'vlogger_film', speaker === 'vlogger' ? speechAmp : 0, 'smug', 0);
      faceKeyLight.position.set(0.8, 2.5, -4.8);
    } else if (mode === 'gate_huddle') {
      jeepRig.jeep.visible = true;
      jeepRig.jeep.position.set(2.8, 0, 4.0);
      jeepRig.jeep.rotation.set(0, Math.PI, 0);
      vlogger.root.visible = true;
      vlogger.root.position.set(2.8, 0, -6.8);
      vlogger.root.rotation.y = -0.5;
      updateHumanPose(vlogger, clampedT, 'vlogger_film', 0, 'normal', 0);

      // Tight conspiracy huddle off to the left
      chantu.root.position.set(-2.55, 0, -5.1);
      chantu.root.rotation.y = -1.55;
      tillu.root.position.set(-3.95, 0, -4.6);
      tillu.root.rotation.y = 1.25;
      bantu.root.position.set(-3.75, 0, -5.9);
      bantu.root.rotation.y = 2.1;
      mantu.root.position.set(-2.95, 0, -6.15);
      mantu.root.rotation.y = 2.85;

      updateHumanPose(chantu, clampedT, speaker === 'chantu' ? 'talk_gesturing' : 'idle', speaker === 'chantu' ? speechAmp : 0, 'smug', 0);
      updateHumanPose(tillu, clampedT, speaker === 'tillu' ? 'talk_gesturing' : 'idle', speaker === 'tillu' ? speechAmp : 0, 'angry', 0);
      updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
      const showPhone = p > 0.65;
      updateHumanPose(
        mantu,
        clampedT,
        showPhone ? 'hold_phone' : speaker === 'mantu' ? 'talk_gesturing' : 'idle',
        speaker === 'mantu' ? speechAmp : 0,
        'worried',
        0
      );
      faceKeyLight.position.set(-3.3, 2.4, -4.4);
    } else if (mode === 'gate_open_enter') {
      jeepRig.jeep.visible = false;
      // Heavy iron gate swings open slowly
      const openAngle = easeEditorialOut(Math.min(1, p * 1.45)) * 1.32;
      world.leftGate.rotation.y = -openAngle;
      world.rightGate.rotation.y = openAngle * 0.25;

      // 3 friends standing outside peering through the iron bars
      bantu.root.position.set(-2.25, 0, -7.2);
      bantu.root.rotation.y = Math.PI;
      mantu.root.position.set(-1.35, 0, -7.45);
      mantu.root.rotation.y = Math.PI;
      tillu.root.position.set(-0.55, 0, -7.3);
      tillu.root.rotation.y = Math.PI;
      updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
      updateHumanPose(mantu, clampedT, 'idle', 0, 'worried', 0);
      updateHumanPose(tillu, clampedT, 'idle', 0, 'scared', 0);

      // Chantu walks inside compound down the glowing lantern path
      chantu.root.position.set(0.0, 0, lerp(-8.8, -16.5, p));
      chantu.root.rotation.y = Math.PI;
      updateHumanPose(chantu, clampedT, 'walk', 0, 'worried', Math.sin(clampedT * 2.2) * 0.35);
      faceKeyLight.position.set(0, 2.4, chantu.root.position.z + 2.5);
    } else if (mode === 'compound_walk') {
      jeepRig.jeep.visible = false;
      world.leftGate.rotation.y = -1.2;
      bantu.root.position.set(-2.2, 0, -7.4);
      mantu.root.position.set(-1.4, 0, -7.4);
      tillu.root.position.set(-0.6, 0, -7.4);

      chantu.root.position.set(0.0, 0, lerp(-16.5, -28.0, p));
      chantu.root.rotation.y = Math.PI;
      updateHumanPose(chantu, clampedT, 'walk', 0, 'worried', Math.sin(clampedT * 1.9) * 0.25);

      // Cursed lantern violently shakes around p=0.45..0.68 and snuffs out!
      if (world.cursedLantern) {
        if (p > 0.42 && p < 0.68) {
          const shakeIntensity = Math.sin(((p - 0.42) / 0.26) * Math.PI);
          world.cursedLantern.group.rotation.z = Math.sin(clampedT * 38) * 0.34 * shakeIntensity;
          world.cursedLantern.group.rotation.x = Math.cos(clampedT * 31) * 0.22 * shakeIntensity;
          world.cursedLantern.glassMat.emissiveIntensity = 5.0 * Math.abs(Math.sin(clampedT * 28));
        } else if (p >= 0.68) {
          world.cursedLantern.glassMat.emissiveIntensity = 0.05;
          if (world.cursedLantern.light) world.cursedLantern.light.intensity = 0;
        }
      }
      faceKeyLight.position.set(0.5, 2.2, chantu.root.position.z + 2.0);
    } else if (mode === 'banyan_tree') {
      jeepRig.jeep.visible = false;
      bantu.root.position.set(-2.2, 0, -7.4);
      mantu.root.position.set(-1.4, 0, -7.4);
      tillu.root.position.set(-0.6, 0, -7.4);

      chantu.root.position.set(0.15, 0, -35.2);
      chantu.root.rotation.y = Math.PI + Math.sin(p * Math.PI) * 0.45;
      updateHumanPose(
        chantu,
        clampedT,
        p > 0.45 ? 'talk_gesturing' : 'idle',
        speaker === 'chantu' ? speechAmp : 0,
        p > 0.45 ? 'smug' : 'worried',
        0
      );
      faceKeyLight.position.set(0.4, 2.3, -33.2);
    } else if (mode === 'ghost_reveal') {
      jeepRig.jeep.visible = false;
      chantu.root.position.set(0.15, 0, lerp(-35.2, -33.6, Math.max(0, (p - 0.55) / 0.45)));
      chantu.root.rotation.y = Math.PI;
      updateHumanPose(chantu, clampedT, p > 0.45 ? 'shock_freeze' : 'idle', 0, 'scared', 0);

      // Towering Ghost glides out of thick fog with swaying lantern & glowing red eyes!
      ghost.root.visible = true;
      ghost.root.position.set(0.25, 0, lerp(-47.5, -39.2, easeEditorialOut(p)));
      ghost.root.rotation.y = 0; // facing +Z directly toward Chantu & camera!
      updateGhostPose(ghost, clampedT);
      faceKeyLight.position.set(0, 2.4, -37.5);
    } else if (mode === 'drum_hide_pov') {
      jeepRig.jeep.visible = false;
      // Chantu sprints behind the rusted drum (p < 0.25), then crouches & peeks around its edge!
      if (p < 0.25) {
        const rp = p / 0.25;
        chantu.root.position.set(lerp(0.8, 4.35, rp), 0, lerp(-33.5, -27.4, rp));
        chantu.root.rotation.y = 0.55;
        updateHumanPose(chantu, clampedT, 'run_scared', 0, 'scared', 0);
      } else {
        chantu.root.position.set(4.35, 0, -27.45);
        chantu.root.rotation.y = -2.45;
        updateHumanPose(chantu, clampedT, 'peek_drum', 0, 'scared', -0.2);
      }

      // Ghost glides silently across the yard past Chantu's hiding spot
      ghost.root.visible = true;
      ghost.root.position.set(lerp(1.4, -4.5, p), 0, lerp(-36.2, -29.5, p));
      ghost.root.rotation.y = -0.9;
      updateGhostPose(ghost, clampedT);
      faceKeyLight.position.set(4.2, 1.8, -26.4);
    } else if (mode === 'cliffhanger_scare') {
      jeepRig.jeep.visible = false;
      // Chantu stands up thinking ghost left -> suddenly yellow lantern illuminates his face & Ghost appears right behind!
      const riseT = easeEditorialOut(Math.min(1, p * 2.2));
      chantu.root.position.set(4.25, 0, lerp(-27.45, -27.2, riseT));
      chantu.root.rotation.y = -0.35; // facing toward camera & gate!

      const scareMoment = p > 0.62;
      updateHumanPose(
        chantu,
        clampedT,
        scareMoment ? 'shock_freeze' : 'talk_gesturing',
        !scareMoment && speaker === 'chantu' ? speechAmp : 0,
        scareMoment ? 'scared' : 'worried',
        scareMoment ? 0 : 0.15
      );

      ghost.root.visible = scareMoment;
      if (scareMoment) {
        const sp = easeEditorialOut((p - 0.62) / 0.38);
        ghost.root.position.set(4.75, 0, lerp(-29.8, -28.65, sp));
        ghost.root.rotation.y = -0.3;
        updateGhostPose(ghost, clampedT);
        // Harsh yellow lantern beam flooding Chantu's terrified face
        scareFlashLight.position.set(4.1, 1.9, -26.5);
        scareFlashLight.intensity = lerp(0, 14.0, sp);
      }
      faceKeyLight.position.set(3.5, 2.1, -26.2);
    } else if (mode === 'outro_crane') {
      jeepRig.jeep.visible = false;
      chantu.root.position.set(4.25, 0, -27.2);
      chantu.root.rotation.y = -0.35;
      updateHumanPose(chantu, clampedT, 'shock_freeze', 0, 'scared', 0);
      ghost.root.visible = true;
      ghost.root.position.set(4.75, 0, -28.65);
      ghost.root.rotation.y = -0.3;
      updateGhostPose(ghost, clampedT);
      faceKeyLight.position.set(3.5, 2.8, -26.0);
    }
  }

  // --- Camera Interpolation + Organic Handheld Shake ---
  const camCfg = beat.camera;
  lerpVec3(camCfg.from, camCfg.to, easedP, camPos);
  lerpVec3(camCfg.lookFrom, camCfg.lookTo, easedP, camLook);

  if (camCfg.shake && camCfg.shake > 0) {
    const s = camCfg.shake;
    camPos.x += Math.sin(clampedT * 11.7) * s;
    camPos.y += Math.cos(clampedT * 14.3) * s * 0.85;
  }

  camera.fov = camCfg.fov || 45;
  camera.updateProjectionMatrix();
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // --- Clean Vector Intro & Outro Cards + Opening/Closing Cinema Fade ---
  if (beat.showIntroCard) {
    const [s, e] = beat.showIntroCard;
    if (clampedT >= s && clampedT <= e) {
      const fadeIn = Math.min(1, (clampedT - s) / 0.8);
      const fadeOut = Math.min(1, (e - clampedT) / 0.8);
      introCard.style.opacity = String(Math.min(fadeIn, fadeOut));
    } else {
      introCard.style.opacity = '0';
    }
  } else {
    introCard.style.opacity = '0';
  }

  if (beat.showOutroCard) {
    const [s, e] = beat.showOutroCard;
    outroCard.style.opacity = clampedT >= s ? String(Math.min(1, (clampedT - s) / 1.1)) : '0';
  } else {
    outroCard.style.opacity = '0';
  }

  // Soft 0.7s fade-in at episode start
  cinemaFade.style.opacity = clampedT < 0.7 ? String(1 - clampedT / 0.7) : '0';

  composer.render();

  if (!IS_RENDER_MODE && hudTime && hudScene) {
    const m = Math.floor(clampedT / 60);
    const s = Math.floor(clampedT % 60);
    hudTime.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    hudScene.textContent = beat.label;
    timeSlider.value = String(clampedT);
  }
}

// --- Expose Deterministic API for Headless Puppeteer Rendering ---
window.renderFrame = renderFrame;
window.getTimelineMeta = () => ({
  duration: TIMELINE.duration,
  fps: TIMELINE.fps || 30,
  beats: TIMELINE.beats.map((b) => ({ id: b.id, label: b.label, start: b.start, end: b.end })),
});

// Resize support
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
});

// --- Bootstrap: Load /episode_sync.json if generated by align_audio.py ---
async function initStudio() {
  try {
    const res = await fetch('/episode_sync.json', { cache: 'no-store' });
    if (res.ok) {
      const synced = await res.json();
      if (synced && synced.beats && synced.beats.length > 0) {
        TIMELINE = synced;
        console.log(`[Studio] Loaded synced episode timeline (${TIMELINE.duration.toFixed(2)}s)`);
      }
    }
  } catch {
    console.log('[Studio] Using default Episode 1 timeline');
  }

  if (timeSlider) timeSlider.max = String(TIMELINE.duration || 315);

  // Render frame 0 immediately & signal Puppeteer
  renderFrame(0);
  window.__STUDIO_READY__ = true;

  if (!IS_RENDER_MODE) {
    let playing = true;
    let currentT = 0;
    let lastNow = performance.now();

    btnPlay?.addEventListener('click', () => {
      playing = !playing;
      btnPlay.textContent = playing ? 'Pause' : 'Play';
      lastNow = performance.now();
    });
    timeSlider?.addEventListener('input', (e) => {
      currentT = parseFloat(e.target.value);
      renderFrame(currentT);
    });

    function tick(now) {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      if (playing) {
        currentT += dt;
        if (currentT > TIMELINE.duration) currentT = 0;
        renderFrame(currentT);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
}

initStudio();
