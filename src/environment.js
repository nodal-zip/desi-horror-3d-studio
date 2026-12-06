import * as THREE from 'three';
import {
  createWetRoadTextures,
  createBrickTextures,
  createBarkTextures,
  createForestGroundTextures,
  createRustedMetalTextures,
  createFogSpriteTexture,
} from './textures.js';

/**
 * Builds an atmospheric hanging/standing antique lantern with glowing amber glass & optional PointLight.
 */
function createAntiqueLantern({ withLight = true, lightIntensity = 5.0, lightDistance = 12 } = {}) {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#201a16',
    roughness: 0.68,
    metalness: 0.72,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 8), metalMat);
  base.position.y = 0.05;
  group.add(base);

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#ffb74d',
    emissive: '#ff7b14',
    emissiveIntensity: 3.6,
    roughness: 0.2,
  });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 8), glassMat);
  glass.position.y = 0.27;
  group.add(glass);

  // Cage vertical bars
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
    light = new THREE.PointLight('#ff8822', lightIntensity, lightDistance, 1.6);
    light.position.y = 0.35;
    group.add(light);
  }

  return { group, glassMat, light };
}

/**
 * Builds a stylized gnarled night forest tree with warm autumn-brown & dark pine foliage clusters.
 */
function createSpookyTree(barkMat, seed = 1, scale = 1.0) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 4.4, 8), barkMat);
  trunk.position.y = 2.2;
  trunk.rotation.z = Math.sin(seed * 3.1) * 0.06;
  trunk.castShadow = true;
  tree.add(trunk);

  const leafMatDark = new THREE.MeshStandardMaterial({
    color: seed % 3 === 0 ? '#4d2b18' : '#13241d',
    roughness: 0.95,
  });

  // Layered branches & organic canopy puffs
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0 + (i % 3) * 0.35, 1), leafMatDark);
    puff.scale.set(1.25, 0.78, 1.15);
    puff.position.set(Math.cos(a) * 1.1, 4.2 + (i % 2) * 0.85, Math.sin(a) * 1.1);
    tree.add(puff);
  }
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), leafMatDark);
  crown.scale.set(1.3, 0.85, 1.2);
  crown.position.y = 5.4;
  tree.add(crown);

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Builds the iconic open olive-green vintage Jeep (with split windshield, grille, headlights + volumetric beams).
 */
export function createVintageJeep() {
  const jeep = new THREE.Group();
  jeep.name = 'vintage_jeep';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#3c4a2e',
    roughness: 0.62,
    metalness: 0.25,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: '#1b1f1e',
    roughness: 0.55,
    metalness: 0.65,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#3b2b1e', roughness: 0.88 });
  const frameWhite = new THREE.MeshStandardMaterial({ color: '#c4ccc6', roughness: 0.45 });

  // Lower chassis tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.64, 3.65), bodyMat);
  tub.position.set(0, 0.72, 0);
  tub.castShadow = true;
  tub.receiveShadow = true;
  jeep.add(tub);

  // Hood (front is +Z in Jeep local space so driving toward camera works naturally)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.46, 1.38), bodyMat);
  hood.position.set(0, 1.12, 1.12);
  hood.castShadow = true;
  jeep.add(hood);

  // Side fenders
  [-1, 1].forEach((s) => {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.15), bodyMat);
    fender.position.set(s * 0.92, 1.05, 1.12);
    jeep.add(fender);
  });

  // Front slotted grille (+Z)
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.1), bodyMat);
  grille.position.set(0, 1.02, 1.82);
  jeep.add(grille);

  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.12), darkMetal);
    slot.position.set(i * 0.15, 1.0, 1.83);
    jeep.add(slot);
  }

  // Front bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.16, 0.18), darkMetal);
  bumper.position.set(0, 0.58, 1.92);
  jeep.add(bumper);

  // Iconic Split Windshield Frame (signature MJH framing!)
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
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.74, 0.5),
    new THREE.MeshPhysicalMaterial({
      color: '#9ac4c8',
      transparent: true,
      opacity: 0.14,
      roughness: 0.1,
    })
  );
  glassPane.position.y = 0.05;
  wsGroup.add(wsTop, wsBot, wsLeft, wsRight, wsMid, glassPane);

  // Steering wheel (right-hand / left-hand visible in front)
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 18), darkMetal);
  steering.position.set(0.42, 1.32, 0.22);
  steering.rotation.x = 0.6;
  jeep.add(steering);

  // Seats (front & rear benches)
  const frontBench = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.2, 0.55), seatMat);
  frontBench.position.set(0, 0.92, -0.2);
  const frontBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 0.14), seatMat);
  frontBack.position.set(0, 1.24, -0.45);
  const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.2, 0.55), seatMat);
  rearBench.position.set(0, 0.96, -1.12);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 0.14), seatMat);
  rearBack.position.set(0, 1.28, -1.38);
  jeep.add(frontBench, frontBack, rearBench, rearBack);

  // Headlights + Volumetric Cone Beams
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fff4c2',
    emissive: '#ffe07a',
    emissiveIntensity: 4.5,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe596',
    transparent: true,
    opacity: 0.11,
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

    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 11, 20, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(x, 0.95, 7.35);
    jeep.add(beam);

    const spot = new THREE.SpotLight('#ffebaa', 18, 28, Math.PI * 0.24, 0.6, 1.4);
    spot.position.set(x, 1.05, 1.9);
    spot.target.position.set(x * 1.4, 0.1, 14);
    jeep.add(spot, spot.target);
    headLights.push({ spot, beam, bulb });
  });

  // 4 Treaded Wheels
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#141618', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#6b756c', roughness: 0.4, metalness: 0.6 });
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

  // Seat mount anchor points inside Jeep
  const seats = {
    driver: new THREE.Vector3(0.42, 0.44, -0.14),
    frontPass: new THREE.Vector3(-0.42, 0.44, -0.14),
    rearLeft: new THREE.Vector3(-0.42, 0.5, -1.04),
    rearRight: new THREE.Vector3(0.42, 0.5, -1.04),
  };

  return { jeep, wheels, headLights, steering, seats };
}

/**
 * Builds the complete Kali Ghati night world:
 * - Sky dome + pale moon + drifting teal ground mist
 * - Driving Road Loop (for Act 1)
 * - Haunted Compound: Brick Gate Pillars, Animated Iron Double Gate, 14 Lanterns (including Cursed Lantern),
 *   100-year Banyan Tree + Rusted Bell, Stone Dry Well, Haunted Haveli silhouette, and Hiding Metal Drum.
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
    roughness: 0.94,
  });

  // 1. Atmospheric Teal Night Sky Dome (Custom GLSL Shader)
  const skyGeo = new THREE.SphereGeometry(140, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#040d10') },
      midColor: { value: new THREE.Color('#0c2124') },
      horizonColor: { value: new THREE.Color('#163639') },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.05, 0.28, h));
        col = mix(col, topColor, smoothstep(0.28, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Pale hazy moon in sky
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 20, 20),
    new THREE.MeshBasicMaterial({ color: '#cbe6e6' })
  );
  moon.position.set(22, 34, -88);
  scene.add(moon);

  // Global night lighting (Moonlight key + cool teal hemisphere fill)
  const hemiLight = new THREE.HemisphereLight('#3b6e74', '#101b19', 0.95);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight('#6da8b0', 1.25);
  moonLight.position.set(16, 28, 12);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 95;
  moonLight.shadow.camera.left = -28;
  moonLight.shadow.camera.right = 28;
  moonLight.shadow.camera.top = 28;
  moonLight.shadow.camera.bottom = -28;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  // Ground plane
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex.map,
    roughness: 0.92,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -24;
  ground.receiveShadow = true;
  scene.add(ground);

  // Wet asphalt road running straight from z = +35 to z = -42
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    bumpMap: roadTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.14,
  });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 96), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.02, -6);
  mainRoad.receiveShadow = true;
  scene.add(mainRoad);

  // --- ACT 1 DRIVING SCENERY GROUP (scrolls past the moving Jeep) ---
  const drivingGroup = new THREE.Group();
  scene.add(drivingGroup);
  const scrollingTrees = [];
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const zPos = -48 + i * 3.8;
    const tree = createSpookyTree(barkMat, i + 3, 1.05 + (i % 3) * 0.25);
    tree.position.set(side * (5.0 + (i % 4) * 1.45), 0, zPos);
    drivingGroup.add(tree);
    scrollingTrees.push(tree);
  }

  // --- ACT 2-4 HAUNTED COMPOUND WORLD ---
  const compoundGroup = new THREE.Group();
  scene.add(compoundGroup);

  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex.map,
    bumpMap: brickTex.bumpMap,
    bumpScale: 0.09,
    roughness: 0.88,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    roughnessMap: rustTex.roughnessMap,
    color: '#343b3e',
    roughness: 0.75,
    metalness: 0.78,
  });

  // Gate Brick Pillars at z = -8.5
  const gateZ = -8.5;
  const lanterns = [];

  [-3.8, 3.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.7, 1.15), brickMat);
    pillar.position.set(px, 1.85, gateZ);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    compoundGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 1.36), brickMat);
    cap.position.set(px, 3.78, gateZ);
    compoundGroup.add(cap);

    // Glowing Pillar Lanterns
    const pilLantern = createAntiqueLantern({ withLight: true, lightIntensity: 7.5, lightDistance: 15 });
    pilLantern.group.position.set(px, 3.9, gateZ);
    pilLantern.group.scale.setScalar(1.35);
    compoundGroup.add(pilLantern.group);
    lanterns.push(pilLantern);
  });

  // Ornate Wrought-Iron Double Gate (animated pivots)
  function buildGateLeaf(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 3.22, 0, gateZ);
    const dir = -side; // grows toward center (x = 0)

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
      rod.castShadow = true;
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

  // Flanking spiked boundary fences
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

  // Symmetrical driveway lanterns lining both sides inside the compound
  let cursedLantern = null;
  const lanternZPositions = [-12.0, -16.5, -21.0, -25.5, -30.0, -34.5];
  lanternZPositions.forEach((lz, idx) => {
    [-2.85, 2.85].forEach((lx) => {
      const isCursed = idx === 2 && lx > 0;
      const ln = createAntiqueLantern({
        withLight: idx % 2 === 0 || isCursed,
        lightIntensity: isCursed ? 6.5 : 4.2,
        lightDistance: 11,
      });
      ln.group.position.set(lx, 0, lz);
      compoundGroup.add(ln.group);
      lanterns.push(ln);
      if (isCursed) cursedLantern = ln;
    });
  });

  // Colossal 100-Year-Old Gnarled Banyan Tree at (0, 0, -41)
  const banyanGroup = new THREE.Group();
  banyanGroup.position.set(0, 0, -41.0);
  compoundGroup.add(banyanGroup);

  const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.55, 8.8, 14), barkMat);
  mainTrunk.position.y = 4.2;
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  banyanGroup.add(mainTrunk);

  // Dark hollow doorway/crevice in trunk
  const hollow = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#050707', roughness: 1.0 })
  );
  hollow.scale.set(0.8, 1.6, 0.6);
  hollow.position.set(0, 1.5, 1.95);
  banyanGroup.add(hollow);

  // Sprawling gnarled branches & hanging aerial Banyan roots
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#11221b', roughness: 0.96 });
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

    // Hanging aerial vines
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 5.2, 6), barkMat);
    vine.position.set(Math.cos(a) * 3.8, 5.2, Math.sin(a) * 3.8);
    banyanGroup.add(vine);
  }
  const topCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), canopyMat);
  topCanopy.scale.set(1.35, 0.72, 1.25);
  topCanopy.position.y = 10.2;
  banyanGroup.add(topCanopy);

  // Tree base lantern + Rusted Old Brass Bell on the ground
  const treeLantern = createAntiqueLantern({ withLight: true, lightIntensity: 6.0, lightDistance: 14 });
  treeLantern.group.position.set(-1.7, 0, -37.6);
  compoundGroup.add(treeLantern.group);
  lanterns.push(treeLantern);

  const rustedBell = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.42, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: '#6b4c28', roughness: 0.72, metalness: 0.65, side: THREE.DoubleSide })
  );
  rustedBell.position.set(1.35, 0.18, -37.2);
  rustedBell.rotation.z = 1.1;
  compoundGroup.add(rustedBell);

  // Old Dry Stone Well (mentioned in the curse!)
  const wellGroup = new THREE.Group();
  wellGroup.position.set(-7.0, 0, -35.0);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.15, 16, 1, true), brickMat);
  wellWall.position.y = 0.58;
  const wellVoid = new THREE.Mesh(
    new THREE.CircleGeometry(1.3, 16),
    new THREE.MeshBasicMaterial({ color: '#020405' })
  );
  wellVoid.rotation.x = -Math.PI / 2;
  wellVoid.position.y = 0.95;
  wellGroup.add(wellWall, wellVoid);
  compoundGroup.add(wellGroup);

  // Haunted Haveli Silhouette faintly looming behind the Banyan Tree with warm dim windows
  const haveliGroup = new THREE.Group();
  haveliGroup.position.set(-11.5, 0, -52.0);
  const haveliBody = new THREE.Mesh(
    new THREE.BoxGeometry(11, 8.5, 7),
    new THREE.MeshStandardMaterial({ color: '#141d1e', roughness: 0.95 })
  );
  haveliBody.position.y = 4.25;
  haveliGroup.add(haveliBody);
  const winMat = new THREE.MeshStandardMaterial({
    color: '#ffaa33',
    emissive: '#ff8a18',
    emissiveIntensity: 1.8,
  });
  [-2.6, 2.6].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), winMat);
    win.position.set(wx, 5.2, 3.55);
    haveliGroup.add(win);
  });
  compoundGroup.add(haveliGroup);

  // Rusted Dented Metal Drum for Chantu's Hiding POV shot at (4.35, 0, -28.2)
  const drumMat = new THREE.MeshStandardMaterial({
    map: rustTex.map,
    roughnessMap: rustTex.roughnessMap,
    color: '#3c4347',
    roughness: 0.72,
    metalness: 0.68,
  });
  const hidingDrum = new THREE.Group();
  hidingDrum.position.set(4.35, 0, -28.2);
  const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.08, 20), drumMat);
  drumBody.position.y = 0.54;
  drumBody.castShadow = true;
  drumBody.receiveShadow = true;
  hidingDrum.add(drumBody);
  [0.28, 0.56, 0.84].forEach((ry) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.02, 8, 24), drumMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    hidingDrum.add(rib);
  });
  compoundGroup.add(hidingDrum);

  // Surrounding Compound Trees for rich dark silhouettes
  const compoundTreeCoords = [
    [-7.5, -13], [7.8, -14], [-9.2, -21], [8.6, -22], [-10.0, -29], [9.4, -31],
    [-12.5, -40], [11.5, -39], [-6.5, -5.5], [7.2, -5.2], [-10.5, 2.0], [10.0, 3.2],
  ];
  compoundTreeCoords.forEach(([tx, tz], idx) => {
    const tMesh = createSpookyTree(barkMat, idx * 7 + 2, 1.15 + (idx % 3) * 0.3);
    tMesh.position.set(tx, 0, tz);
    compoundGroup.add(tMesh);
  });

  // Drifting Low Ground Fog Sprites (adds authentic misty depth)
  const mistSprites = [];
  for (let i = 0; i < 28; i++) {
    const spMat = new THREE.SpriteMaterial({
      map: fogSpriteTex,
      transparent: true,
      opacity: 0.22 + (i % 3) * 0.06,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(spMat);
    const sx = ((i * 7.3) % 24) - 12;
    const sz = -44 + i * 2.1;
    sp.position.set(sx, 1.3 + (i % 3) * 0.6, sz);
    sp.scale.set(9.5 + (i % 4) * 2.5, 4.2, 1);
    sp.userData = { baseX: sx, speed: 0.16 + (i % 4) * 0.05 };
    scene.add(sp);
    mistSprites.push(sp);
  }

  // Subtle floating dust motes / fireflies
  const moteCount = 120;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = ((i * 19.7) % 22) - 11;
    motePos[i * 3 + 1] = 0.5 + ((i * 3.1) % 4.5);
    motePos[i * 3 + 2] = -42 + ((i * 11.3) % 52);
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: '#ffba52',
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(motes);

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
    motes,
  };
}
