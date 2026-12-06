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

function createPumpkinFaceTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#c85012';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 22) {
    ctx.fillStyle = 'rgba(65, 18, 4, 0.28)';
    ctx.fillRect(x, 0, 5, size);
  }

  ctx.fillStyle = '#fff08a';
  ctx.shadowColor = '#ff9818';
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

function createGlowingPumpkin({ withLight = true, scale = 1.0, lightIntensity = 10.0, lightDistance = 18 } = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: pumpkinTex,
    emissiveMap: pumpkinTex,
    emissive: '#ff7b14',
    emissiveIntensity: 1.45,
    roughness: 0.65,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), mat);
  body.scale.set(1.14, 0.86, 1.08);
  body.rotation.y = -Math.PI / 2;
  body.position.y = 0.28;
  group.add(body);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.055, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: '#2e4a1e', roughness: 0.9 })
  );
  stem.position.y = 0.56;
  stem.rotation.z = 0.2;
  group.add(stem);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight('#ff8c28', lightIntensity, lightDistance, 1.45);
    light.position.y = 0.52;
    group.add(light);
  }
  group.scale.setScalar(scale);
  return { group, glassMat: mat, light };
}

function createAntiqueLantern({ withLight = true, lightIntensity = 7.5, lightDistance = 16 } = {}) {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#241f1b', roughness: 0.6, metalness: 0.74 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 8), metalMat);
  base.position.y = 0.05;
  group.add(base);

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffd068',
    emissive: '#ff881e',
    emissiveIntensity: 3.1,
    roughness: 0.2,
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.34, 8), glassMat);
  glass.position.y = 0.27;
  group.add(glass);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), metalMat);
    bar.position.set(Math.cos(a) * 0.145, 0.27, Math.sin(a) * 0.145);
    group.add(bar);
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), metalMat);
  roof.position.y = 0.52;
  group.add(roof);

  let light = null;
  if (withLight) {
    light = new THREE.PointLight('#ff9a32', lightIntensity, lightDistance, 1.45);
    light.position.y = 0.4;
    group.add(light);
  }

  return { group, glassMat, light };
}

/**
 * Detailed Indian Vintage Open Jeep (Willys/Mahindra rural style):
 * Rounded hood, 7-slot grille, recessed chrome headlights, split windshield with rear-view mirror & wipers,
 * glowing dashboard dials, roll bar, rear spare wheel, and soft interior fill light.
 */
export function createVintageJeep() {
  const jeep = new THREE.Group();
  jeep.name = 'vintage_jeep';

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#425233', roughness: 0.55, metalness: 0.26 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b201f', roughness: 0.48, metalness: 0.72 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cfd8d6', roughness: 0.2, metalness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#453122', roughness: 0.85 });
  const frameWhite = new THREE.MeshStandardMaterial({ color: '#dfe7e2', roughness: 0.42 });

  // Lower body tub + side steps
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.64, 3.68), bodyMat);
  tub.position.set(0, 0.72, 0);
  tub.castShadow = true;
  tub.receiveShadow = true;
  jeep.add(tub);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 1.4), bodyMat);
  hood.position.set(0, 1.13, 1.12);
  hood.castShadow = true;
  jeep.add(hood);

  // Side fenders & step rails
  [-1, 1].forEach((s) => {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 1.18), bodyMat);
    fender.position.set(s * 0.92, 1.06, 1.12);
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.4), darkMetal);
    step.position.set(s * 1.02, 0.42, -0.15);
    jeep.add(fender, step);
  });

  // 7-slot front grille + bumper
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

  // Rear-mounted spare tire (-Z)
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.24, 18), darkMetal);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 0.98, -1.96);
  jeep.add(spareTire);

  // Split White Windshield Frame + Rear-View Mirror + Wipers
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
  // Rear-view mirror hanging from top center!
  const rvMirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.025), darkMetal);
  rvMirror.position.set(0, 0.25, -0.06);
  wsGroup.add(wsTop, wsBot, wsLeft, wsRight, wsMid, rvMirror);

  // Dashboard with glowing green speedometer dial
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 0.24), darkMetal);
  dash.position.set(0, 1.15, 0.38);
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(0.07, 14),
    new THREE.MeshBasicMaterial({ color: '#6effa6' })
  );
  dial.rotation.y = Math.PI;
  dial.position.set(0.42, 1.18, 0.255);
  jeep.add(dash, dial);

  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 18), darkMetal);
  steering.position.set(0.42, 1.32, 0.18);
  steering.rotation.x = 0.6;
  jeep.add(steering);

  // Rear Roll Bar Hoop
  const rollL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), darkMetal);
  rollL.position.set(-0.88, 1.48, -1.55);
  const rollR = rollL.clone();
  rollR.position.x = 0.88;
  const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), darkMetal);
  rollTop.rotation.z = Math.PI / 2;
  rollTop.position.set(0, 1.94, -1.55);
  jeep.add(rollL, rollR, rollTop);

  // Seats
  const frontBench = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 0.56), seatMat);
  frontBench.position.set(0, 0.92, -0.2);
  const frontBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.14), seatMat);
  frontBack.position.set(0, 1.24, -0.45);
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 0.56), seatMat);
  rearBench.position.set(0, 0.96, -1.12);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.14), seatMat);
  rearBack.position.set(0, 1.28, -1.38);
  jeep.add(frontBench, frontBack, rearBench, rearBack);

  // Soft interior fill light so all 4 friends' faces look clear & cinematic
  const cabinLight = new THREE.PointLight('#bcece6', 3.4, 7.5, 1.2);
  cabinLight.position.set(0, 2.25, 0.95);
  jeep.add(cabinLight);

  // Recessed Chrome-Bezel Headlights + Volumetric Cone Beams
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fff6cc',
    emissive: '#ffe482',
    emissiveIntensity: 3.4,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe9a4',
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const headLights = [];
  [-0.58, 0.58].forEach((x) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20), chromeMat);
    bezel.position.set(x, 1.03, 1.88);
    jeep.add(bezel);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 16), headlightMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 1.03, 1.86);
    jeep.add(bulb);

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 10.5, 20, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(x, 0.95, 7.1);
    jeep.add(beam);

    const spot = new THREE.SpotLight('#ffebaa', 18, 34, Math.PI * 0.25, 0.65, 1.3);
    spot.position.set(x, 1.05, 1.9);
    spot.target.position.set(x * 1.3, 0.1, 15);
    jeep.add(spot, spot.target);
    headLights.push({ spot, beam, bulb });
  });

  // Wheels
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#171a1c', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#7b877c', roughness: 0.35, metalness: 0.65 });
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

  return { jeep, wheels, headLights, steering, seats, cabinLight };
}

/**
 * Builds a wooden roadside utility pole with cross-arm & porcelain insulators (MJH highway signature!)
 */
function createUtilityPole(barkMat) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 8.2, 8), barkMat);
  pole.position.y = 4.1;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), barkMat);
  arm.position.y = 7.4;
  g.add(arm);
  const insMat = new THREE.MeshStandardMaterial({ color: '#8ea8a6', roughness: 0.3 });
  [-0.58, 0, 0.58].forEach((ix) => {
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 8), insMat);
    ins.position.set(ix, 7.52, 0);
    g.add(ins);
  });
  return g;
}

/**
 * Builds the Complete Continuous Night World:
 * - Zero distant pop-out (360° horizon mountain/forest silhouette + seamless 160m highway wrap)
 * - Realistic branching leafy trees + autumn gate foliage
 * - Wooden utility poles & overhead power lines
 * - Kali Ghati brick gate, glowing pumpkins, antique lanterns, 100-year Banyan tree,
 *   dry well with wooden pulley, porch-lit haunted cottage, and galvanized trash drum.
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

  // 1. Deep Atmospheric Sky Dome (radius 260 — never clips!)
  const skyGeo = new THREE.SphereGeometry(260, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color('#0c1e21') },
      midColor: { value: new THREE.Color('#193638') },
      horizonColor: { value: new THREE.Color('#274d4c') },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.02, 0.25, h));
        col = mix(col, topColor, smoothstep(0.25, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Continuous 360° Distant Misty Mountain / Forest Horizon Ring (eliminates empty voids forever!)
  const horizonGeo = new THREE.CylinderGeometry(145, 145, 26, 48, 1, true);
  const hPos = horizonGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    if (hPos.getY(i) > 0) {
      const a = Math.atan2(hPos.getZ(i), hPos.getX(i));
      const ridge = Math.sin(a * 7) * 5.0 + Math.cos(a * 13) * 3.2 + Math.sin(a * 23) * 1.8;
      hPos.setY(i, 12 + ridge);
    }
  }
  horizonGeo.computeVertexNormals();
  const horizonRing = new THREE.Mesh(
    horizonGeo,
    new THREE.MeshBasicMaterial({ color: '#172f31', side: THREE.BackSide })
  );
  horizonRing.position.set(0, 6, -20);
  scene.add(horizonRing);

  // Soft hazy moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 20, 20),
    new THREE.MeshBasicMaterial({ color: '#d8f2ef', fog: false })
  );
  moon.position.set(34, 48, -145);
  scene.add(moon);

  // Balanced Night Lighting (Readable, Cinematic, Zero Pitch-Black Crushes)
  scene.add(new THREE.AmbientLight('#4d7d7a', 0.85));
  scene.add(new THREE.HemisphereLight('#88cbc7', '#25392f', 1.75));

  const moonLight = new THREE.DirectionalLight('#b4e2df', 1.85);
  moonLight.position.set(20, 32, 18);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 110;
  moonLight.shadow.camera.left = -35;
  moonLight.shadow.camera.right = 35;
  moonLight.shadow.camera.top = 35;
  moonLight.shadow.camera.bottom = -35;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  // Vast Continuous Ground Plane (340x340 so horizon never cuts off)
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    color: '#627c69',
    roughness: 0.88,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -30;
  ground.receiveShadow = true;
  scene.add(ground);

  // Continuous Wet Tarmac Road spanning 240m (never terminates in frame!)
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    bumpMap: roadTex.bumpMap,
    bumpScale: 0.04,
    color: '#95a3a1',
    roughness: 0.65,
    metalness: 0.14,
  });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 240), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.02, -35);
  mainRoad.receiveShadow = true;
  scene.add(mainRoad);

  // --- ACT 1 SEAMLESS DRIVING FOREST (Spans z = -115 to +45, 160m wrap beyond fog!) ---
  const drivingGroup = new THREE.Group();
  scene.add(drivingGroup);
  const scrollingItems = [];
  for (let i = 0; i < 36; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const baseZ = -115 + i * 4.5;
    const style = i % 5 === 0 ? 'autumn' : 'forest';
    const tree = createRealisticTree(barkMat, i + 7, style, 1.05 + (i % 3) * 0.24);
    tree.position.set(side * (5.2 + (i % 4) * 2.1), 0, baseZ);
    tree.userData = { baseZ };
    drivingGroup.add(tree);
    scrollingItems.push(tree);
  }
  // Roadside wooden utility poles along right shoulder (authentic Indian forest highway!)
  for (let p = 0; p < 8; p++) {
    const baseZ = -110 + p * 20;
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
    color: '#c48369',
    roughness: 0.85,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: '#2a3438',
    roughness: 0.62,
    metalness: 0.8,
  });

  const gateZ = -8.5;
  const lanterns = [];

  // Brick Gate Pillars topped with Carved Glowing Pumpkins (MJH 02:30 look)
  [-3.8, 3.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 3.55, 1.18), brickMat);
    pillar.position.set(px, 1.775, gateZ);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    compoundGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.42), brickMat);
    cap.position.set(px, 3.65, gateZ);
    compoundGroup.add(cap);

    const pilPumpkin = createGlowingPumpkin({ withLight: true, scale: 1.45, lightIntensity: 12.5, lightDistance: 22 });
    pilPumpkin.group.position.set(px, 3.76, gateZ);
    compoundGroup.add(pilPumpkin.group);
    lanterns.push(pilPumpkin);
  });

  // Ornate Animated Double Iron Gate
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

  // Flanking Brick & Iron Perimeter Walls extending wide into mist
  [-1, 1].forEach((side) => {
    for (let seg = 0; seg < 7; seg++) {
      const fx = side * (6.2 + seg * 3.6);
      const wallBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.92, 0.45), brickMat);
      wallBase.position.set(fx, 0.46, gateZ);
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

  // Glowing Compound Driveway Lanterns & Pumpkins
  let cursedLantern = null;
  const lanternZPositions = [-12.0, -16.5, -21.0, -25.5, -30.0, -34.5];
  lanternZPositions.forEach((lz, idx) => {
    [-2.85, 2.85].forEach((lx) => {
      const isCursed = idx === 2 && lx > 0;
      const item =
        isCursed || idx % 2 === 0
          ? createAntiqueLantern({
              withLight: idx % 2 === 0 || isCursed,
              lightIntensity: isCursed ? 8.5 : 6.2,
              lightDistance: 15,
            })
          : createGlowingPumpkin({
              withLight: idx === 3,
              scale: 1.05,
              lightIntensity: 7.5,
              lightDistance: 14,
            });
      item.group.position.set(lx, 0, lz);
      compoundGroup.add(item.group);
      lanterns.push(item);
      if (isCursed) cursedLantern = item;
    });
  });

  // Colossal 100-Year Banyan Tree at (0, 0, -41.5)
  const banyanTree = createColossalBanyanTree(barkMat);
  banyanTree.position.set(0, 0, -41.5);
  compoundGroup.add(banyanTree);

  // Tree Base Lantern + Pumpkin + Rusted Temple Bell
  const treeLantern = createAntiqueLantern({ withLight: true, lightIntensity: 9.5, lightDistance: 18 });
  treeLantern.group.position.set(-2.0, 0, -37.2);
  compoundGroup.add(treeLantern.group);
  lanterns.push(treeLantern);

  const treePumpkin = createGlowingPumpkin({ withLight: true, scale: 1.15, lightIntensity: 8.5, lightDistance: 16 });
  treePumpkin.group.position.set(2.2, 0, -37.0);
  compoundGroup.add(treePumpkin.group);
  lanterns.push(treePumpkin);

  const rustedBell = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.44, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: '#9c7238', roughness: 0.52, metalness: 0.72, side: THREE.DoubleSide })
  );
  rustedBell.position.set(1.2, 0.2, -36.8);
  rustedBell.rotation.z = 1.1;
  compoundGroup.add(rustedBell);

  // Old Dry Stone Well with Wooden Pulley Arch (story lore!)
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-7.2, 0, -35.0);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.48, 1.18, 18, 1, true), brickMat);
  wellWall.position.y = 0.59;
  const wellVoid = new THREE.Mesh(new THREE.CircleGeometry(1.32, 16), new THREE.MeshBasicMaterial({ color: '#030607' }));
  wellVoid.rotation.x = -Math.PI / 2;
  wellVoid.position.y = 0.96;
  [-1.35, 1.35].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 8), barkMat);
    post.position.set(px, 1.8, 0);
    wellGroup.add(post);
  });
  const wellBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), barkMat);
  wellBeam.rotation.z = Math.PI / 2;
  wellBeam.position.y = 2.85;
  wellGroup.add(wellWall, wellVoid, wellBeam);
  compoundGroup.add(wellGroup);

  // Haunted Haveli / Yard Cottage with Warm Lit Porch & Mullioned Windows (MJH 07:36 & 07:56!)
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(8.8, 0, -29.5);
  cottageGroup.rotation.y = -Math.PI / 2;
  const cottageWallMat = new THREE.MeshStandardMaterial({ color: '#465452', roughness: 0.88 });
  const cottageBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.4, 6.2), cottageWallMat);
  cottageBody.position.y = 2.7;
  cottageBody.receiveShadow = true;
  cottageGroup.add(cottageBody);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(7.2, 2.4, 4),
    new THREE.MeshStandardMaterial({ color: '#242c2c', roughness: 0.92 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 6.55;
  cottageGroup.add(roof);

  // Porch steps & glowing warm doorway light (casts dramatic warm glow onto hiding drum!)
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 1.6), barkMat);
  porchDeck.position.set(0, 0.25, 3.85);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.12), barkMat);
  door.position.set(0, 1.65, 3.12);
  const porchBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#fff3b8', emissive: '#ffcf66', emissiveIntensity: 4.5 })
  );
  porchBulb.position.set(0, 3.05, 3.35);
  const porchLight = new THREE.PointLight('#ffd27d', 11.0, 18, 1.4);
  porchLight.position.set(0, 3.0, 3.8);
  cottageGroup.add(porchDeck, door, porchBulb, porchLight);

  // Glowing mullioned cottage windows
  const winMat = new THREE.MeshStandardMaterial({ color: '#ffdf78', emissive: '#ffbc38', emissiveIntensity: 3.0 });
  const barMat = new THREE.MeshStandardMaterial({ color: '#1b1d1c', roughness: 0.8 });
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

  // Distant Grand Haveli Mansion Silhouette behind the Banyan Tree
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

  // Ribbed Galvanized Metal Drum / Trash Bin for Chantu's Hiding Shot at (4.35, 0, -28.2)
  const drumMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    color: '#637378',
    roughness: 0.58,
    metalness: 0.68,
  });
  const hidingDrum = new THREE.Group();
  hidingDrum.position.set(4.35, 0, -28.2);
  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.06, 22), drumMat);
  drumBody.position.y = 0.53;
  drumBody.castShadow = true;
  drumBody.receiveShadow = true;
  const drumLid = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.5, 0.08, 22), drumMat);
  drumLid.position.y = 1.08;
  const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.06), drumMat);
  lidHandle.position.y = 1.15;
  hidingDrum.add(drumBody, drumLid, lidHandle);
  [0.28, 0.56, 0.84].forEach((ry) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.02, 8, 24), drumMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    hidingDrum.add(rib);
  });
  compoundGroup.add(hidingDrum);

  // Rich Layered Compound Trees (Autumn trees flanking the gate just like MJH 02:36 + Deep forest trees around yard!)
  const compoundTreeCoords = [
    [-6.2, -5.8, 'autumn', 1.15],
    [6.4, -6.2, 'autumn', 1.2],
    [-8.4, -12.5, 'forest', 1.25],
    [8.6, -13.5, 'autumn', 1.18],
    [-10.2, -21.5, 'forest', 1.3],
    [10.8, -20.5, 'forest', 1.2],
    [-11.5, -31.0, 'forest', 1.35],
    [-14.0, -42.0, 'forest', 1.4],
    [13.0, -40.5, 'forest', 1.35],
    [-10.5, 3.0, 'forest', 1.25],
    [10.2, 3.8, 'autumn', 1.2],
    [-16.0, -18.0, 'forest', 1.45],
    [16.5, -18.0, 'forest', 1.45],
    [-18.0, -36.0, 'forest', 1.5],
    [18.0, -36.0, 'forest', 1.5],
    [0.0, -64.0, 'forest', 1.6],
    [-15.0, -64.0, 'forest', 1.5],
    [15.0, -62.0, 'forest', 1.55],
  ];
  compoundTreeCoords.forEach(([tx, tz, style, sc], idx) => {
    const tMesh = createRealisticTree(barkMat, idx * 11 + 5, style, sc);
    tMesh.position.set(tx, 0, tz);
    compoundGroup.add(tMesh);
  });

  // Soft Drifting Low Ground Mist
  const mistSprites = [];
  for (let i = 0; i < 20; i++) {
    const spMat = new THREE.SpriteMaterial({
      map: fogSpriteTex,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    const sx = ((i * 8.1) % 28) - 14;
    const sz = -48 + i * 2.6;
    sp.position.set(sx, 1.3 + (i % 3) * 0.5, sz);
    sp.scale.set(11.0 + (i % 4) * 2.2, 4.2, 1);
    sp.userData = { baseX: sx, speed: 0.15 + (i % 4) * 0.04 };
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
  };
}
