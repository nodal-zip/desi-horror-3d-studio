import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createHumanCharacter, createGhostEntity, updateHumanPose, updateGhostPose } from './characters.js';
import { createVintageJeep, createNightWorld } from './environment.js';
import { DEFAULT_TIMELINE } from './timeline.js';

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

/**
 * Mountable, 100% deterministic Three.js Kali Ghati 3D Engine.
 * Works identically inside Remotion Studio, Remotion CLI render, AND Vercel @remotion/player!
 */
export function createKaliGhatiEngine(container, width = 1280, height = 720, timelineOverride = null) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28; // Bright, crisp MJH night readability!

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Luminous misty teal-sage night atmosphere (NO MORE PITCH BLACK!)
  scene.background = new THREE.Color('#224240');
  scene.fog = new THREE.FogExp2('#244542', 0.019);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);

  // Clean selective bloom + subtle MJH color grade (NO muddy dark crush!)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.36, 0.55, 0.84);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uVignette: { value: 0.18 },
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
      uniform float uVignette;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(tDiffuse, vUv);
        vec3 col = tex.rgb;
        float d = distance(vUv, vec2(0.5, 0.5));
        float vig = 1.0 - smoothstep(0.52, 1.02, d) * uVignette;
        col *= vig;
        gl_FragColor = vec4(col, tex.a);
      }
    `,
  });
  composer.addPass(gradePass);
  composer.addPass(new OutputPass());

  const world = createNightWorld(scene);
  const jeepRig = createVintageJeep();
  scene.add(jeepRig.jeep);

  // Original MJH-Grade Cast
  const chantu = createHumanCharacter({
    name: 'chantu',
    shirtColor: '#e8a81c', // Bright mustard yellow
    pantsColor: '#253447',
    skinColor: '#ebb990',
    hairColor: '#21160e',
    glasses: true,
    goatee: true,
    spikyHair: true,
    scale: 1.04,
    emblem: 'KGH',
  });
  const bantu = createHumanCharacter({
    name: 'bantu',
    shirtColor: '#cc2d2d', // Crisp crimson red
    pantsColor: '#253142',
    skinColor: '#eebfa0',
    hairColor: '#231810',
    glasses: true,
    spikyHair: true,
    scale: 0.98,
    emblem: 'KGH',
  });
  const mantu = createHumanCharacter({
    name: 'mantu',
    shirtColor: '#3458cc', // Royal cobalt blue
    pantsColor: '#222b38',
    skinColor: '#e6b189',
    hairColor: '#1a130e',
    spikyHair: false,
    scale: 1.0,
    emblem: 'KGH',
  });
  const tillu = createHumanCharacter({
    name: 'tillu',
    shirtColor: '#278578', // Bright teal
    pantsColor: '#252a36',
    skinColor: '#ebb992',
    hairColor: '#241a12',
    spikyHair: true,
    scale: 0.96,
    emblem: 'KGH',
  });
  const vlogger = createHumanCharacter({
    name: 'vlogger',
    shirtColor: '#2b333b',
    pantsColor: '#1a2026',
    skinColor: '#dea87e',
    hairColor: '#141414',
    isVlogger: true,
    scale: 1.12,
  });
  const ghost = createGhostEntity();

  [chantu, bantu, mantu, tillu, vlogger].forEach((c) => scene.add(c.root));
  scene.add(ghost.root);

  // Strong Front Key Light that ALWAYS illuminates active characters' faces!
  const faceKeyLight = new THREE.PointLight('#d2f4f0', 4.2, 16, 1.2);
  scene.add(faceKeyLight);

  // Warm rim/scare light
  const scareFlashLight = new THREE.PointLight('#ffbb38', 0, 12, 1.2);
  scene.add(scareFlashLight);

  let timeline = timelineOverride || DEFAULT_TIMELINE;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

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

  function getActiveBeat(t) {
    const beats = timeline.beats;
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

  function getSpeechAmp(t, ampOverride) {
    if (typeof ampOverride === 'number') return ampOverride;
    const env = timeline.speechEnvelope;
    if (env && env.length > 0) {
      const idx = Math.min(env.length - 1, Math.max(0, Math.floor(t * (timeline.fps || 30))));
      return env[idx];
    }
    const pauseGate = Math.sin(t * 0.78) > -0.58 ? 1 : 0;
    return pauseGate * (0.3 + 0.55 * Math.abs(Math.sin(t * 8.4) * Math.cos(t * 3.1)));
  }

  function renderFrame(t, ampOverride = null) {
    const duration = timeline.duration || 315;
    const clampedT = Math.max(0, Math.min(duration, t));
    const beat = getActiveBeat(clampedT);
    const beatDur = Math.max(0.001, beat.end - beat.start);
    const p = Math.max(0, Math.min(1, (clampedT - beat.start) / beatDur));
    const easedP = easeEditorialOut(p);
    const speechAmp = getSpeechAmp(clampedT, ampOverride);
    const speaker = getActiveSpeaker(beat, clampedT);

    scareFlashLight.intensity = 0;

    world.lanterns.forEach((ln, i) => {
      if (ln === world.cursedLantern) return;
      const flick = 0.9 + Math.sin(clampedT * (7.2 + i * 0.8) + i * 2.1) * 0.12;
      if (ln.light) ln.light.intensity = (i < 2 ? 12.0 : 7.0) * flick;
    });

    world.mistSprites.forEach((sp) => {
      sp.position.x = sp.userData.baseX + Math.sin(clampedT * sp.userData.speed) * 1.8;
    });

    world.leftGate.rotation.y = 0;
    world.rightGate.rotation.y = 0;
    vlogger.root.visible = false;
    ghost.root.visible = false;
    if (mantu.phoneProp) mantu.phoneProp.visible = false;
    if (world.cursedLantern) {
      world.cursedLantern.group.rotation.set(0, 0, 0);
      world.cursedLantern.glassMat.emissiveIntensity = 3.4;
      if (world.cursedLantern.light) world.cursedLantern.light.intensity = 8.5;
    }

    const mode = beat.mode;

    if (mode === 'driving') {
      world.drivingGroup.visible = true;
      world.compoundGroup.visible = false;
      jeepRig.jeep.visible = true;
      jeepRig.jeep.rotation.set(0, 0, 0);
      jeepRig.jeep.position.set(
        Math.sin(clampedT * 1.8) * 0.06,
        Math.abs(Math.sin(clampedT * 14.0)) * 0.022,
        0
      );
      jeepRig.steering.rotation.z = Math.sin(clampedT * 1.4) * 0.25;
      jeepRig.wheels.forEach((w) => (w.rotation.x = clampedT * 11.0));
      jeepRig.headLights.forEach((h) => {
        h.spot.intensity = 18;
        h.beam.visible = true;
      });

      world.roadTex.map.offset.y = -(clampedT * 1.65) % 1;
      world.roadTex.roughnessMap.offset.y = world.roadTex.map.offset.y;
      world.roadTex.bumpMap.offset.y = world.roadTex.map.offset.y;
      world.scrollingTrees.forEach((tr, idx) => {
        const span = 92;
        const baseZ = -46 + idx * 3.8;
        let z = (baseZ - clampedT * 14.0) % span;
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
        beat.id === 'jeep_tillu_roast' ? -0.35 : 0.12
      );
      updateHumanPose(bantu, clampedT, 'sit_passenger', speaker === 'bantu' ? speechAmp : 0, 'worried', -0.22);
      updateHumanPose(mantu, clampedT, 'sit_passenger', speaker === 'mantu' ? speechAmp : 0, 'normal', 0.14);
      updateHumanPose(
        tillu,
        clampedT,
        'sit_passenger',
        speaker === 'tillu' ? speechAmp : 0,
        beat.id === 'jeep_tillu_roast' ? 'angry' : 'worried',
        0.2
      );
      faceKeyLight.position.set(0.5, 2.35, 3.2);
    } else {
      world.drivingGroup.visible = false;
      world.compoundGroup.visible = true;
      world.roadTex.map.offset.y = 0;

      if (mode === 'gate_arrival') {
        jeepRig.jeep.visible = true;
        const stopT = easeEditorialOut(Math.min(1, p * 1.6));
        jeepRig.jeep.position.set(0, 0, lerp(11.0, 2.2, stopT));
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.wheels.forEach((w) => (w.rotation.x = (1 - stopT) * 14));
        jeepRig.headLights.forEach((h) => {
          h.spot.intensity = 18;
          h.beam.visible = true;
        });
        seatCharactersInJeep();
        updateHumanPose(chantu, clampedT, 'sit_drive', 0, 'normal', 0);
        updateHumanPose(bantu, clampedT, 'sit_passenger', 0, 'worried', 0);
        updateHumanPose(mantu, clampedT, 'sit_passenger', 0, 'normal', 0);
        updateHumanPose(tillu, clampedT, 'sit_passenger', 0, 'worried', 0);
        faceKeyLight.position.set(-2.5, 3.2, -3.5);
      } else if (mode === 'gate_jeep_talk') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(0, 0, 2.2);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.headLights.forEach((h) => {
          h.spot.intensity = 14;
          h.beam.visible = true;
        });
        seatCharactersInJeep();
        if (p > 0.62) {
          bantu.root.position.set(1.55, 0, 1.35);
          bantu.root.rotation.y = -Math.PI * 0.72;
          updateHumanPose(bantu, clampedT, 'talk_gesturing', speaker === 'bantu' ? speechAmp : 0, 'worried', 0);
        } else {
          updateHumanPose(bantu, clampedT, 'sit_passenger', speaker === 'bantu' ? speechAmp : 0, 'worried', 0.35);
        }
        updateHumanPose(chantu, clampedT, 'sit_drive', speaker === 'chantu' ? speechAmp : 0, 'smug', -0.22);
        updateHumanPose(mantu, clampedT, 'sit_passenger', 0, 'worried', 0);
        updateHumanPose(tillu, clampedT, 'sit_passenger', 0, 'scared', 0);
        faceKeyLight.position.set(-0.5, 2.4, -1.6);
      } else if (mode === 'gate_vlogger') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(-3.2, 0, 3.6);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.headLights.forEach((h) => {
          h.spot.intensity = 6;
          h.beam.visible = false;
        });

        // Clean side-by-side 2-shot staging (NO heads blocking camera!)
        chantu.root.position.set(-0.45, 0, -5.4);
        chantu.root.rotation.y = 1.95;
        bantu.root.position.set(-1.45, 0, -5.8);
        bantu.root.rotation.y = 1.7;
        mantu.root.position.set(-1.95, 0, -6.7);
        mantu.root.rotation.y = 1.45;
        tillu.root.position.set(-1.05, 0, -6.9);
        tillu.root.rotation.y = 1.35;

        vlogger.root.visible = true;
        vlogger.root.position.set(2.05, 0, -6.15);
        vlogger.root.rotation.y = -1.25;

        updateHumanPose(chantu, clampedT, speaker === 'chantu' ? 'talk_gesturing' : 'idle', speaker === 'chantu' ? speechAmp : 0, 'smug', 0);
        updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
        updateHumanPose(mantu, clampedT, 'idle', 0, 'normal', 0);
        updateHumanPose(tillu, clampedT, 'idle', 0, 'worried', 0);
        updateHumanPose(vlogger, clampedT, 'vlogger_film', speaker === 'vlogger' ? speechAmp : 0, 'smug', 0);
        faceKeyLight.position.set(0.6, 2.5, -2.5);
      } else if (mode === 'gate_huddle') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(3.2, 0, 3.8);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        vlogger.root.visible = true;
        vlogger.root.position.set(2.9, 0, -6.8);
        vlogger.root.rotation.y = -0.6;
        updateHumanPose(vlogger, clampedT, 'vlogger_film', 0, 'normal', 0);

        // Semi-circle facing camera so ALL 4 faces & Mantu's glowing phone are 100% visible!
        chantu.root.position.set(-2.2, 0, -5.5);
        chantu.root.rotation.y = -0.65;
        mantu.root.position.set(-3.15, 0, -6.2);
        mantu.root.rotation.y = 0.05;
        bantu.root.position.set(-4.15, 0, -6.0);
        bantu.root.rotation.y = 0.55;
        tillu.root.position.set(-4.65, 0, -5.0);
        tillu.root.rotation.y = 1.05;

        updateHumanPose(chantu, clampedT, speaker === 'chantu' ? 'talk_gesturing' : 'idle', speaker === 'chantu' ? speechAmp : 0, 'smug', 0);
        updateHumanPose(tillu, clampedT, speaker === 'tillu' ? 'talk_gesturing' : 'idle', speaker === 'tillu' ? speechAmp : 0, 'angry', 0);
        updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
        const showPhone = p > 0.6;
        updateHumanPose(
          mantu,
          clampedT,
          showPhone ? 'hold_phone' : speaker === 'mantu' ? 'talk_gesturing' : 'idle',
          speaker === 'mantu' ? speechAmp : 0,
          'worried',
          0
        );
        faceKeyLight.position.set(-3.2, 2.5, -2.5);
      } else if (mode === 'gate_open_enter') {
        jeepRig.jeep.visible = false;
        const openAngle = easeEditorialOut(Math.min(1, p * 1.45)) * 1.32;
        world.leftGate.rotation.y = -openAngle;
        world.rightGate.rotation.y = openAngle * 0.25;

        // 3 friends positioned slightly to the left side peering through the bars
        bantu.root.position.set(-2.6, 0, -7.2);
        bantu.root.rotation.y = Math.PI;
        mantu.root.position.set(-1.85, 0, -7.35);
        mantu.root.rotation.y = Math.PI;
        tillu.root.position.set(-1.15, 0, -7.25);
        tillu.root.rotation.y = Math.PI;
        updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
        updateHumanPose(mantu, clampedT, 'idle', 0, 'worried', 0);
        updateHumanPose(tillu, clampedT, 'idle', 0, 'scared', 0);

        chantu.root.position.set(0.15, 0, lerp(-8.8, -16.8, p));
        chantu.root.rotation.y = Math.PI;
        updateHumanPose(chantu, clampedT, 'walk', 0, 'worried', Math.sin(clampedT * 2.2) * 0.35);
        faceKeyLight.position.set(0.2, 2.6, chantu.root.position.z + 2.8);
      } else if (mode === 'compound_walk') {
        jeepRig.jeep.visible = false;
        world.leftGate.rotation.y = -1.2;
        bantu.root.position.set(-2.4, 0, -7.4);
        mantu.root.position.set(-1.6, 0, -7.4);
        tillu.root.position.set(-0.9, 0, -7.4);

        chantu.root.position.set(0.0, 0, lerp(-16.5, -28.0, p));
        chantu.root.rotation.y = Math.PI;
        updateHumanPose(chantu, clampedT, 'walk', 0, 'worried', Math.sin(clampedT * 1.9) * 0.25);

        if (world.cursedLantern) {
          if (p > 0.42 && p < 0.68) {
            const shakeIntensity = Math.sin(((p - 0.42) / 0.26) * Math.PI);
            world.cursedLantern.group.rotation.z = Math.sin(clampedT * 38) * 0.34 * shakeIntensity;
            world.cursedLantern.group.rotation.x = Math.cos(clampedT * 31) * 0.22 * shakeIntensity;
            world.cursedLantern.glassMat.emissiveIntensity = 5.0 * Math.abs(Math.sin(clampedT * 28));
          } else if (p >= 0.68) {
            world.cursedLantern.glassMat.emissiveIntensity = 0.08;
            if (world.cursedLantern.light) world.cursedLantern.light.intensity = 0;
          }
        }
        faceKeyLight.position.set(1.2, 2.4, chantu.root.position.z + 2.4);
      } else if (mode === 'banyan_tree') {
        jeepRig.jeep.visible = false;
        chantu.root.position.set(0.35, 0, -35.0);
        chantu.root.rotation.y = Math.PI * 0.72 + Math.sin(p * Math.PI) * 0.35;
        updateHumanPose(
          chantu,
          clampedT,
          p > 0.42 ? 'talk_gesturing' : 'idle',
          speaker === 'chantu' ? speechAmp : 0,
          p > 0.42 ? 'smug' : 'worried',
          0
        );
        faceKeyLight.position.set(2.2, 2.6, -32.2);
      } else if (mode === 'ghost_reveal') {
        jeepRig.jeep.visible = false;
        chantu.root.position.set(0.6, 0, lerp(-35.0, -33.6, Math.max(0, (p - 0.55) / 0.45)));
        chantu.root.rotation.y = Math.PI;
        updateHumanPose(chantu, clampedT, p > 0.45 ? 'shock_freeze' : 'idle', 0, 'scared', 0);

        // Luminous towering Ghost glides forward clearly lit in the misty compound!
        ghost.root.visible = true;
        ghost.root.position.set(0.2, 0, lerp(-45.0, -38.6, easeEditorialOut(p)));
        ghost.root.rotation.y = 0;
        updateGhostPose(ghost, clampedT);
        faceKeyLight.position.set(0.4, 2.8, -36.5);
      } else if (mode === 'drum_hide_pov') {
        jeepRig.jeep.visible = false;
        if (p < 0.22) {
          const rp = p / 0.22;
          chantu.root.position.set(lerp(0.8, 4.25, rp), 0, lerp(-33.5, -27.4, rp));
          chantu.root.rotation.y = 0.55;
          updateHumanPose(chantu, clampedT, 'run_scared', 0, 'scared', 0);
        } else {
          // Peeking right over the rusted iron drum toward the Ghost (MJH 07:53!)
          chantu.root.position.set(4.15, 0, -27.45);
          chantu.root.rotation.y = -2.25;
          updateHumanPose(chantu, clampedT, 'peek_drum', 0, 'scared', -0.2);
        }

        ghost.root.visible = true;
        ghost.root.position.set(lerp(1.4, -3.8, p), 0, lerp(-35.2, -29.8, p));
        ghost.root.rotation.y = -0.85;
        updateGhostPose(ghost, clampedT);
        faceKeyLight.position.set(4.8, 2.2, -25.8);
      } else if (mode === 'cliffhanger_scare') {
        jeepRig.jeep.visible = false;
        const riseT = easeEditorialOut(Math.min(1, p * 2.2));
        chantu.root.position.set(4.2, 0, lerp(-27.45, -27.2, riseT));
        chantu.root.rotation.y = -0.35;

        const scareMoment = p > 0.58;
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
          const sp = easeEditorialOut((p - 0.58) / 0.42);
          ghost.root.position.set(4.75, 0, lerp(-29.8, -28.65, sp));
          ghost.root.rotation.y = -0.3;
          updateGhostPose(ghost, clampedT);
          scareFlashLight.position.set(3.9, 2.0, -26.2);
          scareFlashLight.intensity = lerp(0, 14.0, sp);
        }
        faceKeyLight.position.set(3.2, 2.3, -25.6);
      } else if (mode === 'outro_crane') {
        jeepRig.jeep.visible = false;
        chantu.root.position.set(4.2, 0, -27.2);
        chantu.root.rotation.y = -0.35;
        updateHumanPose(chantu, clampedT, 'shock_freeze', 0, 'scared', 0);
        ghost.root.visible = true;
        ghost.root.position.set(4.75, 0, -28.65);
        ghost.root.rotation.y = -0.3;
        updateGhostPose(ghost, clampedT);
        faceKeyLight.position.set(3.2, 3.0, -25.5);
      }
    }

    const camCfg = beat.camera;
    lerpVec3(camCfg.from, camCfg.to, easedP, camPos);
    lerpVec3(camCfg.lookFrom, camCfg.lookTo, easedP, camLook);

    if (camCfg.shake && camCfg.shake > 0) {
      const s = camCfg.shake;
      camPos.x += Math.sin(clampedT * 11.7) * s;
      camPos.y += Math.cos(clampedT * 14.3) * s * 0.85;
    }

    camera.fov = camCfg.fov || 44;
    camera.updateProjectionMatrix();
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    composer.render();

    return {
      beat,
      clampedT,
      duration,
    };
  }

  return {
    renderFrame,
    setTimeline(next) {
      if (next && next.beats) timeline = next;
    },
    getTimeline: () => timeline,
    getCanvas: () => renderer.domElement,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    },
    dispose() {
      composer.dispose();
      renderer.dispose();
    },
  };
}
