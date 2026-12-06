import * as THREE from 'three';
import { createShirtTexture, createGhostCloakTextures } from '../textures.js';

/**
 * Generates an expressive, high-definition stylized character face map
 * (warm shaded skin tone, subtle cheekbones, nose bridge, crisp MJH-style goatee/stubble).
 */
function createFaceTexture({ skinColor = '#e6b289', goatee = false, isVlogger = false }) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, size, size);

  // Sculpted soft facial lighting gradient (brighter bridge/cheeks, softer temples/jaw)
  const faceGrad = ctx.createRadialGradient(size * 0.5, size * 0.47, 16, size * 0.5, size * 0.5, 175);
  faceGrad.addColorStop(0, 'rgba(255, 236, 214, 0.30)');
  faceGrad.addColorStop(0.65, 'rgba(210, 145, 105, 0.06)');
  faceGrad.addColorStop(1, 'rgba(95, 52, 32, 0.24)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle under-eye & cheekbone shading
  ctx.fillStyle = 'rgba(130, 68, 48, 0.14)';
  ctx.beginPath();
  ctx.ellipse(size * 0.42, size * 0.52, 24, 9, 0.08, 0, Math.PI * 2);
  ctx.ellipse(size * 0.58, size * 0.52, 24, 9, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Warm cheek flush
  ctx.fillStyle = 'rgba(216, 108, 88, 0.14)';
  ctx.beginPath();
  ctx.ellipse(size * 0.39, size * 0.555, 24, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(size * 0.61, size * 0.555, 24, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature sharp goatee for Chantu
  if (goatee) {
    ctx.fillStyle = '#1b130e';
    ctx.fillRect(size * 0.428, size * 0.568, size * 0.144, 11);
    ctx.fillRect(size * 0.428, size * 0.568, 10, 54);
    ctx.fillRect(size * 0.572 - 10, size * 0.568, 10, 54);
    ctx.fillRect(size * 0.428, size * 0.672, size * 0.144, 12);
  }

  // Rugged realistic beard/mustache for the Horror Vlogger
  if (isVlogger) {
    ctx.fillStyle = 'rgba(24, 18, 15, 0.62)';
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.645, 56, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1411';
    ctx.fillRect(size * 0.435, size * 0.57, size * 0.13, 12);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an upgraded stylized-realistic character (clean proportions, sculpted jaw & nose,
 * layered hair silhouette instead of cones, collared shirt/jacket, sneakers, smooth rig).
 */
export function createHumanCharacter(config) {
  const {
    name = 'char',
    shirtColor = '#e2a11c',
    pantsColor = '#253244',
    skinColor = '#e6b289',
    hairColor = '#1e140d',
    glasses = false,
    goatee = false,
    hairStyle = 'textured', // 'textured' | 'sidepart' | 'beanie' | 'short'
    scale = 1.0,
    isVlogger = false,
  } = config;

  const root = new THREE.Group();
  root.name = name;
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.54,
    metalness: 0.02,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createFaceTexture({ skinColor, goatee, isVlogger }),
    roughness: 0.5,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: createShirtTexture(shirtColor, ''),
    roughness: 0.72,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.8,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.85,
    metalness: 0.03,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#1b1f24',
    roughness: 0.62,
    metalness: 0.12,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#d4dad8', roughness: 0.75 });

  // Hips / Pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.82;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.18, 0.25), pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Leather belt with brass buckle
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.425, 0.055, 0.265),
    new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.5 })
  );
  belt.position.y = 0.07;
  hips.add(belt);
  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.045, 0.02),
    new THREE.MeshStandardMaterial({ color: '#c4a25a', roughness: 0.3, metalness: 0.8 })
  );
  buckle.position.set(0, 0.07, 0.135);
  hips.add(buckle);

  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.12, -0.06, 0);
    hips.add(legPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 8, 14), pantsMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.38;
    legPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.26, 8, 14), pantsMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    kneePivot.add(shin);

    // Detailed sneaker with white sole
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.095, 0.27), shoeMat);
    shoe.position.set(0, -0.34, 0.05);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.275), soleMat);
    sole.position.set(0, -0.388, 0.05);
    kneePivot.add(shoe, sole);

    return { legPivot, kneePivot };
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Torso (anatomically tapered shoulders & waist)
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  hips.add(torso);

  const chestGeo = new THREE.CylinderGeometry(0.25, 0.205, 0.56, 20);
  chestGeo.scale(1.12, 1, 0.72);
  const chest = new THREE.Mesh(chestGeo, shirtMat);
  chest.position.y = 0.28;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Open Field Jacket lapels for the Vlogger so he looks sharp & unmistakable
  if (isVlogger) {
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#1b2126', roughness: 0.78 });
    [-1, 1].forEach((side) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.18), jacketMat);
      panel.position.set(side * 0.14, 0.27, 0.06);
      torso.add(panel);
    });
    const innerTee = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.52, 0.04),
      new THREE.MeshStandardMaterial({ color: '#424d54', roughness: 0.85 })
    );
    innerTee.position.set(0, 0.29, 0.14);
    torso.add(innerTee);
  }

  // Soft collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.03, 8, 20),
    new THREE.MeshStandardMaterial({ color: isVlogger ? '#151a1e' : '#1f2326', roughness: 0.82 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.55;
  torso.add(collar);

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.295, 0.5, 0);
    torso.add(shoulder);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), shirtMat);
    shoulder.add(shoulderCap);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.15, 6, 12), shirtMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.056, 0.18, 6, 12),
      isVlogger ? shirtMat : skinMat
    );
    upperArm.position.y = -0.23;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);

    const foreArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.05, 0.2, 6, 12),
      isVlogger ? shirtMat : skinMat
    );
    foreArm.position.y = -0.14;
    foreArm.castShadow = true;
    elbow.add(foreArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), skinMat);
    hand.scale.set(0.92, 1.12, 0.72);
    hand.position.y = -0.26;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Neck + Sculpted Head (slightly tapered jawline & clean expressive proportions)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.086, 0.13, 14), skinMat);
  neck.position.y = 0.6;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.82;
  torso.add(head);

  const skullGeo = new THREE.SphereGeometry(0.265, 32, 24);
  // Subtle realistic jaw taper so head looks sculpted instead of a round balloon
  const sPos = skullGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const jawFactor = y < 0 ? 1.0 + y * 0.45 : 1.0;
    sPos.setXYZ(i, x * 0.93 * jawFactor, y * 1.08, z * 0.96 * (y < -0.08 ? 0.92 : 1.0));
  }
  skullGeo.computeVertexNormals();

  const skull = new THREE.Mesh(skullGeo, faceMat);
  skull.rotation.y = -Math.PI / 2;
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  // Sculpted Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.082, 10), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.015, 0.248);
  head.add(nose);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.052, 12, 8);
  earGeo.scale(0.48, 1.18, 0.72);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.245, -0.01, -0.01);
  const earR = earL.clone();
  earR.position.x = 0.245;
  head.add(earL, earR);

  // Expressive Eyes with Glossy Catchlight
  const scleraMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 0.12,
    roughness: 0.14,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyes = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.084, 0.038, 0.222);
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), scleraMat);
    sclera.scale.set(1.06, 1.02, 0.56);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.023);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), glintMat);
    glint.position.set(0.008, 0.009, 0.04);
    eyeGroup.add(glint);

    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      skinMat
    );
    eyelid.scale.set(1.08, 1.05, 0.66);
    eyelid.rotation.x = -Math.PI * 0.45;
    eyeGroup.add(eyelid);

    eyes.push({ eyeGroup, pupil, eyelid });
  });

  // Tapered Expressive Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const browL = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.075, 4, 8), browMat);
  browL.rotation.z = Math.PI / 2;
  browL.position.set(-0.088, 0.106, 0.232);
  const browR = browL.clone();
  browR.position.x = 0.088;
  head.add(browL, browR);

  // Expressive Lip-Sync Mouth
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.108, 0.232);
  head.add(mouthGroup);

  const mouthInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.054, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#3b0e12', roughness: 0.85 })
  );
  mouthInner.scale.set(1.32, 0.24, 0.4);
  mouthGroup.add(mouthInner);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.015, 0.018),
    new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.3 })
  );
  teeth.position.set(0, 0.012, 0.014);
  mouthGroup.add(teeth);

  // Round Spectacles (Bantu / Chantu)
  if (glasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: goatee ? '#d2a648' : '#1b1f24',
      roughness: 0.25,
      metalness: 0.82,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#d8f2f5',
      transparent: true,
      opacity: 0.16,
      roughness: 0.06,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.0085, 8, 24), frameMat);
      rim.position.set(side * 0.086, 0.038, 0.264);
      head.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), lensMat);
      lens.position.set(side * 0.086, 0.038, 0.264);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.01), frameMat);
    bridge.position.set(0, 0.044, 0.264);
    head.add(bridge);
  }

  // Modeled Hair / Baseball Cap (Zero toy spikes!)
  if (isVlogger) {
    // Classic red/maroon baseball cap + dark sunglasses (exact MJH 02:36 vlogger clarity!)
    const capMat = new THREE.MeshStandardMaterial({ color: '#8f2626', roughness: 0.88 });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
      capMat
    );
    capDome.scale.set(0.96, 1.04, 1.0);
    capDome.position.y = 0.045;
    head.add(capDome);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.025, 18, 1, false, -0.9, 1.8), capMat);
    visor.position.set(0, 0.075, 0.16);
    visor.rotation.x = 0.15;
    head.add(visor);

    const shadesMat = new THREE.MeshStandardMaterial({ color: '#0a0d11', roughness: 0.14, metalness: 0.88 });
    [-1, 1].forEach((s) => {
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.078, 0.03), shadesMat);
      glass.position.set(s * 0.078, 0.04, 0.258);
      head.add(glass);
    });
    const shBridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.02), shadesMat);
    shBridge.position.set(0, 0.052, 0.258);
    head.add(shBridge);
  } else {
    // Sculpted layered hair volume
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.272, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(0.97, 1.06, 0.99);
    hairCap.position.y = 0.045;
    hairCap.rotation.x = -0.22;
    head.add(hairCap);

    if (hairStyle === 'textured') {
      // Soft overlapping curved hair locks across forehead/crown
      for (let i = 0; i < 7; i++) {
        const x = -0.15 + i * 0.05;
        const lock = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
        lock.scale.set(0.72, 0.65, 1.45);
        lock.position.set(x, 0.235 - Math.abs(x) * 0.22, 0.1 + Math.cos(i) * 0.03);
        lock.rotation.x = 0.35;
        head.add(lock);
      }
    } else if (hairStyle === 'sidepart') {
      const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), hairMat);
      quiff.scale.set(1.5, 0.68, 1.25);
      quiff.position.set(0.05, 0.25, 0.07);
      quiff.rotation.z = -0.18;
      head.add(quiff);
    }
  }

  // Props
  let phoneProp = null;
  let cameraProp = null;

  if (name === 'mantu') {
    phoneProp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.082, 0.158, 0.014),
      new THREE.MeshStandardMaterial({ color: '#141920', roughness: 0.3, metalness: 0.78 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.07, 0.14),
      new THREE.MeshStandardMaterial({
        color: '#b8f0ff',
        emissive: '#4cc3ff',
        emissiveIntensity: 2.0,
      })
    );
    screen.position.z = 0.008;
    phoneProp.add(body, screen);
    phoneProp.position.set(0, -0.28, 0.06);
    phoneProp.rotation.x = -0.6;
    phoneProp.visible = false;
    rightArm.elbow.add(phoneProp);
  }

  if (isVlogger) {
    cameraProp = new THREE.Group();
    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.135, 0.16),
      new THREE.MeshStandardMaterial({ color: '#1a1f24', roughness: 0.38, metalness: 0.72 })
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.06, 0.15, 16),
      new THREE.MeshStandardMaterial({ color: '#0e1115', roughness: 0.2, metalness: 0.88 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.13;
    const recDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff1f1f', emissiveIntensity: 3.8 })
    );
    recDot.position.set(0.065, 0.042, 0.088);
    // Subtle camera LED top light
    const ledBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.06, 0.03),
      new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#a8d8ff', emissiveIntensity: 2.2 })
    );
    ledBox.position.set(0, 0.1, 0.02);
    cameraProp.add(camBody, lens, recDot, ledBox);
    cameraProp.position.set(0, -0.27, 0.1);
    rightArm.elbow.add(cameraProp);
  }

  return {
    root,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    eyes,
    browL,
    browR,
    mouthInner,
    phoneProp,
    cameraProp,
  };
}

/**
 * Towering Luminous Spectral Ghost (Saaya) — tattered wind-rippled cloak,
 * ghostly cold aura, glowing red ember eyes, and swinging antique brass lantern.
 */
export function createGhostEntity() {
  const root = new THREE.Group();
  root.name = 'kali_ghati_ghost';

  const cloakTex = createGhostCloakTextures();
  const cloakMat = new THREE.MeshStandardMaterial({
    map: cloakTex.map,
    alphaMap: cloakTex.alphaMap,
    color: '#d4e9e8',
    emissive: '#4b787d',
    emissiveIntensity: 0.52,
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });

  const cloakGeo = new THREE.CylinderGeometry(0.32, 0.84, 2.48, 24, 16, true);
  const posAttr = cloakGeo.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  basePositions.set(posAttr.array);

  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.position.y = 1.32;
  cloakMesh.castShadow = true;
  root.add(cloakMesh);

  // Ghostly cold backlight aura so it stands out dramatically in the mist
  const auraLight = new THREE.PointLight('#74ced4', 4.0, 12, 1.4);
  auraLight.position.set(0, 1.9, 0.9);
  root.add(auraLight);

  const headGroup = new THREE.Group();
  headGroup.position.y = 2.55;
  root.add(headGroup);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 18, 16),
    new THREE.MeshStandardMaterial({
      color: '#b4cdcd',
      emissive: '#35575c',
      emissiveIntensity: 0.45,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  hood.scale.set(0.95, 1.15, 1.12);
  headGroup.add(hood);

  const shadowFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#060a0b', roughness: 1.0 })
  );
  shadowFace.position.z = 0.08;
  headGroup.add(shadowFace);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#ff3b14',
    emissive: '#ff2200',
    emissiveIntensity: 5.5,
    roughness: 0.1,
  });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), eyeMat);
  eyeL.position.set(-0.088, 0.02, 0.31);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.088;
  headGroup.add(eyeL, eyeR);

  const eyeGlow = new THREE.PointLight('#ff3000', 2.6, 5.5);
  eyeGlow.position.set(0, 0.02, 0.45);
  headGroup.add(eyeGlow);

  const lanternArm = new THREE.Group();
  lanternArm.position.set(0.4, 2.12, 0.16);
  root.add(lanternArm);

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.15, 0.9, 10),
    new THREE.MeshStandardMaterial({
      color: '#a8c2c2',
      emissive: '#345559',
      emissiveIntensity: 0.38,
      roughness: 0.9,
    })
  );
  sleeve.rotation.x = Math.PI * 0.38;
  sleeve.position.set(0, -0.18, 0.36);
  lanternArm.add(sleeve);

  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, -0.35, 0.76);
  lanternArm.add(lanternPivot);

  const frameMat = new THREE.MeshStandardMaterial({ color: '#2b2016', roughness: 0.65, metalness: 0.65 });
  const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 6), frameMat);
  topCap.position.y = -0.14;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.09, 0.26, 8),
    new THREE.MeshStandardMaterial({
      color: '#ffd872',
      emissive: '#ffaa22',
      emissiveIntensity: 4.0,
    })
  );
  glass.position.y = -0.3;
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.06, 6), frameMat);
  baseCap.position.y = -0.45;

  const ghostLanternLight = new THREE.PointLight('#ffaa28', 10.5, 18, 1.4);
  ghostLanternLight.position.y = -0.3;
  lanternPivot.add(topCap, glass, baseCap, ghostLanternLight);

  return {
    root,
    cloakGeo,
    basePositions,
    headGroup,
    lanternPivot,
    ghostLanternLight,
    eyeGlow,
  };
}

/**
 * Grounded, natural animation controller (eliminates stiff bobbing / "drunk" sway).
 */
export function updateHumanPose(char, t, state = 'idle', speechAmp = 0, mood = 'normal', lookTargetY = 0) {
  const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, eyes, browL, browR, mouthInner } = char;

  // Grounded neutral base
  hips.position.y = 0.82;
  hips.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  head.rotation.set(0, lookTargetY, 0);
  leftLeg.legPivot.rotation.set(0, 0, 0.03);
  leftLeg.kneePivot.rotation.set(0, 0, 0);
  rightLeg.legPivot.rotation.set(0, 0, -0.03);
  rightLeg.kneePivot.rotation.set(0, 0, 0);
  leftArm.shoulder.rotation.set(0, 0, 0.08);
  leftArm.elbow.rotation.set(-0.14, 0, 0);
  rightArm.shoulder.rotation.set(0, 0, -0.08);
  rightArm.elbow.rotation.set(-0.14, 0, 0);

  // Subtle realistic chest breathing
  const breath = Math.sin(t * 2.0 + char.root.id * 0.7);
  torso.position.y = 0.09 + breath * 0.005;

  // Natural blinking
  const blinkPhase = (t + char.root.id * 1.15) % 4.1;
  const isBlinking = blinkPhase > 3.96;
  eyes.forEach(({ eyelid, pupil }) => {
    eyelid.rotation.x = isBlinking ? 0.08 : mood === 'scared' ? -Math.PI * 0.56 : -Math.PI * 0.45;
    const dart = mood === 'scared' ? Math.sin(t * 6.5) * 0.011 : Math.sin(t * 0.8) * 0.005;
    pupil.position.x = dart;
  });

  // Eyebrows (capsule brows have base rotation.z = PI/2)
  if (mood === 'angry' || mood === 'smug') {
    browL.rotation.z = Math.PI / 2 - 0.22;
    browR.rotation.z = Math.PI / 2 + 0.22;
    browL.position.y = 0.098;
    browR.position.y = 0.098;
  } else if (mood === 'scared' || mood === 'worried') {
    browL.rotation.z = Math.PI / 2 + 0.25;
    browR.rotation.z = Math.PI / 2 - 0.25;
    browL.position.y = 0.122;
    browR.position.y = 0.122;
  } else {
    browL.rotation.z = Math.PI / 2 + 0.02;
    browR.rotation.z = Math.PI / 2 - 0.02;
    browL.position.y = 0.108;
    browR.position.y = 0.108;
  }

  // Real-time syllable lip-sync
  if (mood === 'scared' && speechAmp < 0.1) {
    mouthInner.scale.set(0.85, 0.92, 0.45);
  } else {
    const open = 0.2 + Math.min(1.0, speechAmp) * 0.92;
    mouthInner.scale.set(1.28 - open * 0.16, open, 0.42);
  }

  if (state === 'sit_drive') {
    hips.position.y = 0.58;
    leftLeg.legPivot.rotation.x = -1.35;
    leftLeg.kneePivot.rotation.x = 1.2;
    rightLeg.legPivot.rotation.x = -1.35;
    rightLeg.kneePivot.rotation.x = 1.2;
    const steer = Math.sin(t * 1.2) * 0.12;
    leftArm.shoulder.rotation.set(-1.05 + steer * 0.45, 0, 0.18);
    leftArm.elbow.rotation.set(-0.45, 0, 0);
    rightArm.shoulder.rotation.set(-1.05 - steer * 0.45, 0, -0.18);
    rightArm.elbow.rotation.set(-0.45, 0, 0);
    if (speechAmp > 0.12) {
      head.rotation.y += Math.sin(t * 3.8) * 0.14;
      rightArm.shoulder.rotation.x = -1.18 - speechAmp * 0.25;
    }
  } else if (state === 'sit_passenger') {
    hips.position.y = 0.58;
    leftLeg.legPivot.rotation.x = -1.38;
    leftLeg.kneePivot.rotation.x = 1.25;
    rightLeg.legPivot.rotation.x = -1.38;
    rightLeg.kneePivot.rotation.x = 1.25;
    leftArm.shoulder.rotation.set(-0.45, 0, 0.15);
    leftArm.elbow.rotation.set(-0.78, 0, 0);
    rightArm.shoulder.rotation.set(-0.45, 0, -0.15);
    rightArm.elbow.rotation.set(-0.78, 0, 0);
    if (speechAmp > 0.12) {
      rightArm.shoulder.rotation.x = -1.05 - Math.sin(t * 5.2) * 0.28;
      rightArm.elbow.rotation.x = -0.68;
      head.rotation.z = Math.sin(t * 3.4) * 0.06;
    }
  } else if (state === 'talk_gesturing') {
    const g = Math.sin(t * 4.4);
    const amp = Math.max(0.2, speechAmp);
    leftArm.shoulder.rotation.set(-0.45 - g * 0.25 * amp, 0, 0.22);
    leftArm.elbow.rotation.set(-0.85, 0, 0);
    rightArm.shoulder.rotation.set(-0.58 + g * 0.32 * amp, 0, -0.24);
    rightArm.elbow.rotation.set(-0.98, 0, 0);
    torso.rotation.y = Math.sin(t * 1.6) * 0.05;
    head.rotation.x = Math.sin(t * 3.2) * 0.04;
  } else if (state === 'push_gate') {
    torso.rotation.x = 0.18;
    leftArm.shoulder.rotation.set(-1.35, 0, 0.12);
    leftArm.elbow.rotation.set(-0.25, 0, 0);
    rightArm.shoulder.rotation.set(-1.35, 0, -0.12);
    rightArm.elbow.rotation.set(-0.25, 0, 0);
    leftLeg.legPivot.rotation.x = -0.35;
    rightLeg.legPivot.rotation.x = 0.35;
  } else if (state === 'walk') {
    const stride = Math.sin(t * 5.6);
    hips.position.y = 0.82 + Math.abs(Math.cos(t * 5.6)) * 0.04;
    hips.rotation.y = stride * 0.08;
    leftLeg.legPivot.rotation.x = stride * 0.52;
    leftLeg.kneePivot.rotation.x = Math.max(0, -stride * 0.52);
    rightLeg.legPivot.rotation.x = -stride * 0.52;
    rightLeg.kneePivot.rotation.x = Math.max(0, stride * 0.52);
    leftArm.shoulder.rotation.set(-stride * 0.38, 0, 0.1);
    leftArm.elbow.rotation.set(-0.32, 0, 0);
    rightArm.shoulder.rotation.set(stride * 0.38, 0, -0.1);
    rightArm.elbow.rotation.set(-0.32, 0, 0);
    torso.rotation.x = 0.05;
  } else if (state === 'run_scared') {
    const stride = Math.sin(t * 12.8);
    hips.position.y = 0.77 + Math.abs(Math.cos(t * 12.8)) * 0.11;
    torso.rotation.x = 0.28;
    leftLeg.legPivot.rotation.x = stride * 0.92;
    leftLeg.kneePivot.rotation.x = Math.max(0.1, -stride * 0.98);
    rightLeg.legPivot.rotation.x = -stride * 0.92;
    rightLeg.kneePivot.rotation.x = Math.max(0.1, stride * 0.98);
    leftArm.shoulder.rotation.set(-stride * 0.82 - 0.3, 0, 0.22);
    leftArm.elbow.rotation.set(-1.25, 0, 0);
    rightArm.shoulder.rotation.set(stride * 0.82 - 0.3, 0, -0.22);
    rightArm.elbow.rotation.set(-1.25, 0, 0);
  } else if (state === 'crouch_hide' || state === 'peek_drum') {
    hips.position.y = state === 'peek_drum' ? 0.58 : 0.47;
    torso.rotation.x = 0.3;
    leftLeg.legPivot.rotation.x = -1.25;
    leftLeg.kneePivot.rotation.x = 1.85;
    rightLeg.legPivot.rotation.x = -1.25;
    rightLeg.kneePivot.rotation.x = 1.85;
    leftArm.shoulder.rotation.set(-0.85, 0, 0.22);
    leftArm.elbow.rotation.set(-0.88, 0, 0);
    rightArm.shoulder.rotation.set(-0.85, 0, -0.22);
    rightArm.elbow.rotation.set(-0.88, 0, 0);
    torso.rotation.z = Math.sin(t * 22.0) * 0.018;
    head.rotation.x = -0.16;
  } else if (state === 'shock_freeze') {
    torso.rotation.x = -0.1;
    leftArm.shoulder.rotation.set(-1.32, 0, 0.4);
    leftArm.elbow.rotation.set(-0.95, 0, 0);
    rightArm.shoulder.rotation.set(-1.32, 0, -0.4);
    rightArm.elbow.rotation.set(-0.95, 0, 0);
    torso.rotation.z = Math.sin(t * 26.0) * 0.02;
  } else if (state === 'hold_phone') {
    rightArm.shoulder.rotation.set(-1.1, 0, -0.14);
    rightArm.elbow.rotation.set(-0.75, 0, 0);
    if (char.phoneProp) char.phoneProp.visible = true;
  } else if (state === 'vlogger_steady') {
    // Grounded, calm, steady stance — holds camera smoothly in right hand, gestures subtly with left when talking!
    rightArm.shoulder.rotation.set(-0.92, 0, -0.1);
    rightArm.elbow.rotation.set(-0.82, 0, 0);
    leftArm.shoulder.rotation.set(speechAmp > 0.14 ? -0.68 - Math.sin(t * 4.2) * 0.18 : -0.12, 0, 0.12);
    leftArm.elbow.rotation.set(speechAmp > 0.14 ? -0.82 : -0.22, 0, 0);
    head.rotation.x = speechAmp > 0.14 ? Math.sin(t * 3.0) * 0.04 : 0;
  } else {
    // Calm grounded idle
    torso.rotation.y = Math.sin(t * 0.7 + char.root.id) * 0.025;
    if (char.phoneProp) char.phoneProp.visible = false;
  }
}

export function updateGhostPose(ghost, t) {
  const { root, cloakGeo, basePositions, lanternPivot, ghostLanternLight, headGroup } = ghost;
  root.position.y = Math.sin(t * 2.0) * 0.08;
  lanternPivot.rotation.z = Math.sin(t * 2.6) * 0.15;
  lanternPivot.rotation.x = Math.cos(t * 2.1) * 0.08;
  ghostLanternLight.intensity = 10.5 + Math.sin(t * 10.5) * 0.9;
  headGroup.rotation.z = Math.sin(t * 1.3) * 0.05;

  const pos = cloakGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = basePositions[i * 3];
    const by = basePositions[i * 3 + 1];
    const bz = basePositions[i * 3 + 2];
    const weight = Math.max(0, (0.6 - by) * 0.65);
    const wave = Math.sin(t * 3.6 + bx * 4.0 + by * 2.5) * 0.06 * weight;
    pos.setXYZ(i, bx + wave, by, bz + Math.cos(t * 3.0 + bz * 4.0) * 0.05 * weight);
  }
  pos.needsUpdate = true;
}
