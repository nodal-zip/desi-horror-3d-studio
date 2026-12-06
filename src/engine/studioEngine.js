import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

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
 * MJH-Calibrated Kali Ghati 3D Engine (v4.0 — Exact 533.09s Audio Lock & Zero Camera Shake)
 * - Smoky midnight teal-forest atmosphere (`#142a29`) with linear fog (near=22, far=148)
 * - ZERO jittery camera shake — rock-steady MJH tripod & smooth editorial dollies
 * - Iconic MJH shots: Through-the-Iron-Bars (359.9s), Cursed Lantern Snuff (388s),
 *   Banyan Footsteps Reaction (419.2s), Yard Sprint -> Metal Drum Rim POV (474.8s),
 *   and Golden Lantern Face Flash Cliffhanger (506s)!
 */
export function createKaliGhatiEngine(container, width = 1280, height = 720, timelineOverride = null) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#142a29');
  scene.fog = new THREE.Fog('#162e2d', 22, 148);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 380);

  const world = createNightWorld(scene);
  const jeepRig = createVintageJeep();
  scene.add(jeepRig.jeep);

  // Seamless Jointless MJH-Style Original Cast
  const chantu = createHumanCharacter({
    name: 'chantu',
    shirtColor: '#d99e1c',
    pantsColor: '#222e3f',
    skinColor: '#d8a67e',
    hairColor: '#21140c',
    glasses: true,
    goatee: true,
    hairStyle: 'textured',
    scale: 1.04,
  });
  const bantu = createHumanCharacter({
    name: 'bantu',
    shirtColor: '#be2a2a',
    pantsColor: '#232e3e',
    skinColor: '#dca982',
    hairColor: '#21160e',
    glasses: true,
    hairStyle: 'textured',
    scale: 0.98,
  });
  const mantu = createHumanCharacter({
    name: 'mantu',
    shirtColor: '#3a4cc4',
    pantsColor: '#1f2836',
    skinColor: '#d4a07a',
    hairColor: '#17110c',
    hairStyle: 'skullcap',
    scale: 1.0,
  });
  const tillu = createHumanCharacter({
    name: 'tillu',
    shirtColor: '#227c72',
    pantsColor: '#222833',
    skinColor: '#d9a780',
    hairColor: '#201610',
    hairStyle: 'textured',
    scale: 0.96,
  });
  const vlogger = createHumanCharacter({
    name: 'vlogger',
    shirtColor: '#20262b',
    pantsColor: '#161b21',
    skinColor: '#cf9b74',
    hairColor: '#15100c',
    mustache: true,
    hairStyle: 'cap',
    isVlogger: true,
    scale: 1.12,
  });
  const ghost = createGhostEntity();

  const castMap = { chantu, bantu, mantu, tillu, vlogger, ghost };
  Object.values(castMap).forEach((c) => scene.add(c.root));

  // Optional custom .glb loader (silent background check only)
  const gltfLoader = new GLTFLoader();
  const customModels = {};
  async function loadCustomGLB(charName, url) {
    const target = castMap[charName];
    if (!target) return false;
    return new Promise((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          const targetH = charName === 'ghost' ? 2.5 : 1.78;
          if (size.y > 0.05) {
            const s = targetH / size.y;
            model.scale.setScalar(s);
            box.setFromObject(model);
            model.position.y = -box.min.y;
          }
          target.root.children.forEach((ch) => (ch.visible = false));
          const wrapper = new THREE.Group();
          wrapper.add(model);
          target.root.add(wrapper);
          let mixer = null;
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            mixer.clipAction(gltf.animations[0]).play();
          }
          customModels[charName] = { wrapper, mixer };
          resolve(true);
        },
        undefined,
        () => resolve(false)
      );
    });
  }

  // 2 Smart Dynamic Lights tracking focal subject (warm lantern/key + clean soft face fill)
  const keyWarmLight = new THREE.PointLight('#ff9a38', 5.8, 19, 1.35);
  scene.add(keyWarmLight);

  const faceRimLight = new THREE.PointLight('#b4e6e2', 3.0, 14, 1.25);
  scene.add(faceRimLight);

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
      const envFps = timeline.envFps || timeline.fps || 30;
      const idx = Math.min(env.length - 1, Math.max(0, Math.floor(t * envFps)));
      return env[idx];
    }
    const pauseGate = Math.sin(t * 0.78) > -0.58 ? 1 : 0;
    return pauseGate * (0.3 + 0.55 * Math.abs(Math.sin(t * 8.4) * Math.cos(t * 3.1)));
  }

  function renderFrame(t, ampOverride = null) {
    const duration = timeline.duration || 533.09;
    const clampedT = Math.max(0, Math.min(duration, t));
    const beat = getActiveBeat(clampedT);
    const beatDur = Math.max(0.001, beat.end - beat.start);
    const p = Math.max(0, Math.min(1, (clampedT - beat.start) / beatDur));
    const easedP = easeEditorialOut(p);
    const speechAmp = getSpeechAmp(clampedT, ampOverride);
    const speaker = getActiveSpeaker(beat, clampedT);

    Object.values(customModels).forEach(({ mixer }) => {
      if (mixer) mixer.setTime(clampedT);
    });

    // Dramatic lightning flash strictly on timed beats
    let flash = 0;
    if (typeof beat.lightningAt === 'number') {
      const dt = p - beat.lightningAt;
      if (dt >= 0 && dt < 0.014) flash = 1.0;
      else if (dt >= 0.024 && dt < 0.038) flash = 0.65;
    }
    world.lightningLight.intensity = flash * 6.0;

    // Gentle candle flicker on all glowing lanterns & pumpkins
    world.lanterns.forEach((ln, i) => {
      if (ln === world.cursedLantern) return;
      const flick = 0.9 + Math.sin(clampedT * (6.2 + i * 0.6) + i * 2.1) * 0.12;
      if (ln.halo) ln.halo.material.opacity = 0.78 * flick;
      if (ln.pool) ln.pool.material.opacity = 0.54 * flick;
    });

    world.mistSprites.forEach((sp) => {
      sp.position.x = sp.userData.baseX + Math.sin(clampedT * sp.userData.speed) * 1.4;
    });

    // Clean defaults
    world.leftGate.rotation.y = 0;
    world.rightGate.rotation.y = 0;
    vlogger.root.visible = false;
    ghost.root.visible = false;
    if (mantu.phoneProp) mantu.phoneProp.visible = false;
    if (world.cursedLantern) {
      world.cursedLantern.group.rotation.set(0, 0, 0);
      world.cursedLantern.glassMat.emissiveIntensity = 3.4;
      if (world.cursedLantern.halo) world.cursedLantern.halo.visible = true;
      if (world.cursedLantern.pool) world.cursedLantern.pool.visible = true;
    }

    // Dynamic camera override for multi-subshot beats (Iron Bars POV, Sprint -> Drum Rim POV, Crane Outro)
    let activeCam = beat.camera;
    let camT = easedP;
    const mode = beat.mode;

    if (mode === 'driving') {
      world.drivingGroup.visible = true;
      world.compoundGroup.visible = false;
      jeepRig.jeep.visible = true;
      jeepRig.jeep.rotation.set(0, 0, 0);
      // Subtle road suspension only on Jeep chassis (camera stays rock-steady!)
      jeepRig.jeep.position.set(
        Math.sin(clampedT * 1.15) * 0.03,
        Math.abs(Math.sin(clampedT * 11.0)) * 0.012,
        0
      );
      jeepRig.steering.rotation.z = Math.sin(clampedT * 1.15) * 0.24;
      jeepRig.wheels.forEach((w) => (w.rotation.x = clampedT * 10.5));
      jeepRig.mainHeadSpot.intensity = 24;
      jeepRig.headLights.forEach((h) => (h.beam.visible = true));

      world.roadTex.map.offset.y = -(clampedT * 1.6) % 1;
      world.roadTex.roughnessMap.offset.y = world.roadTex.map.offset.y;
      world.roadTex.bumpMap.offset.y = world.roadTex.map.offset.y;

      const span = 160;
      world.scrollingItems.forEach((item) => {
        const raw = item.userData.baseZ - clampedT * 13.5;
        item.position.z = (((raw + 115) % span) + span) % span - 115;
      });

      seatCharactersInJeep();
      updateHumanPose(
        chantu,
        clampedT,
        'sit_drive',
        speaker === 'chantu' ? speechAmp : 0,
        beat.id.includes('roast') || beat.id.includes('amavas') ? 'smug' : 'normal',
        beat.id.includes('roast') ? -0.25 : 0.08
      );
      updateHumanPose(bantu, clampedT, 'sit_passenger', speaker === 'bantu' ? speechAmp : 0, 'worried', -0.22);
      updateHumanPose(mantu, clampedT, 'sit_passenger', speaker === 'mantu' ? speechAmp : 0, 'normal', 0.14);
      updateHumanPose(
        tillu,
        clampedT,
        'sit_passenger',
        speaker === 'tillu' ? speechAmp : 0,
        beat.id.includes('tillu') ? 'angry' : 'worried',
        0.16
      );
      keyWarmLight.color.set('#ffd28c');
      keyWarmLight.intensity = 2.8;
      keyWarmLight.position.set(0.0, 1.88, 1.4);
      faceRimLight.intensity = 3.0;
      faceRimLight.position.set(0.3, 2.35, 2.4);
    } else {
      world.drivingGroup.visible = false;
      world.compoundGroup.visible = true;
      world.roadTex.map.offset.y = 0;

      if (mode === 'gate_arrival') {
        jeepRig.jeep.visible = true;
        // Jeep smoothly brakes to a full stop by 110.9s (exact audio cue!)
        const stopT = easeEditorialOut(Math.min(1, (clampedT - beat.start) / 6.0));
        jeepRig.jeep.position.set(0, 0, lerp(11.5, 2.2, stopT));
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.wheels.forEach((w) => (w.rotation.x = (1 - stopT) * 14));
        jeepRig.mainHeadSpot.intensity = 24;
        jeepRig.headLights.forEach((h) => (h.beam.visible = true));
        seatCharactersInJeep();
        updateHumanPose(chantu, clampedT, 'sit_drive', 0, 'normal', 0);
        updateHumanPose(bantu, clampedT, 'sit_passenger', 0, 'worried', 0);
        updateHumanPose(mantu, clampedT, 'sit_passenger', 0, 'normal', 0);
        updateHumanPose(tillu, clampedT, 'sit_passenger', 0, 'worried', 0);

        // Vlogger already faintly visible near right gate pillar just like MJH 01:15!
        vlogger.root.visible = true;
        vlogger.root.position.set(2.3, 0, -6.5);
        vlogger.root.rotation.y = -0.5;
        updateHumanPose(vlogger, clampedT, 'vlogger_steady', 0, 'normal', 0);

        keyWarmLight.color.set('#ff8d29');
        keyWarmLight.intensity = 10.5;
        keyWarmLight.position.set(0, 3.6, -8.0);
        faceRimLight.intensity = 2.4;
        faceRimLight.position.set(-2.5, 3.0, -3.5);
      } else if (mode === 'gate_jeep_talk') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(0, 0, 2.2);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.mainHeadSpot.intensity = 10;
        jeepRig.headLights.forEach((h) => (h.beam.visible = true));
        seatCharactersInJeep();
        updateHumanPose(chantu, clampedT, 'sit_drive', speaker === 'chantu' ? speechAmp : 0, 'smug', -0.22);
        updateHumanPose(bantu, clampedT, 'sit_passenger', speaker === 'bantu' ? speechAmp : 0, 'worried', 0.32);
        updateHumanPose(mantu, clampedT, 'sit_passenger', 0, 'worried', 0);
        updateHumanPose(tillu, clampedT, 'sit_passenger', 0, 'scared', 0);
        keyWarmLight.color.set('#ffaa44');
        keyWarmLight.intensity = 4.5;
        keyWarmLight.position.set(0.0, 2.1, -0.5);
        faceRimLight.intensity = 3.2;
        faceRimLight.position.set(-0.5, 2.35, 0.2);
      } else if (mode === 'walk_to_gate') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(-2.2, 0, 2.6);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.mainHeadSpot.intensity = 6;
        jeepRig.headLights.forEach((h) => (h.beam.visible = false));

        const walkT = Math.min(1, p * 1.05);
        chantu.root.position.set(lerp(-0.4, -0.45, walkT), 0, lerp(0.5, -5.2, walkT));
        bantu.root.position.set(lerp(-1.45, -1.45, walkT), 0, lerp(0.9, -5.6, walkT));
        mantu.root.position.set(lerp(-1.95, -1.95, walkT), 0, lerp(1.5, -6.4, walkT));
        tillu.root.position.set(lerp(-0.95, -1.05, walkT), 0, lerp(1.6, -6.5, walkT));
        [chantu, bantu, mantu, tillu].forEach((c) => {
          c.root.rotation.y = Math.PI;
          updateHumanPose(c, clampedT, walkT < 0.92 ? 'walk' : 'idle', 0, 'worried', 0);
        });

        vlogger.root.visible = true;
        vlogger.root.position.set(2.05, 0, -6.15);
        vlogger.root.rotation.y = -1.25;
        updateHumanPose(vlogger, clampedT, 'vlogger_steady', 0, 'normal', 0);
        keyWarmLight.color.set('#ff8f2c');
        keyWarmLight.intensity = 10.5;
        keyWarmLight.position.set(0, 3.6, -7.8);
        faceRimLight.intensity = 2.8;
        faceRimLight.position.set(0.2, 2.6, -3.5);
      } else if (mode === 'gate_vlogger') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(-3.2, 0, 3.6);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        jeepRig.mainHeadSpot.intensity = 4;
        jeepRig.headLights.forEach((h) => (h.beam.visible = false));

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
        updateHumanPose(vlogger, clampedT, 'vlogger_steady', speaker === 'vlogger' ? speechAmp : 0, 'smug', 0);
        keyWarmLight.color.set('#ff9232');
        keyWarmLight.intensity = 9.5;
        keyWarmLight.position.set(2.8, 3.4, -7.5);
        faceRimLight.intensity = 3.4;
        faceRimLight.position.set(0.8, 2.3, -3.5);
      } else if (mode === 'gate_huddle') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(3.2, 0, 3.8);
        jeepRig.jeep.rotation.set(0, Math.PI, 0);
        vlogger.root.visible = true;
        vlogger.root.position.set(2.9, 0, -6.8);
        vlogger.root.rotation.y = -0.6;
        updateHumanPose(vlogger, clampedT, 'vlogger_steady', 0, 'normal', 0);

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
        // Mantu pulls out glowing smartphone right at 318.0s ("तब मंटू ने जेब से अपना फोन निकाला")!
        const showPhone = clampedT >= 318.0 && clampedT < 336.0;
        updateHumanPose(
          mantu,
          clampedT,
          showPhone ? 'hold_phone' : speaker === 'mantu' ? 'talk_gesturing' : 'idle',
          speaker === 'mantu' ? speechAmp : 0,
          'worried',
          0
        );
        keyWarmLight.color.set(showPhone ? '#68d0ff' : '#ff9438');
        keyWarmLight.intensity = showPhone ? 6.5 : 8.5;
        keyWarmLight.position.set(-3.2, 2.4, -4.5);
        faceRimLight.intensity = 3.0;
        faceRimLight.position.set(-2.8, 2.3, -2.8);
      } else if (mode === 'gate_open_enter') {
        jeepRig.jeep.visible = true;
        jeepRig.jeep.position.set(-1.5, 0, -2.2);
        jeepRig.jeep.rotation.set(0, Math.PI * 0.88, 0);
        jeepRig.mainHeadSpot.intensity = 2;
        jeepRig.headLights.forEach((h) => (h.beam.visible = false));

        // Gate swings open right at 349.5s–358.0s!
        const gateP = Math.max(0, Math.min(1, (clampedT - 349.5) / 6.5));
        const openAngle = easeEditorialOut(gateP) * 1.25;
        world.leftGate.rotation.y = -openAngle;
        world.rightGate.rotation.y = 0.0; // Right leaf stays closed so friends peer through its vertical iron bars!

        // Friends stand right outside right gate leaf looking through iron bars (exact MJH 05:25!)
        mantu.root.position.set(0.65, 0, -7.35);
        mantu.root.rotation.y = Math.PI;
        bantu.root.position.set(1.45, 0, -7.35);
        bantu.root.rotation.y = Math.PI;
        tillu.root.position.set(2.25, 0, -7.35);
        tillu.root.rotation.y = Math.PI;
        updateHumanPose(bantu, clampedT, 'idle', 0, 'worried', 0);
        updateHumanPose(mantu, clampedT, 'idle', 0, 'worried', 0);
        updateHumanPose(tillu, clampedT, 'idle', 0, 'scared', 0);

        if (clampedT < 353.5) {
          const pp = Math.max(0, (clampedT - 345.8) / 7.7);
          chantu.root.position.set(-0.65, 0, lerp(-7.3, -8.5, pp));
          chantu.root.rotation.y = Math.PI;
          updateHumanPose(chantu, clampedT, clampedT >= 349.5 ? 'push_gate' : 'walk', 0, 'worried', 0);
        } else {
          const wp = Math.min(1, (clampedT - 353.5) / 12.8);
          chantu.root.position.set(lerp(-0.65, 0.0, wp), 0, lerp(-8.5, -16.8, wp));
          chantu.root.rotation.y = Math.PI;
          updateHumanPose(chantu, clampedT, 'walk', 0, 'worried', Math.sin(clampedT * 1.9) * 0.28);
        }

        // At 359.93s ("बाहर खड़े बंटू, मंटू और टिल्लू गेट की सलाखों से...") -> CUT TO MJH 05:25 THROUGH-THE-BARS SHOT!
        if (clampedT >= 359.93) {
          activeCam = {
            from: [1.45, 1.56, -10.55],
            to: [1.45, 1.56, -10.25],
            lookFrom: [1.45, 1.52, -7.2],
            lookTo: [1.45, 1.52, -7.2],
            fov: 38,
          };
          camT = (clampedT - 359.93) / Math.max(0.1, beat.end - 359.93);
          faceRimLight.position.set(1.45, 2.0, -9.2);
          faceRimLight.intensity = 3.8;
        } else {
          faceRimLight.position.set(0.2, 2.5, chantu.root.position.z + 2.5);
          faceRimLight.intensity = 2.6;
        }
        keyWarmLight.color.set('#ff8826');
        keyWarmLight.intensity = 9.0;
        keyWarmLight.position.set(0, 2.4, chantu.root.position.z - 2.0);
      } else if (mode === 'compound_walk') {
        jeepRig.jeep.visible = false;
        world.leftGate.rotation.y = -1.2;

        chantu.root.position.set(0.0, 0, lerp(-16.8, -28.0, p));
        chantu.root.rotation.y = Math.PI;
        updateHumanPose(chantu, clampedT, 'walk', 0, 'worried', Math.sin(clampedT * 1.8) * 0.25);

        // Exact audio cue: lantern shakes violently at 385.0s–388.4s, then SNUFFS OUT at 388.5s ("और बुझ गई")!
        if (world.cursedLantern) {
          if (clampedT >= 384.5 && clampedT < 388.5) {
            const shakeP = Math.sin(((clampedT - 384.5) / 4.0) * Math.PI);
            world.cursedLantern.group.rotation.z = Math.sin(clampedT * 36) * 0.34 * shakeP;
            world.cursedLantern.group.rotation.x = Math.cos(clampedT * 29) * 0.22 * shakeP;
            world.cursedLantern.glassMat.emissiveIntensity = 5.0 * Math.abs(Math.sin(clampedT * 26));
          } else if (clampedT >= 388.5) {
            world.cursedLantern.glassMat.emissiveIntensity = 0.05;
            if (world.cursedLantern.halo) world.cursedLantern.halo.visible = false;
            if (world.cursedLantern.pool) world.cursedLantern.pool.visible = false;
          }
        }
        keyWarmLight.color.set('#ff8624');
        keyWarmLight.intensity = clampedT >= 388.5 ? 3.0 : 8.5;
        keyWarmLight.position.set(2.4, 1.5, -21.0);
        faceRimLight.intensity = 2.6;
        faceRimLight.position.set(1.2, 2.3, chantu.root.position.z + 2.4);
      } else if (mode === 'banyan_tree') {
        jeepRig.jeep.visible = false;
        // Before 419.2s: Chantu cocky checking watch; After 419.2s: hears heavy footsteps & chains -> panics!
        const heardFootsteps = clampedT >= 419.2;
        chantu.root.position.set(0.35, 0, -35.0);
        chantu.root.rotation.y = heardFootsteps ? Math.PI : Math.PI * 0.76;
        updateHumanPose(
          chantu,
          clampedT,
          heardFootsteps ? 'shock_freeze' : clampedT >= 409.0 ? 'talk_gesturing' : 'idle',
          !heardFootsteps && speaker === 'chantu' ? speechAmp : 0,
          heardFootsteps ? 'scared' : clampedT >= 409.0 ? 'smug' : 'worried',
          heardFootsteps ? Math.sin(clampedT * 2.2) * 0.45 : 0
        );
        if (heardFootsteps) {
          // Dramatic tense push-in on Chantu's terrified face as footsteps approach!
          activeCam = {
            from: [1.35, 1.72, -32.6],
            to: [0.95, 1.7, -33.3],
            lookFrom: [0.35, 1.66, -35.0],
            lookTo: [0.35, 1.66, -35.0],
            fov: 35,
          };
          camT = easeEditorialOut((clampedT - 419.2) / (beat.end - 419.2));
        }
        keyWarmLight.color.set('#ff8a28');
        keyWarmLight.intensity = 9.5;
        keyWarmLight.position.set(-1.8, 1.8, -36.8);
        faceRimLight.intensity = 3.0;
        faceRimLight.position.set(1.6, 2.3, -32.8);
      } else if (mode === 'ghost_reveal') {
        jeepRig.jeep.visible = false;
        chantu.root.position.set(0.6, 0, lerp(-35.0, -33.8, Math.max(0, (p - 0.5) / 0.5)));
        chantu.root.rotation.y = Math.PI;
        updateHumanPose(chantu, clampedT, 'shock_freeze', 0, 'scared', 0);

        ghost.root.visible = true;
        ghost.root.position.set(0.2, 0, lerp(-45.5, -38.8, easeEditorialOut(p)));
        ghost.root.rotation.y = 0;
        updateGhostPose(ghost, clampedT);
        keyWarmLight.color.set('#ffaa2e');
        keyWarmLight.intensity = 10.5;
        keyWarmLight.position.set(ghost.root.position.x + 0.5, 2.2, ghost.root.position.z + 1.2);
        faceRimLight.intensity = 3.2;
        faceRimLight.position.set(0.4, 2.6, -36.2);
      } else if (mode === 'sprint_and_hide') {
        jeepRig.jeep.visible = false;
        // 462.73s - 474.87s: Chantu sprints across yard toward rusted metal drum!
        if (clampedT < 474.87) {
          const sp = (clampedT - 462.73) / (474.87 - 462.73);
          chantu.root.position.set(lerp(0.6, 4.15, sp), 0, lerp(-34.2, -27.5, sp));
          chantu.root.rotation.y = 0.5;
          updateHumanPose(chantu, clampedT, sp < 0.82 ? 'run_scared' : 'crouch_hide', 0, 'scared', 0);

          ghost.root.visible = true;
          ghost.root.position.set(lerp(0.2, 1.4, sp), 0, lerp(-38.8, -35.0, sp));
          ghost.root.rotation.y = 0.2;
          updateGhostPose(ghost, clampedT);

          activeCam = {
            from: [0.4, 1.82, -36.2],
            to: [3.2, 1.62, -30.4],
            lookFrom: [1.4, 1.45, -32.6],
            lookTo: [4.2, 1.35, -27.8],
            fov: 48,
          };
          camT = easeEditorialOut(sp);
          keyWarmLight.color.set('#ffbe55');
          keyWarmLight.intensity = 9.0;
          keyWarmLight.position.set(5.5, 3.0, -29.5);
          faceRimLight.position.set(chantu.root.position.x + 1.0, 2.2, chantu.root.position.z + 2.0);
        } else {
          // 474.87s - 484.33s: Exact MJH 07:55 Metal Drum Rim POV as Ghost glides silently past pumpkin!
          const hp = (clampedT - 474.87) / (484.33 - 474.87);
          chantu.root.position.set(4.15, 0, -27.45);
          chantu.root.rotation.y = -2.25;
          updateHumanPose(chantu, clampedT, 'peek_drum', 0, 'scared', -0.18);

          ghost.root.visible = true;
          ghost.root.position.set(lerp(1.4, -4.4, hp), 0, lerp(-35.0, -29.4, hp));
          ghost.root.rotation.y = -0.85;
          updateGhostPose(ghost, clampedT);

          activeCam = beat.camera;
          camT = hp;
          keyWarmLight.color.set('#ffbb50');
          keyWarmLight.intensity = 9.5;
          keyWarmLight.position.set(5.4, 2.8, -29.2);
          faceRimLight.position.set(4.8, 2.0, -25.8);
        }
      } else if (mode === 'cliffhanger_and_outro') {
        jeepRig.jeep.visible = false;
        // 484.33s - 498.80s: Forgot phone panic!
        // 498.80s - 506.00s: Slowly stands up to sneak to gate
        // 506.00s - 515.33s: Heavy breath behind him + bright yellow lantern flash on face!
        // 515.33s - 533.09s: Slow crane pullback + Part 2 CTA!
        const riseT = easeEditorialOut(Math.max(0, Math.min(1, (clampedT - 498.8) / 5.5)));
        chantu.root.position.set(4.2, 0, lerp(-27.45, -27.15, riseT));
        chantu.root.rotation.y = -0.35;

        const scareActive = clampedT >= 506.0;
        const isOutro = clampedT >= 515.33;

        updateHumanPose(
          chantu,
          clampedT,
          scareActive ? 'shock_freeze' : clampedT < 498.8 ? 'talk_gesturing' : 'idle',
          !scareActive && speaker === 'chantu' ? speechAmp : 0,
          scareActive ? 'scared' : 'worried',
          scareActive ? 0 : 0.14
        );

        ghost.root.visible = scareActive;
        if (scareActive) {
          const sp = easeEditorialOut(Math.min(1, (clampedT - 506.0) / 2.2));
          ghost.root.position.set(4.75, 0, lerp(-29.8, -28.6, sp));
          ghost.root.rotation.y = -0.3;
          updateGhostPose(ghost, clampedT);
          keyWarmLight.color.set('#ffaa24');
          keyWarmLight.intensity = lerp(6.0, 16.5, sp);
          keyWarmLight.position.set(3.85, 2.0, -26.2);
        } else {
          keyWarmLight.color.set('#ffbb50');
          keyWarmLight.intensity = 6.5;
          keyWarmLight.position.set(5.4, 2.8, -29.2);
        }

        if (isOutro) {
          activeCam = {
            from: [2.8, 2.1, -23.5],
            to: [0.0, 6.2, -14.5],
            lookFrom: [2.2, 1.9, -29.0],
            lookTo: [0.0, 2.2, -37.0],
            fov: 48,
          };
          camT = easeEditorialOut((clampedT - 515.33) / (duration - 515.33));
        }
        faceRimLight.intensity = 2.8;
        faceRimLight.position.set(3.2, 2.2, -25.6);
      }
    }

    // Rock-steady smooth camera glide (ZERO jittery shake!)
    lerpVec3(activeCam.from, activeCam.to, camT, camPos);
    lerpVec3(activeCam.lookFrom, activeCam.lookTo, camT, camLook);

    camera.fov = activeCam.fov || 42;
    camera.updateProjectionMatrix();
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    renderer.render(scene, camera);

    return { beat, clampedT, duration, flash };
  }

  return {
    renderFrame,
    loadCustomGLB,
    setTimeline(next) {
      if (next && next.beats) timeline = next;
    },
    getTimeline: () => timeline,
    getCanvas: () => renderer.domElement,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    },
    dispose() {
      renderer.dispose();
    },
  };
}
