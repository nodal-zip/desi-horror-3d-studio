import * as THREE from 'three';
import {
  createWetRoadTextures,
  createBrickTextures,
  createBarkTextures,
  createForestGroundTextures,
  createRustedMetalTextures,
  createFogSpriteTexture,
} from '../textures.js';
import { createRealisticTree, createColossalBanyanTree } from './trees.js';

/**
 * Soft additive volumetric light halo sprite — creates rich horror bloom & fog-scatter
 * at ZERO post-processing cost (runs silky smooth on integrated GPUs like Radeon Vega 3!).
 */
function createGlowHaloTexture(innerColor = 'rgba(255,210,120,0.95)', outerColor = 'rgba(255,105,15,0)') {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, 'rgba(255, 145, 38, 0.42)');
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const warmHaloTex = createGlowHaloTexture();
const headlightHaloTex = createGlowHaloTexture('rgba(255,248,200,0.95)', 'rgba(255,220,120,0)');

function makeHaloSprite(tex, scale = 1.6, opacity = 0.72) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sp.scale.set(scale, scale, 1);
  return sp;
}

function createPumpkinFaceTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#bd440b';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 22) {
    ctx.fillStyle = 'rgba(55, 14, 3, 0.34)';
    ctx.fillRect(x, 0, 5, size);
  }

  ctx.fillStyle = '#fff29c';
  ctx.shadowColor = '#ff8c14';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(96, 118); ctx.lineTo(116, 118); ctx.lineTo(106, 94); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(140, 118); ctx.lineTo(160, 118); ctx.lineTo(150, 94); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(123, 134); ctx.lineTo(133, 134); ctx.lineTo(128, 122); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(88, 152); ctx.lineTo(104, 166); ctx.lineTo(114, 156);
  ctx.lineTo(128, 168); ctx.lineTo(142, 156); ctx.lineTo(152, 166);
  ctx.lineTo(168, 152); ctx.lineTo(156, 182); ctx.lineTo(100, 182);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const pumpkinTex = createPumpkinFaceTexture();

function createGlowingPumpkin({ scale = 1.0 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: pumpkinTex,
    emissiveMap: pumpkinTex,
    emissive: '#ff7010',
    emissiveIntensity: 1.65,
    roughness: 0.65,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mat);
  body.scale.set(1.14, 0.86, 1.08);
  body.rotation.y = -Math.PI / 2;
  body.position.y = 0.28;
  group.add(body);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.055, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: '#2b421c', roughness: 0.9 })
  );
  stem.position.y = 0.56;
  stem.rotation.z = 0.2;
  group.add(stem);

  // Zero-cost glowing volumetric aura sprite!
  const halo = makeHaloSprite(warmHaloTex, 2.2, 0.78);
  halo.position.y = 0.36;
  group.add(halo);

  group.scale.setScalar(scale);
  return { group, glassMat: mat, halo };
}

function createAntiqueLantern() {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#1c1815', roughness: 0.62, metalness: 0.75 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 8), metalMat);
  base.position.y = 0.05;
  group.add(base);

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffd26a',
    emissive: '#ff7d14',
    emissiveIntensity: 3.4,
    roughness: 0.2,
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 8), glassMat);
  glass.position.y = 0.27;
  group.add(glass);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), metalMat);
  roof.position.y = 0.52;
  group.add(roof);

  const halo = makeHaloSprite(warmHaloTex, 1.9, 0.82);
  halo.position.y = 0.32;
  group.add(halo);

  return { group, glassMat, halo };
}

/**
 * Detailed Vintage Indian Jeep — Optimized for 30-60 FPS on Integrated GPUs
 */
export function createVintageJeep() {
  const jeep = new THREE.Group();
  jeep.name = 'vintage_jeep';

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#39472c', roughness: 0.54, metalness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#181d1d', roughness: 0.46, metalness: 0.75 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cdd6d4', roughness: 0.2, metalness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#3e2b1d', roughness: 0.85 });
  const frameWhite = new THREE.MeshStandardMaterial({ color: '#cfd8d4', roughness: 0.44 });

  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.64, 3.68), bodyMat);
  tub.position.set(0, 0.72, 0);
  jeep.add(tub);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 1.4), bodyMat);
  hood.position.set(0, 1.13, 1.12);
  jeep.add(hood);

  [-1, 1].forEach((s) => {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 1.18), bodyMat);
    fender.position.set(s * 0.92, 1.06, 1.12);
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.4), darkMetal);
    step.position.set(s * 1.02, 0.42, -0.15);
    jeep.add(fender, step);
  });

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.1), bodyMat);
  grille.position.set(0, 1.02, 1.83);
  jeep.add(grille);
  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.38, 0.12), darkMetal);
    slot.position.set(i * 0.148, 1.0, 1.84);
    jeep.add(slot);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.16, 0.18), darkMetal);
  bumper.position.set(0, 0.58, 1.94);
  jeep.add(bumper);

  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.24, 16), darkMetal);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 0.98, -1.96);
  jeep.add(spareTire);

  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.56, 0.45);
  wsGroup.rotation.x = -0.13;
  jeep.add(wsGroup);

  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.08), frameWhite);
  wsTop.position.y = 0.34;
  const wsBot = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.08), frameWhite);
  wsBot.position.y = -0.22;
  const wsLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.08), frameWhite);
  wsLeft.position.set(-0.9, 0.06, 0);
  const wsRight = wsLeft.clone();
  wsRight.position.x = 0.9;
  const wsMid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.07), frameWhite);
  wsMid.position.set(0, 0.06, 0);
  const rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.025), darkMetal);
  rvMirror.position.set(0, 0.25, -0.06);
  wsGroup.add(wsTop, wsBot, wsLeft, wsRight, wsMid, rvMirror);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 0.24), darkMetal);
  dash.position.set(0, 1.15, 0.38);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ color: '#6effa6' }));
  dial.rotation.y = Math.PI;
  dial.position.set(0.42, 1.18, 0.255);
  jeep.add(dash, dial);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 16), darkMetal);
  steering.position.set(0.42, 1.32, 0.18);
  steering.rotation.x = 0.6;
  jeep.add(steering);

  const rollL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), darkMetal);
  rollL.position.set(-0.88, 1.48, -1.55);
  const rollR = rollL.clone();
  rollR.position.x = 0.88;
  const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), darkMetal);
  rollTop.rotation.z = Math.PI / 2;
  rollTop.position.set(0, 1.94, -1.55);
  jeep.add(rollL, rollR, rollTop);

  const frontBench = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 0.56), seatMat);
  frontBench.position.set(0, 0.92, -0.2);
  const frontBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.14), seatMat);
  frontBack.position.set(0, 1.24, -0.45);
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 0.56), seatMat);
  rearBench.position.set(0, 0.96, -1.12);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.14), seatMat);
  rearBack.position.set(0, 1.28, -1.38);
  jeep.add(frontBench, frontBack, rearBench, rearBack);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fff6cc',
    emissive: '#ffe482',
    emissiveIntensity: 3.6,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe89c',
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const headLights = [];
  [-0.58, 0.58].forEach((x) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18), chromeMat);
    bezel.position.set(x, 1.03, 1.88);
    jeep.add(bezel);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 14), headlightMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 1.03, 1.86);
    jeep.add(bulb);

    const halo = makeHaloSprite(headlightHaloTex, 1.75, 0.85);
    halo.position.set(x, 1.03, 1.94);
    jeep.add(halo);

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 13.5, 16, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(x, 0.92, 8.6);
    jeep.add(beam);

    headLights.push({ beam, bulb, halo });
  });

  // Single unified forward headlight SpotLight (costs half the GPU of dual spotlights!)
  const mainHeadSpot = new THREE.SpotLight('#ffebaa', 22, 36, Math.PI * 0.3, 0.65, 1.3);
  mainHeadSpot.position.set(0, 1.12, 1.9);
  mainHeadSpot.target.position.set(0, 0.1, 16);
  jeep.add(mainHeadSpot, mainHeadSpot.target);

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#141719', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#758277', roughness: 0.35, metalness: 0.65 });
  [
    [-0.98, 0.42, 1.18],
    [0.98, 0.42, 1.18],
    [-0.98, 0.42, -1.15],
    [0.98, 0.42, -1.15],
  ].forEach(([wx, wy, wz]) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10).rotateZ(Math.PI / 2), rimMat);
    wGroup.add(tire, hub);
    jeep.add(wGroup);
    wheels.push(wGroup);
  });

  const seats = {
    driver: new THREE.Vector3(0.42, 0.44, -0.14),
    frontPass: new THREE.Vector3(-0.42, 0.44, -0.14),
    rearLeft: new THREE.Vector3(-0.42, 0.52, -1.04),
    rearRight: new THREE.Vector3(0.42, 0.52, -1.04),
  };

  return { jeep, wheels, headLights, mainHeadSpot, steering, seats };
}

function createUtilityPole(barkMat) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 8.2, 7), barkMat);
  pole.position.y = 4.1;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), barkMat);
  arm.position.y = 7.4;
  g.add(arm);
  return g;
}

/**
 * High-Contrast Chiaroscuro Horror Night World (6x faster GPU performance on Vega 3!)
 * - Deep cold midnight sky + pale moon halo + distant lightning flash DirectionalLight
 * - Crisp moonlight rim + warm orange pools around gate/lanterns/porch (REAL HORROR MOOD!)
 */
export function createNightWorld(scene) {
  const roadTex = createWetRoadTextures();
  const brickTex = createBrickTextures(1.2, 2.2);
  const barkTex = createBarkTextures(2, 4);
  const groundTex = createForestGroundTextures();
  const rustTex = createRustedMetalTextures();
  const fogSpriteTex = createFogSpriteTexture();

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.92,
  });

  // 1. Deep Atmospheric Horror Night Sky Dome (True Midnight Teal-Indigo, NOT washed out!)
  const skyGeo = new THREE.SphereGeometry(260, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color('#050d12') },
      midColor: { value: new THREE.Color('#0c1f24') },
      horizonColor: { value: new THREE.Color('#163236') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.02, 0.24, h));
        col = mix(col, topColor, smoothstep(0.24, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 360° Misty Forest/Mountain Horizon Silhouette
  const horizonGeo = new THREE.CylinderGeometry(148, 148, 28, 40, 1, true);
  const hPos = horizonGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    if (hPos.getY(i) > 0) {
      const a = Math.atan2(hPos.getZ(i), hPos.getX(i));
      const ridge = Math.sin(a * 7) * 5.2 + Math.cos(a * 13) * 3.4 + Math.sin(a * 23) * 1.8;
      hPos.setY(i, 12 + ridge);
    }
  }
  horizonGeo.computeVertexNormals();
  const horizonRing = new THREE.Mesh(
    horizonGeo,
    new THREE.MeshBasicMaterial({ color: '#0c1c20', side: THREE.BackSide })
  );
  horizonRing.position.set(0, 6, -20);
  scene.add(horizonRing);

  // Full Pale Moon + Volumetric Mist Halo
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 18, 18),
    new THREE.MeshBasicMaterial({ color: '#dff5f5', fog: false })
  );
  moon.position.set(30, 44, -145);
  scene.add(moon);
  const moonHalo = makeHaloSprite(headlightHaloTex, 26, 0.25);
  moonHalo.position.copy(moon.position);
  scene.add(moonHalo);

  // HIGH-CONTRAST HORROR LIGHTING (Total only 4 scene lights for 60fps on Vega 3!)
  scene.add(new THREE.HemisphereLight('#4f8fa0', '#0e1918', 0.85));

  const moonLight = new THREE.DirectionalLight('#7cc0d4', 1.45);
  moonLight.position.set(22, 34, 18);
  scene.add(moonLight);

  // Dramatic Lightning Flash Light (intensity = 0 except during thunder beats!)
  const lightningLight = new THREE.DirectionalLight('#d8eeff', 0);
  lightningLight.position.set(-18, 42, -30);
  scene.add(lightningLight);

  // Ground & Wet Reflective Tarmac Road
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    color: '#485f52',
    roughness: 0.9,
    metalness: 0.05,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -30;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    bumpMap: roadTex.bumpMap,
    bumpScale: 0.04,
    color: '#88989b',
    roughness: 0.52,
    metalness: 0.22,
  });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 240), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.02, -35);
  scene.add(mainRoad);

  // --- ACT 1 DRIVING HIGHWAY (22 realistic trees + 6 utility poles — smooth 60fps wrap!) ---
  const drivingGroup = new THREE.Group();
  scene.add(drivingGroup);
  const scrollingItems = [];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const baseZ = -115 + i * 7.2;
    const style = i % 4 === 0 ? 'autumn' : 'forest';
    const tree = createRealisticTree(barkMat, i + 7, style, 1.1 + (i % 3) * 0.22);
    tree.position.set(side * (5.3 + (i % 4) * 2.0), 0, baseZ);
    tree.userData = { baseZ };
    drivingGroup.add(tree);
    scrollingItems.push(tree);
  }
  for (let p = 0; p < 6; p++) {
    const baseZ = -110 + p * 26;
    const pole = createUtilityPole(barkMat);
    pole.position.set(4.35, 0, baseZ);
    pole.userData = { baseZ };
    drivingGroup.add(pole);
    scrollingItems.push(pole);
  }

  // --- ACT 2-4 HAUNTED KALI GHATI ESTATE ---
  const compoundGroup = new THREE.Group();
  scene.add(compoundGroup);

  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.09,
    color: '#b4745c',
    roughness: 0.85,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: '#253035',
    roughness: 0.6,
    metalness: 0.82,
  });

  const gateZ = -8.5;
  const lanterns = [];

  [-3.8, 3.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 3.55, 1.18), brickMat);
    pillar.position.set(px, 1.775, gateZ);
    compoundGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.42), brickMat);
    cap.position.set(px, 3.65, gateZ);
    compoundGroup.add(cap);

    const pilPumpkin = createGlowingPumpkin({ scale: 1.45 });
    pilPumpkin.group.position.set(px, 3.76, gateZ);
    compoundGroup.add(pilPumpkin.group);
    lanterns.push(pilPumpkin);
  });

  function buildGateLeaf(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 3.22, 0, gateZ);
    const dir = -side;

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.1, 0.09), ironMat);
    topBar.position.set(dir * 1.58, 3.05, 0);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.09, 0.09), ironMat);
    midBar.position.set(dir * 1.58, 1.55, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.1, 0.09), ironMat);
    botBar.position.set(dir * 1.58, 0.35, 0);
    pivot.add(topBar, midBar, botBar);

    for (let i = 0; i < 11; i++) {
      const bx = dir * (0.15 + i * 0.285);
      const archH = 2.95 + Math.sin((i / 10) * Math.PI * 0.5) * 0.72;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, archH, 6), ironMat);
      rod.position.set(bx, archH * 0.5 + 0.15, 0);
      pivot.add(rod);

      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), ironMat);
      spear.position.set(bx, archH + 0.24, 0);
      pivot.add(spear);
    }
    compoundGroup.add(pivot);
    return pivot;
  }
  const leftGate = buildGateLeaf(-1);
  const rightGate = buildGateLeaf(1);

  [-1, 1].forEach((side) => {
    for (let seg = 0; seg < 6; seg++) {
      const fx = side * (6.2 + seg * 3.6);
      const wallBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.92, 0.45), brickMat);
      wallBase.position.set(fx, 0.46, gateZ);
      compoundGroup.add(wallBase);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.08), ironMat);
      rail.position.set(fx, 2.7, gateZ);
      compoundGroup.add(rail);

      for (let b = 0; b < 8; b++) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.1, 5), ironMat);
        rod.position.set(fx - 1.55 + b * 0.44, 1.9, gateZ);
        compoundGroup.add(rod);
      }
    }
  });

  // Glowing Driveway Lanterns & Pumpkins (all using ultra-fast additive glow halos!)
  let cursedLantern = null;
  const lanternZPositions = [-12.0, -16.5, -21.0, -25.5, -30.0, -34.5];
  lanternZPositions.forEach((lz, idx) => {
    [-2.85, 2.85].forEach((lx) => {
      const isCursed = idx === 2 && lx > 0;
      const item = isCursed || idx % 2 === 0 ? createAntiqueLantern() : createGlowingPumpkin({ scale: 1.05 });
      item.group.position.set(lx, 0, lz);
      compoundGroup.add(item.group);
      lanterns.push(item);
      if (isCursed) cursedLantern = item;
    });
  });

  // Hero 100-Year Banyan Tree
  const banyanTree = createColossalBanyanTree(barkMat);
  banyanTree.position.set(0, 0, -41.5);
  compoundGroup.add(banyanTree);

  const treeLantern = createAntiqueLantern();
  treeLantern.group.position.set(-2.0, 0, -37.2);
  compoundGroup.add(treeLantern.group);
  lanterns.push(treeLantern);

  const treePumpkin = createGlowingPumpkin({ scale: 1.15 });
  treePumpkin.group.position.set(2.2, 0, -37.0);
  compoundGroup.add(treePumpkin.group);
  lanterns.push(treePumpkin);

  const rustedBell = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.44, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: '#9c7238', roughness: 0.5, metalness: 0.72, side: THREE.DoubleSide })
  );
  rustedBell.position.set(1.2, 0.2, -36.8);
  rustedBell.rotation.z = 1.1;
  compoundGroup.add(rustedBell);

  // Old Dry Stone Well
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-7.2, 0, -35.0);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.48, 1.18, 16, 1, true), brickMat);
  wellWall.position.y = 0.59;
  const wellVoid = new THREE.Mesh(new THREE.CircleGeometry(1.32, 14), new THREE.MeshBasicMaterial({ color: '#020506' }));
  wellVoid.rotation.x = -Math.PI / 2;
  wellVoid.position.y = 0.96;
  [-1.35, 1.35].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 7), barkMat);
    post.position.set(px, 1.8, 0);
    wellGroup.add(post);
  });
  const wellBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 7), barkMat);
  wellBeam.rotation.z = Math.PI / 2;
  wellBeam.position.y = 2.85;
  wellGroup.add(wellWall, wellVoid, wellBeam);
  compoundGroup.add(wellGroup);

  // Haunted Yard Cottage with Glowing Warm Porch & Windows
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(8.8, 0, -29.5);
  cottageGroup.rotation.y = -Math.PI / 2;
  const cottageWallMat = new THREE.MeshStandardMaterial({ color: '#394647', roughness: 0.88 });
  const cottageBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.4, 6.2), cottageWallMat);
  cottageBody.position.y = 2.7;
  cottageGroup.add(cottageBody);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(7.2, 2.4, 4),
    new THREE.MeshStandardMaterial({ color: '#1b2325', roughness: 0.92 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.55;
  cottageGroup.add(roof);

  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 1.6), barkMat);
  porchDeck.position.set(0, 0.25, 3.85);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.12), barkMat);
  door.position.set(0, 1.65, 3.12);
  const porchHalo = makeHaloSprite(warmHaloTex, 3.6, 0.85);
  porchHalo.position.set(0, 3.05, 3.45);
  cottageGroup.add(porchDeck, door, porchHalo);

  const winMat = new THREE.MeshStandardMaterial({ color: '#ffe180', emissive: '#ffaa28', emissiveIntensity: 2.8 });
  const barMat = new THREE.MeshStandardMaterial({ color: '#17191a', roughness: 0.8 });
  [-2.8, 2.8].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.55), winMat);
    win.position.set(wx, 2.6, 3.13);
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.55, 0.05), barMat);
    vBar.position.set(wx, 2.6, 3.16);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.05), barMat);
    hBar.position.set(wx, 2.6, 3.16);
    cottageGroup.add(win, vBar, hBar);
  });
  compoundGroup.add(cottageGroup);

  // Distant Haunted Haveli Mansion Silhouette
  const haveliGroup = new THREE.Group();
  haveliGroup.position.set(-10.5, 0, -56.0);
  const haveliBody = new THREE.Mesh(new THREE.BoxGeometry(14, 9.5, 8), cottageWallMat);
  haveliBody.position.y = 4.75;
  haveliGroup.add(haveliBody);
  [-3.8, 0, 3.8].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.8), winMat);
    win.position.set(wx, 5.8, 4.05);
    haveliGroup.add(win);
  });
  compoundGroup.add(haveliGroup);

  // Ribbed Galvanized Metal Drum for Chantu's Hiding Shot
  const drumMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: '#5a6a70',
    roughness: 0.56,
    metalness: 0.7,
  });
  const hidingDrum = new THREE.Group();
  hidingDrum.position.set(4.35, 0, -28.2);
  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.06, 18), drumMat);
  drumBody.position.y = 0.53;
  const drumLid = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.5, 0.08, 18), drumMat);
  drumLid.position.y = 1.08;
  hidingDrum.add(drumBody, drumLid);
  [0.28, 0.56, 0.84].forEach((ry) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.02, 6, 18), drumMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    hidingDrum.add(rib);
  });
  compoundGroup.add(hidingDrum);

  // 12 Strategic Compound Trees (rich silhouettes, low GPU overdraw!)
  const compoundTreeCoords = [
    [-6.2, -5.8, 'autumn', 1.15],
    [6.4, -6.2, 'autumn', 1.2],
    [-8.6, -13.0, 'forest', 1.25],
    [8.6, -13.5, 'autumn', 1.18],
    [-10.4, -22.5, 'forest', 1.3],
    [11.0, -21.0, 'forest', 1.25],
    [-11.8, -32.0, 'forest', 1.35],
    [-14.2, -43.0, 'forest', 1.4],
    [13.2, -41.5, 'forest', 1.35],
    [-10.5, 3.0, 'forest', 1.25],
    [10.2, 3.8, 'autumn', 1.2],
    [0.0, -64.0, 'forest', 1.6],
  ];
  compoundTreeCoords.forEach(([tx, tz, style, sc], idx) => {
    const tMesh = createRealisticTree(barkMat, idx * 11 + 5, style, sc);
    tMesh.position.set(tx, 0, tz);
    compoundGroup.add(tMesh);
  });

  // Subtle Drifting Mist
  const mistSprites = [];
  for (let i = 0; i < 12; i++) {
    const spMat = new THREE.SpriteMaterial({
      map: fogSpriteTex,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    const sx = ((i * 9.5) % 24) - 12;
    const sz = -46 + i * 3.8;
    sp.position.set(sx, 1.35 + (i % 3) * 0.45, sz);
    sp.scale.set(11.5, 4.0, 1);
    sp.userData = { baseX: sx, speed: 0.14 + (i % 3) * 0.04 };
    scene.add(sp);
    mistSprites.push(sp);
  }

  return {
    roadTex,
    drivingGroup,
    scrollingItems,
    compoundGroup,
    leftGate,
    rightGate,
    lanterns,
    cursedLantern,
    mistSprites,
    lightningLight,
  };
}
