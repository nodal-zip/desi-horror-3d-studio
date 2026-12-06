import * as THREE from 'three';
import {
  createWetRoadTextures,
  createBrickTextures,
  createBarkTextures,
  createForestGroundTextures,
  createRustedMetalTextures,
  createFogSpriteTexture,
} from '../textures.js';

/**
 * Glowing Carved Jack-o'-Lantern Pumpkin texture (iconic MJH warm orange horror-comedy pop!)
 */
function createPumpkinFaceTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Rich ribbed pumpkin orange
  ctx.fillStyle = '#c85212';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 24) {
    ctx.fillStyle = 'rgba(70, 22, 4, 0.25)';
    ctx.fillRect(x, 0, 5, size);
  }

  // Glowing carved triangle eyes & jagged grin centered at u=0.5
  ctx.fillStyle = '#fff08a';
  ctx.shadowColor = '#ff9818';
  ctx.shadowBlur = 14;
  // Left & right triangle eyes
  ctx.beginPath();
  ctx.moveTo(96, 118); ctx.lineTo(116, 118); ctx.lineTo(106, 94); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(140, 118); ctx.lineTo(160, 118); ctx.lineTo(150, 94); ctx.closePath(); ctx.fill();
  // Nose
  ctx.beginPath();
  ctx.moveTo(123, 134); ctx.lineTo(133, 134); ctx.lineTo(128, 122); ctx.closePath(); ctx.fill();
  // Zig-zag grin
  ctx.beginPath();
  ctx.moveTo(88, 152);
  ctx.lineTo(104, 166);
  ctx.lineTo(114, 156);
  ctx.lineTo(128, 168);
  ctx.lineTo(142, 156);
  ctx.lineTo(152, 166);
  ctx.lineTo(168, 152);
  ctx.lineTo(156, 182);
  ctx.lineTo(100, 182);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const pumpkinTex = createPumpkinFaceTexture();

function createGlowingPumpkin({ withLight = true, scale = 1.0, lightIntensity = 9.0, lightDistance = 16 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: pumpkinTex,
    emissiveMap: pumpkinTex,
    emissive: '#ff7b14',
    emissiveIntensity: 1.5,
    roughness: 0.65,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), mat);
  body.scale.set(1.12, 0.88, 1.08);
  body.rotation.y = -Math.PI / 2;
  body.position.y = 0.28;
  group.add(body);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.055, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: '#2e4a1e', roughness: 0.9 })
  );
  stem.position.y = 0.58;
  stem.rotation.z = 0.2;
  group.add(stem);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight('#ff8c28', lightIntensity, lightDistance, 1.45);
    light.position.y = 0.48;
    group.add(light);
  }
  group.scale.setScalar(scale);
  return { group, glassMat: mat, light };
}

function createAntiqueLantern({ withLight = true, lightIntensity = 7.5, lightDistance = 15 } = {}) {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#28221e',
    roughness: 0.6,
    metalness: 0.72,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 8), metalMat);
  base.position.y = 0.05;
  group.add(base);

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffd068',
    emissive: '#ff8a1e',
    emissiveIntensity: 3.4,
    roughness: 0.2,
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 8), glassMat);
  glass.position.y = 0.27;
  group.add(glass);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), metalMat);
    bar.position.set(Math.cos(a) * 0.15, 0.27, Math.sin(a) * 0.15);
    group.add(bar);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), metalMat);
  roof.position.y = 0.52;
  group.add(roof);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight('#ff9a32', lightIntensity, lightDistance, 1.45);
    light.position.y = 0.38;
    group.add(light);
  }

  return { group, glassMat, light };
}

/**
 * MJH-style Autumn & Night Forest Trees (warm golden-brown autumn leaves + dark pine foliage)
 */
function createSpookyTree(barkMat, seed = 1, scale = 1.0) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 4.6, 8), barkMat);
  trunk.position.y = 2.3;
  trunk.rotation.z = Math.sin(seed * 3.1) * 0.05;
  trunk.castShadow = true;
  tree.add(trunk);

  const isAutumn = seed % 2 === 0;
  const leafMat = new THREE.MeshStandardMaterial({
    color: isAutumn ? '#7b461f' : '#1e3b2f',
    roughness: 0.9,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 + (i % 3) * 0.35, 1), leafMat);
    puff.scale.set(1.25, 0.8, 1.15);
    puff.position.set(Math.cos(a) * 1.15, 4.3 + (i % 2) * 0.85, Math.sin(a) * 1.15);
    tree.add(puff);
  }
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), leafMat);
  crown.scale.set(1.3, 0.85, 1.2);
  crown.position.y = 5.5;
  tree.add(crown);

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Iconic Open Olive-Green Vintage Jeep with Split White Windshield, Headlights & Soft Cabin Fill Light
 */
export function createVintageJeep() {
  const jeep = new THREE.Group();
  jeep.name = 'vintage_jeep';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#465836',
    roughness: 0.58,
    metalness: 0.22,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: '#1e2422',
    roughness: 0.5,
    metalness: 0.65,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#473424', roughness: 0.85 });
  const frameWhite = new THREE.MeshStandardMaterial({ color: '#dce4de', roughness: 0.42 });

  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.64, 3.65), bodyMat);
  tub.position.set(0, 0.72, 0);
  tub.castShadow = true;
  tub.receiveShadow = true;
  jeep.add(tub);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.46, 1.38), bodyMat);
  hood.position.set(0, 1.12, 1.12);
  hood.castShadow = true;
  jeep.add(hood);

  [-1, 1].forEach((s) => {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.15), bodyMat);
    fender.position.set(s * 0.92, 1.05, 1.12);
    jeep.add(fender);
  });

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.1), bodyMat);
  grille.position.set(0, 1.02, 1.82);
  jeep.add(grille);

  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.12), darkMetal);
    slot.position.set(i * 0.15, 1.0, 1.83);
    jeep.add(slot);
  }

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.16, 0.18), darkMetal);
  bumper.position.set(0, 0.58, 1.92);
  jeep.add(bumper);

  // Signature MJH Split White Windshield
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.56, 0.45);
  wsGroup.rotation.x = -0.14;
  jeep.add(wsGroup);

  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.08), frameWhite);
  wsTop.position.y = 0.32;
  const wsBot = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.08), frameWhite);
  wsBot.position.y = -0.22;
  const wsLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.08), frameWhite);
  wsLeft.position.set(-0.89, 0.05, 0);
  const wsRight = wsLeft.clone();
  wsRight.position.x = 0.89;
  const wsMid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.07), frameWhite);
  wsMid.position.set(0, 0.05, 0);
  wsGroup.add(wsTop, wsBot, wsLeft, wsRight, wsMid);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 18), darkMetal);
  steering.position.set(0.42, 1.32, 0.22);
  steering.rotation.x = 0.6;
  jeep.add(steering);

  const frontBench = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.2, 0.55), seatMat);
  frontBench.position.set(0, 0.92, -0.2);
  const frontBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 0.14), seatMat);
  frontBack.position.set(0, 1.24, -0.45);
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.2, 0.55), seatMat);
  rearBench.position.set(0, 0.96, -1.12);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 0.14), seatMat);
  rearBack.position.set(0, 1.28, -1.38);
  jeep.add(frontBench, frontBack, rearBench, rearBack);

  // Dedicated Soft Cabin Fill Light so all 4 characters inside the Jeep are crystal clear (like MJH 00:15!)
  const cabinLight = new THREE.PointLight('#b4e6e2', 3.4, 7.5, 1.2);
  cabinLight.position.set(0, 2.25, 0.95);
  jeep.add(cabinLight);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fff6cc',
    emissive: '#ffe482',
    emissiveIntensity: 3.6,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe9a4',
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const headLights = [];
  [-0.58, 0.58].forEach((x) => {
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), headlightMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 1.03, 1.87);
    jeep.add(bulb);

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 10, 20, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(x, 0.95, 6.85);
    jeep.add(beam);

    const spot = new THREE.SpotLight('#ffebaa', 18, 30, Math.PI * 0.25, 0.65, 1.3);
    spot.position.set(x, 1.05, 1.9);
    spot.target.position.set(x * 1.3, 0.1, 14);
    jeep.add(spot, spot.target);
    headLights.push({ spot, beam, bulb });
  });

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#181b1e', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#7b877c', roughness: 0.4, metalness: 0.6 });
  [
    [-0.98, 0.42, 1.18],
    [0.98, 0.42, 1.18],
    [-0.98, 0.42, -1.15],
    [0.98, 0.42, -1.15],
  ].forEach(([wx, wy, wz]) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12).rotateZ(Math.PI / 2), rimMat);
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

  return { jeep, wheels, headLights, steering, seats };
}

/**
 * MJH-Calibrated Luminous Misty Teal Night World:
 * Bright readable teal fog, warm autumn trees, carved glowing pumpkins & lanterns,
 * haunted Haveli cottage with glowing paned windows, giant Banyan tree, and hiding drum.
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

  // 1. Luminous Misty Teal-Sage Night Sky (matches MJH 00:10, 02:20, 07:53!)
  const skyGeo = new THREE.SphereGeometry(140, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#13282a') },
      midColor: { value: new THREE.Color('#21403e') },
      horizonColor: { value: new THREE.Color('#325b56') },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.04, 0.28, h));
        col = mix(col, topColor, smoothstep(0.28, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Pale glowing moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 20, 20),
    new THREE.MeshBasicMaterial({ color: '#ddf6f4' })
  );
  moon.position.set(22, 32, -88);
  scene.add(moon);

  // Strong Readable Night Lighting (ZERO Pitch Black!)
  scene.add(new THREE.AmbientLight('#5b8e89', 0.85));
  scene.add(new THREE.HemisphereLight('#94d8d2', '#2d4338', 1.85));

  const moonLight = new THREE.DirectionalLight('#bfece8', 1.9);
  moonLight.position.set(16, 28, 16);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 95;
  moonLight.shadow.camera.left = -28;
  moonLight.shadow.camera.right = 28;
  moonLight.shadow.camera.top = 28;
  moonLight.shadow.camera.bottom = -28;
  moonLight.shadow.bias = -0.0006;
  scene.add(moonLight);

  // Damp readable forest green ground
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    color: '#6b8672',
    roughness: 0.88,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -24;
  ground.receiveShadow = true;
  scene.add(ground);

  // Wet asphalt road / grey stone compound driveway
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    bumpMap: roadTex.bumpMap,
    bumpScale: 0.04,
    color: '#9aa8a6',
    roughness: 0.68,
    metalness: 0.14,
  });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 102), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.02, -8);
  mainRoad.receiveShadow = true;
  scene.add(mainRoad);

  // --- ACT 1 DRIVING FOREST ---
  const drivingGroup = new THREE.Group();
  scene.add(drivingGroup);
  const scrollingTrees = [];
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const zPos = -48 + i * 3.8;
    const tree = createSpookyTree(barkMat, i + 2, 1.1 + (i % 3) * 0.25);
    tree.position.set(side * (4.8 + (i % 4) * 1.4), 0, zPos);
    drivingGroup.add(tree);
    scrollingTrees.push(tree);
  }

  // --- ACT 2-4 HAUNTED COMPOUND ---
  const compoundGroup = new THREE.Group();
  scene.add(compoundGroup);

  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.09,
    color: '#c9886e',
    roughness: 0.85,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: '#2c363a',
    roughness: 0.65,
    metalness: 0.78,
  });

  const gateZ = -8.5;
  const lanterns = [];

  // Brick Gate Pillars topped with Carved Glowing Pumpkins (signature MJH 02:33 look!)
  [-3.8, 3.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.55, 1.15), brickMat);
    pillar.position.set(px, 1.775, gateZ);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    compoundGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 1.38), brickMat);
    cap.position.set(px, 3.65, gateZ);
    compoundGroup.add(cap);

    const pilPumpkin = createGlowingPumpkin({ withLight: true, scale: 1.45, lightIntensity: 12.0, lightDistance: 20 });
    pilPumpkin.group.position.set(px, 3.76, gateZ);
    compoundGroup.add(pilPumpkin.group);
    lanterns.push(pilPumpkin);
  });

  // Animated Double Iron Gate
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

  // Flanking Fences
  [-1, 1].forEach((side) => {
    for (let seg = 0; seg < 4; seg++) {
      const fx = side * (6.2 + seg * 3.6);
      const wallBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 0.45), brickMat);
      wallBase.position.set(fx, 0.45, gateZ);
      compoundGroup.add(wallBase);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.08), ironMat);
      rail.position.set(fx, 2.7, gateZ);
      compoundGroup.add(rail);

      for (let b = 0; b < 9; b++) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.1, 6), ironMat);
        rod.position.set(fx - 1.6 + b * 0.4, 1.9, gateZ);
        compoundGroup.add(rod);
      }
    }
  });

  // Driveway lined with alternating Glowing Antique Lanterns & Carved Pumpkins
  let cursedLantern = null;
  const lanternZPositions = [-12.0, -16.5, -21.0, -25.5, -30.0, -34.5];
  lanternZPositions.forEach((lz, idx) => {
    [-2.85, 2.85].forEach((lx) => {
      const isCursed = idx === 2 && lx > 0;
      const item =
        isCursed || idx % 2 === 0
          ? createAntiqueLantern({
              withLight: idx % 2 === 0 || isCursed,
              lightIntensity: isCursed ? 8.5 : 6.0,
              lightDistance: 14,
            })
          : createGlowingPumpkin({
              withLight: idx === 3,
              scale: 1.05,
              lightIntensity: 7.5,
              lightDistance: 13,
            });
      item.group.position.set(lx, 0, lz);
      compoundGroup.add(item.group);
      lanterns.push(item);
      if (isCursed) cursedLantern = item;
    });
  });

  // Colossal 100-Year Banyan Tree at (0, 0, -41)
  const banyanGroup = new THREE.Group();
  banyanGroup.position.set(0, 0, -41.0);
  compoundGroup.add(banyanGroup);

  const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.55, 8.8, 14), barkMat);
  mainTrunk.position.y = 4.2;
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  banyanGroup.add(mainTrunk);

  const hollow = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#0a0f10', roughness: 1.0 })
  );
  hollow.scale.set(0.8, 1.6, 0.6);
  hollow.position.set(0, 1.5, 1.95);
  banyanGroup.add(hollow);

  const canopyMat = new THREE.MeshStandardMaterial({ color: '#213c2f', roughness: 0.92 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 6.2, 8), barkMat);
    branch.position.set(Math.cos(a) * 2.6, 6.4 + (i % 2) * 0.9, Math.sin(a) * 2.6);
    branch.rotation.z = -Math.cos(a) * 0.95;
    branch.rotation.x = Math.sin(a) * 0.95;
    banyanGroup.add(branch);

    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8 + (i % 3) * 0.6, 1), canopyMat);
    puff.scale.set(1.3, 0.72, 1.25);
    puff.position.set(Math.cos(a) * 4.4, 8.6 + (i % 2) * 1.1, Math.sin(a) * 4.4);
    banyanGroup.add(puff);

    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 5.2, 6), barkMat);
    vine.position.set(Math.cos(a) * 3.8, 5.2, Math.sin(a) * 3.8);
    banyanGroup.add(vine);
  }
  const topCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), canopyMat);
  topCanopy.scale.set(1.35, 0.72, 1.25);
  topCanopy.position.y = 10.2;
  banyanGroup.add(topCanopy);

  // Tree base glowing lantern + glowing pumpkin + rusted brass bell
  const treeLantern = createAntiqueLantern({ withLight: true, lightIntensity: 9.0, lightDistance: 18 });
  treeLantern.group.position.set(-1.9, 0, -37.5);
  compoundGroup.add(treeLantern.group);
  lanterns.push(treeLantern);

  const treePumpkin = createGlowingPumpkin({ withLight: true, scale: 1.15, lightIntensity: 8.5, lightDistance: 15 });
  treePumpkin.group.position.set(2.1, 0, -37.2);
  compoundGroup.add(treePumpkin.group);
  lanterns.push(treePumpkin);

  const rustedBell = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.44, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: '#9c7238', roughness: 0.55, metalness: 0.7, side: THREE.DoubleSide })
  );
  rustedBell.position.set(1.25, 0.2, -37.0);
  rustedBell.rotation.z = 1.1;
  compoundGroup.add(rustedBell);

  // Old Dry Stone Well
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-6.8, 0, -35.0);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.15, 16, 1, true), brickMat);
  wellWall.position.y = 0.58;
  const wellVoid = new THREE.Mesh(
    new THREE.CircleGeometry(1.3, 16),
    new THREE.MeshBasicMaterial({ color: '#040809' })
  );
  wellVoid.rotation.x = -Math.PI / 2;
  wellVoid.position.y = 0.95;
  wellGroup.add(wellWall, wellVoid);
  compoundGroup.add(wellGroup);

  // Haunted Haveli Cottage right behind the yard with BRIGHT WARM PANED WINDOWS (MJH 07:26 & 07:53!)
  const haveliGroup = new THREE.Group();
  haveliGroup.position.set(-8.5, 0, -47.0);
  const haveliBody = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 7.6, 6.5),
    new THREE.MeshStandardMaterial({ color: '#394745', roughness: 0.9 })
  );
  haveliBody.position.y = 3.8;
  haveliGroup.add(haveliBody);

  const roofMesh = new THREE.Mesh(
    new THREE.ConeGeometry(8.2, 3.2, 4),
    new THREE.MeshStandardMaterial({ color: '#222b2b', roughness: 0.92 })
  );
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.position.y = 9.1;
  haveliGroup.add(roofMesh);

  const winMat = new THREE.MeshStandardMaterial({
    color: '#ffdf78',
    emissive: '#ffb82e',
    emissiveIntensity: 3.2,
  });
  const frameBarMat = new THREE.MeshStandardMaterial({ color: '#1b1d1c', roughness: 0.8 });
  [
    [-2.5, 5.2],
    [2.5, 5.2],
    [2.5, 2.3],
  ].forEach(([wx, wy]) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.65), winMat);
    win.position.set(wx, wy, 3.28);
    haveliGroup.add(win);
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.06), frameBarMat);
    vBar.position.set(wx, wy, 3.31);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.06), frameBarMat);
    hBar.position.set(wx, wy, 3.31);
    haveliGroup.add(vBar, hBar);
  });
  const haveliPorchLight = new THREE.PointLight('#ffbb44', 9.0, 18, 1.4);
  haveliPorchLight.position.set(2.5, 2.8, 4.2);
  haveliGroup.add(haveliPorchLight);
  compoundGroup.add(haveliGroup);

  // Rusted Metal Drum for Chantu's Hiding Shot at (4.35, 0, -28.2)
  const drumMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: '#5c6b70',
    roughness: 0.65,
    metalness: 0.65,
  });
  const hidingDrum = new THREE.Group();
  hidingDrum.position.set(4.35, 0, -28.2);
  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.06, 20), drumMat);
  drumBody.position.y = 0.53;
  drumBody.castShadow = true;
  drumBody.receiveShadow = true;
  hidingDrum.add(drumBody);
  [0.28, 0.56, 0.84].forEach((ry) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.022, 8, 24), drumMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    hidingDrum.add(rib);
  });
  compoundGroup.add(hidingDrum);

  // Surrounding Autumn & Pine Trees
  const compoundTreeCoords = [
    [-7.5, -13], [7.8, -14], [-9.2, -21], [8.6, -22], [-10.0, -29], [9.4, -31],
    [-12.5, -40], [11.5, -39], [-6.5, -5.5], [7.2, -5.2], [-10.5, 2.0], [10.0, 3.2],
  ];
  compoundTreeCoords.forEach(([tx, tz], idx) => {
    const tMesh = createSpookyTree(barkMat, idx * 5 + 2, 1.15 + (idx % 3) * 0.3);
    tMesh.position.set(tx, 0, tz);
    compoundGroup.add(tMesh);
  });

  // Soft Drifting Ground Mist
  const mistSprites = [];
  for (let i = 0; i < 24; i++) {
    const spMat = new THREE.SpriteMaterial({
      map: fogSpriteTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    const sx = ((i * 7.3) % 24) - 12;
    const sz = -44 + i * 2.1;
    sp.position.set(sx, 1.35 + (i % 3) * 0.55, sz);
    sp.scale.set(10.0 + (i % 4) * 2.2, 4.2, 1);
    sp.userData = { baseX: sx, speed: 0.16 + (i % 4) * 0.05 };
    scene.add(sp);
    mistSprites.push(sp);
  }

  return {
    roadTex,
    drivingGroup,
    scrollingTrees,
    compoundGroup,
    leftGate,
    rightGate,
    lanterns,
    cursedLantern,
    mistSprites,
  };
}
