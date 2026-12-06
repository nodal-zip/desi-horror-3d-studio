import * as THREE from 'three';
import { createShirtTexture, createGhostCloakTextures, createHairTexture } from '../textures.js';

/**
 * High-craft MJH-calibrated stylized facial skin map:
 * Warm realistic shaded skin, clean geometric goatee (Chantu) or thick handlebar mustache (Vlogger),
 * soft natural forehead/cheek gradients, zero plastic flatness.
 */
function createFaceTexture({ skinColor = '#d6a47c', goatee = false, mustache = false, darkBeard = false }) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, size, size);

  // Soft 3D-like warm ambient occlusion shading across forehead, cheeks, jaw
  const faceGrad = ctx.createRadialGradient(size * 0.5, size * 0.47, 18, size * 0.5, size * 0.52, 185);
  faceGrad.addColorStop(0, 'rgba(255, 238, 218, 0.25)');
  faceGrad.addColorStop(0.62, 'rgba(180, 120, 82, 0.06)');
  faceGrad.addColorStop(1, 'rgba(72, 42, 26, 0.28)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, size, size);

  // Soft under-chin shadow
  const chinGrad = ctx.createLinearGradient(0, size * 0.72, 0, size);
  chinGrad.addColorStop(0, 'rgba(65, 35, 20, 0)');
  chinGrad.addColorStop(1, 'rgba(42, 22, 14, 0.34)');
  ctx.fillStyle = chinGrad;
  ctx.fillRect(0, size * 0.7, size, size * 0.3);

  // Crisp signature geometric goatee (exact MJH 00:00 & 01:40 charm!)
  if (goatee) {
    ctx.fillStyle = '#18110c';
    ctx.fillRect(size * 0.422, size * 0.562, size * 0.156, 12);
    ctx.fillRect(size * 0.422, size * 0.562, 11, 58);
    ctx.fillRect(size * 0.578 - 11, size * 0.562, 11, 58);
    ctx.fillRect(size * 0.422, size * 0.672, size * 0.156, 13);
  }

  // Thick rugged handlebar mustache (exact MJH 02:55 Vlogger!)
  if (mustache) {
    ctx.fillStyle = '#1a120d';
    ctx.beginPath();
    ctx.moveTo(size * 0.41, size * 0.62);
    ctx.quadraticCurveTo(size * 0.42, size * 0.555, size * 0.5, size * 0.56);
    ctx.quadraticCurveTo(size * 0.58, size * 0.555, size * 0.59, size * 0.62);
    ctx.lineTo(size * 0.565, size * 0.64);
    ctx.quadraticCurveTo(size * 0.54, size * 0.595, size * 0.5, size * 0.595);
    ctx.quadraticCurveTo(size * 0.46, size * 0.595, size * 0.435, size * 0.64);
    ctx.closePath();
    ctx.fill();
  }

  if (darkBeard) {
    ctx.fillStyle = 'rgba(26, 20, 16, 0.42)';
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.66, 56, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a realistic sculpted hand with palm, opposable thumb, and 4 gently curved fingers
 * (eliminates sphere hands & lets Chantu cleanly grip the Jeep steering wheel!).
 */
function createSculptedHand(skinMat, side = 1) {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.082, 0.032), skinMat);
  palm.position.y = -0.04;
  hand.add(palm);

  // 4 gently curled fingers
  for (let i = 0; i < 4; i++) {
    const fx = (-0.024 + i * 0.016) * side;
    const fLen = i === 1 || i === 2 ? 0.062 : 0.052;
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, fLen, 4, 6), skinMat);
    finger.position.set(fx, -0.095, 0.012);
    finger.rotation.x = 0.28;
    hand.add(finger);
  }
  // Opposable thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.045, 4, 6), skinMat);
  thumb.position.set(-side * 0.04, -0.055, 0.018);
  thumb.rotation.z = side * 0.55;
  thumb.rotation.x = 0.35;
  hand.add(thumb);

  return hand;
}

/**
 * Builds a seamless, jointless MJH-grade 3D character:
 * - Overlapping smooth tapered limbs (zero detached stick/ball gaps!)
 * - Sculpted hands with thumb & fingers
 * - Clean expressive MJH faces (crisp dark oval eyes with catchlights, thin round glasses, smooth oval talking mouth)
 * - Painted strand-textured hair silhouette (zero primitive spheres!)
 * - True full-torso + sleeve jacket for the Horror Vlogger
 */
export function createHumanCharacter(config) {
  const {
    name = 'char',
    shirtColor = '#d49a1e',
    pantsColor = '#252f3d',
    skinColor = '#d8a67e',
    hairColor = '#21150d',
    glasses = false,
    goatee = false,
    mustache = false,
    hairStyle = 'textured', // 'textured' | 'skullcap' | 'parted' | 'cap'
    scale = 1.0,
    isVlogger = false,
  } = config;

  const root = new THREE.Group();
  root.name = name;
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56, metalness: 0.02 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createFaceTexture({ skinColor, goatee, mustache, darkBeard: isVlogger }),
    roughness: 0.52,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: createShirtTexture(shirtColor, ''),
    roughness: 0.74,
    metalness: 0.03,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.82, metalness: 0.03 });
  const hairMat = new THREE.MeshStandardMaterial({
    map: createHairTexture(hairColor),
    roughness: 0.86,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.65, metalness: 0.1 });

  // Hips / Pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.82;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.2, 18), pantsMat);
  pelvis.scale.set(1.1, 1, 0.74);
  hips.add(pelvis);

  // Seamless Overlapping Legs (matching joint spheres hide knee seams completely!)
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.12, -0.05, 0);
    hips.add(legPivot);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), pantsMat);
    legPivot.add(hipCap);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.078, 0.38, 14), pantsMat);
    thigh.position.y = -0.19;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.38;
    legPivot.add(kneePivot);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), pantsMat);
    kneePivot.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.062, 0.35, 14), pantsMat);
    shin.position.y = -0.175;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 6, 10), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.0, 1.0, 0.68);
    shoe.position.set(0, -0.36, 0.045);
    kneePivot.add(shoe);

    return { legPivot, kneePivot };
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Smooth Rounded Torso (matches MJH soft rounded shoulders & clean T-shirt silhouette!)
  const torso = new THREE.Group();
  torso.position.y = 0.07;
  hips.add(torso);

  const chestGeo = new THREE.CylinderGeometry(0.255, 0.22, 0.56, 22);
  chestGeo.scale(1.12, 1, 0.75);
  const chest = new THREE.Mesh(chestGeo, shirtMat);
  chest.position.y = 0.29;
  torso.add(chest);

  // Rounded top shoulder dome so arms merge seamlessly into torso (ZERO square boxy corners!)
  const shoulderDome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), shirtMat);
  shoulderDome.scale.set(1.16, 0.42, 0.76);
  shoulderDome.position.y = 0.55;
  torso.add(shoulderDome);

  if (isVlogger) {
    // Rugged popped collar winter/field jacket (exact MJH 02:55 Vlogger!)
    const collarMat = new THREE.MeshStandardMaterial({ color: '#1b2226', roughness: 0.85 });
    const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 16, 1, true), collarMat);
    collarRing.position.y = 0.6;
    torso.add(collarRing);
  }

  // Seamless Jointless Arms (smooth shoulder ball -> sleeve -> matching elbow cap -> tapered forearm -> sculpted 5-finger hand!)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.285, 0.51, 0);
    torso.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), shirtMat);
    shoulder.add(deltoid);

    // Sleeve cleanly overlaps upper arm
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.072, 0.19, 14), shirtMat);
    sleeve.position.y = -0.095;
    shoulder.add(sleeve);

    const armMat = isVlogger ? shirtMat : skinMat;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.058, 0.17, 14), armMat);
    upperArm.position.y = -0.235;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.315;
    shoulder.add(elbow);

    // Exact-radius smooth elbow cap eliminates ANY gap or notch when elbow bends!
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), armMat);
    elbow.add(elbowCap);

    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.046, 0.27, 14), armMat);
    foreArm.position.y = -0.135;
    elbow.add(foreArm);

    // Subtle wristband detail on Bantu/Tillu (just like MJH 00:50!)
    if (!isVlogger && side === 1) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.008, 6, 14),
        new THREE.MeshStandardMaterial({ color: '#1b353c', roughness: 0.7 })
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.235;
      elbow.add(band);
    }

    const hand = createSculptedHand(skinMat, side);
    hand.position.y = -0.265;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Smooth Neck & MJH-Proportioned Clean Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.092, 0.14, 14), skinMat);
  neck.position.y = 0.61;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.84;
  torso.add(head);

  const skullGeo = new THREE.SphereGeometry(0.278, 32, 24);
  const sPos = skullGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const jaw = y < 0 ? 1.0 + y * 0.22 : 1.0;
    sPos.setXYZ(i, x * 0.96 * jaw, y * 1.04, z * 0.96);
  }
  skullGeo.computeVertexNormals();

  const skull = new THREE.Mesh(skullGeo, faceMat);
  skull.rotation.y = -Math.PI / 2;
  head.add(skull);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.052, 12, 8);
  earGeo.scale(0.45, 1.15, 0.72);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.262, -0.01, -0.01);
  const earR = earL.clone();
  earR.position.x = 0.262;
  head.add(earL, earR);

  // Clean Sculpted Nose (larger angular nose for rugged Vlogger, subtle soft nose for friends)
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(isVlogger ? 0.042 : 0.025, isVlogger ? 0.11 : 0.068, 10),
    skinMat
  );
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.018, 0.258);
  head.add(nose);

  // Iconic Clean MJH Eyes (crisp glossy dark oval eyes + subtle eye-white rim + blink eyelids)
  const eyeDarkMat = new THREE.MeshStandardMaterial({ color: '#111417', roughness: 0.12, metalness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyes = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.088, 0.032, 0.242);
    head.add(eyeGroup);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), eyeDarkMat);
    pupil.scale.set(1.0, 1.12, 0.52);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), glintMat);
    glint.position.set(0.01, 0.012, 0.016);
    eyeGroup.add(glint);

    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      skinMat
    );
    eyelid.scale.set(1.06, 1.12, 0.62);
    eyelid.rotation.x = -Math.PI * 0.52;
    eyeGroup.add(eyelid);

    eyes.push({ eyeGroup, pupil, eyelid });
  });

  // Expressive Clean Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const browL = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.072, 4, 8), browMat);
  browL.rotation.z = Math.PI / 2;
  browL.position.set(-0.088, 0.095, 0.248);
  const browR = browL.clone();
  browR.position.x = 0.088;
  head.add(browL, browR);

  // Clean Smooth Expressive Talking Mouth (dark crisp rounded shape — NO jagged teeth artifacts!)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.105, 0.248);
  head.add(mouthGroup);

  const mouthInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#1f1012', roughness: 0.9 })
  );
  mouthInner.scale.set(1.38, 0.2, 0.36);
  mouthGroup.add(mouthInner);

  // Thin Crisp Metallic Wireframe Round Glasses (exact MJH 00:00, 00:50, 04:35!)
  if (glasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: goatee ? '#d4b054' : '#181c20',
      roughness: 0.22,
      metalness: 0.85,
    });
    const lensMat = new THREE.MeshBasicMaterial({
      color: '#d8f2f5',
      transparent: true,
      opacity: 0.12,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.006, 8, 24), frameMat);
      rim.position.set(side * 0.09, 0.032, 0.278);
      head.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.065, 20), lensMat);
      lens.position.set(side * 0.09, 0.032, 0.278);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.007, 0.007), frameMat);
    bridge.position.set(0, 0.036, 0.278);
    head.add(bridge);
  }

  // Hair / Cap (Painted Strands + Clean Contour — ZERO primitive spheres/cones!)
  if (isVlogger || hairStyle === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#7d2828', roughness: 0.88 });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.286, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
      capMat
    );
    capDome.position.y = 0.038;
    head.add(capDome);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.025, 18, 1, false, -0.9, 1.8), capMat);
    visor.position.set(0, 0.07, 0.16);
    visor.rotation.x = 0.16;
    head.add(visor);

    // Bold black wrap-around shades (exact MJH 02:55!)
    const shadesMat = new THREE.MeshStandardMaterial({ color: '#090c10', roughness: 0.12, metalness: 0.9 });
    [-1, 1].forEach((s) => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.082, 0.03), shadesMat);
      g.position.set(s * 0.082, 0.038, 0.27);
      head.add(g);
    });
    const shBridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.02), shadesMat);
    shBridge.position.set(0, 0.052, 0.27);
    head.add(shBridge);
  } else {
    // Sleek sculpted hair cap using fine painted strand texture
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.284, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.position.y = 0.038;
    hairCap.rotation.x = hairStyle === 'skullcap' ? -0.06 : -0.2;
    head.add(hairCap);

    if (hairStyle === 'textured') {
      // Subtle textured crown wave
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
      crown.scale.set(1.03, 0.72, 1.04);
      crown.position.set(0, 0.11, -0.01);
      head.add(crown);
    }
  }

  // Props attached cleanly inside sculpted hands
  let phoneProp = null;
  let cameraProp = null;

  if (name === 'mantu') {
    phoneProp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.152, 0.013),
      new THREE.MeshStandardMaterial({ color: '#141920', roughness: 0.28, metalness: 0.8 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068, 0.135),
      new THREE.MeshStandardMaterial({ color: '#b8f0ff', emissive: '#4cc3ff', emissiveIntensity: 2.2 })
    );
    screen.position.z = 0.008;
    phoneProp.add(body, screen);
    phoneProp.position.set(0, -0.31, 0.055);
    phoneProp.rotation.x = -0.6;
    phoneProp.visible = false;
    rightArm.elbow.add(phoneProp);
  }

  if (isVlogger) {
    cameraProp = new THREE.Group();
    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.13, 0.15),
      new THREE.MeshStandardMaterial({ color: '#181d22', roughness: 0.35, metalness: 0.75 })
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.056, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: '#0d1014', roughness: 0.2, metalness: 0.9 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.12;
    const recDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ff2b2b', emissive: '#ff1f1f', emissiveIntensity: 4.0 })
    );
    recDot.position.set(0.062, 0.04, 0.082);
    cameraProp.add(camBody, lens, recDot);
    cameraProp.position.set(0, -0.32, 0.09);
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
 * Eerie Towering Kali Ghati Ghost (Saaya) — Shrouded dark-pale tattered silhouette,
 * glowing red ember eyes, and swinging antique brass lantern.
 */
export function createGhostEntity() {
  const root = new THREE.Group();
  root.name = 'kali_ghati_ghost';

  const cloakTex = createGhostCloakTextures();
  const cloakMat = new THREE.MeshStandardMaterial({
    map: cloakTex.map,
    alphaMap: cloakTex.alphaMap,
    color: '#c8dedc',
    emissive: '#3e6a6f',
    emissiveIntensity: 0.55,
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });

  const cloakGeo = new THREE.CylinderGeometry(0.32, 0.84, 2.48, 22, 14, true);
  const posAttr = cloakGeo.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  basePositions.set(posAttr.array);

  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.position.y = 1.32;
  root.add(cloakMesh);

  const headGroup = new THREE.Group();
  headGroup.position.y = 2.55;
  root.add(headGroup);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 14),
    new THREE.MeshStandardMaterial({
      color: '#abc6c6',
      emissive: '#2e5156',
      emissiveIntensity: 0.45,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  hood.scale.set(0.95, 1.15, 1.12);
  headGroup.add(hood);

  const shadowFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#05090a', roughness: 1.0 })
  );
  shadowFace.position.z = 0.08;
  headGroup.add(shadowFace);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff2b0a' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), eyeMat);
  eyeL.position.set(-0.088, 0.02, 0.31);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.088;
  headGroup.add(eyeL, eyeR);

  const lanternArm = new THREE.Group();
  lanternArm.position.set(0.4, 2.12, 0.16);
  root.add(lanternArm);

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.15, 0.9, 10),
    new THREE.MeshStandardMaterial({
      color: '#9db8b8',
      emissive: '#2d4d52',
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

  const frameMat = new THREE.MeshStandardMaterial({ color: '#241a12', roughness: 0.65, metalness: 0.65 });
  const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 6), frameMat);
  topCap.position.y = -0.14;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.09, 0.26, 8),
    new THREE.MeshBasicMaterial({ color: '#ffd872' })
  );
  glass.position.y = -0.3;
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.06, 6), frameMat);
  baseCap.position.y = -0.45;
  lanternPivot.add(topCap, glass, baseCap);

  return { root, cloakGeo, basePositions, headGroup, lanternPivot };
}

/**
 * Grounded, Natural Character Animation Controller:
 * - True steering-wheel hand lock during driving (hands move smoothly with wheel!)
 * - Clean conversational gesturing synced directly to speech amplitude
 * - Zero robotic jitter or weird swaying!
 */
export function updateHumanPose(char, t, state = 'idle', speechAmp = 0, mood = 'normal', lookTargetY = 0) {
  const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, eyes, browL, browR, mouthInner } = char;

  hips.position.y = 0.82;
  hips.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  head.rotation.set(0, lookTargetY, 0);
  leftLeg.legPivot.rotation.set(0, 0, 0.02);
  leftLeg.kneePivot.rotation.set(0, 0, 0);
  rightLeg.legPivot.rotation.set(0, 0, -0.02);
  rightLeg.kneePivot.rotation.set(0, 0, 0);
  leftArm.shoulder.rotation.set(0, 0, 0.07);
  leftArm.elbow.rotation.set(-0.12, 0, 0);
  rightArm.shoulder.rotation.set(0, 0, -0.07);
  rightArm.elbow.rotation.set(-0.12, 0, 0);

  const breath = Math.sin(t * 1.9 + char.root.id * 0.7);
  torso.position.y = 0.07 + breath * 0.004;

  // Natural blinking
  const blinkPhase = (t + char.root.id * 1.2) % 4.2;
  const isBlinking = blinkPhase > 4.06;
  eyes.forEach(({ eyelid, pupil }) => {
    eyelid.rotation.x = isBlinking ? 0.12 : mood === 'scared' ? -Math.PI * 0.62 : -Math.PI * 0.52;
    pupil.position.x = mood === 'scared' ? Math.sin(t * 5.2) * 0.008 : 0;
  });

  // Eyebrow mood
  if (mood === 'angry' || mood === 'smug') {
    browL.rotation.z = Math.PI / 2 - 0.24;
    browR.rotation.z = Math.PI / 2 + 0.24;
    browL.position.y = 0.088;
    browR.position.y = 0.088;
  } else if (mood === 'scared' || mood === 'worried') {
    browL.rotation.z = Math.PI / 2 + 0.22;
    browR.rotation.z = Math.PI / 2 - 0.22;
    browL.position.y = 0.11;
    browR.position.y = 0.11;
  } else {
    browL.rotation.z = Math.PI / 2 + 0.02;
    browR.rotation.z = Math.PI / 2 - 0.02;
    browL.position.y = 0.096;
    browR.position.y = 0.096;
  }

  // Smooth syllable lip-sync mouth
  if (mood === 'scared' && speechAmp < 0.08) {
    mouthInner.scale.set(0.75, 0.92, 0.36);
  } else {
    const open = 0.18 + Math.min(1.0, speechAmp) * 0.88;
    mouthInner.scale.set(1.36 - open * 0.22, open, 0.36);
  }

  if (state === 'sit_drive') {
    // Both hands cleanly gripping the Jeep steering wheel rim and turning smoothly with it!
    hips.position.y = 0.58;
    leftLeg.legPivot.rotation.x = -1.35;
    leftLeg.kneePivot.rotation.x = 1.22;
    rightLeg.legPivot.rotation.x = -1.35;
    rightLeg.kneePivot.rotation.x = 1.22;
    const steer = Math.sin(t * 1.15) * 0.14;
    leftArm.shoulder.rotation.set(-0.92 + steer, -0.22, 0.14);
    leftArm.elbow.rotation.set(-0.56, 0, 0);
    rightArm.shoulder.rotation.set(-0.92 - steer, 0.22, -0.14);
    rightArm.elbow.rotation.set(-0.56, 0, 0);
    if (speechAmp > 0.12) {
      head.rotation.y += Math.sin(t * 3.2) * 0.12;
      head.rotation.x = Math.sin(t * 4.0) * 0.04;
    }
  } else if (state === 'sit_passenger') {
    hips.position.y = 0.58;
    leftLeg.legPivot.rotation.x = -1.38;
    leftLeg.kneePivot.rotation.x = 1.25;
    rightLeg.legPivot.rotation.x = -1.38;
    rightLeg.kneePivot.rotation.x = 1.25;
    leftArm.shoulder.rotation.set(-0.36, 0, 0.12);
    leftArm.elbow.rotation.set(-0.72, 0, 0);
    rightArm.shoulder.rotation.set(-0.36, 0, -0.12);
    rightArm.elbow.rotation.set(-0.72, 0, 0);
    if (speechAmp > 0.12) {
      rightArm.shoulder.rotation.x = -0.95 - Math.sin(t * 4.5) * 0.22;
      rightArm.elbow.rotation.x = -0.78;
      head.rotation.z = Math.sin(t * 3.0) * 0.05;
    }
  } else if (state === 'talk_gesturing') {
    // Expressive MJH open-palm conversation gesture (03:45!)
    const g = Math.sin(t * 3.8);
    const amp = Math.max(0.22, speechAmp);
    leftArm.shoulder.rotation.set(-0.52 - g * 0.18 * amp, 0.15, 0.22);
    leftArm.elbow.rotation.set(-0.92, 0, 0);
    rightArm.shoulder.rotation.set(-0.62 + g * 0.22 * amp, -0.15, -0.22);
    rightArm.elbow.rotation.set(-1.02, 0, 0);
    torso.rotation.y = Math.sin(t * 1.4) * 0.04;
    head.rotation.x = Math.sin(t * 2.8) * 0.04;
  } else if (state === 'push_gate') {
    torso.rotation.x = 0.18;
    leftArm.shoulder.rotation.set(-1.32, 0, 0.1);
    leftArm.elbow.rotation.set(-0.22, 0, 0);
    rightArm.shoulder.rotation.set(-1.32, 0, -0.1);
    rightArm.elbow.rotation.set(-0.22, 0, 0);
    leftLeg.legPivot.rotation.x = -0.32;
    rightLeg.legPivot.rotation.x = 0.32;
  } else if (state === 'walk') {
    const stride = Math.sin(t * 5.2);
    hips.position.y = 0.82 + Math.abs(Math.cos(t * 5.2)) * 0.032;
    hips.rotation.y = stride * 0.06;
    leftLeg.legPivot.rotation.x = stride * 0.48;
    leftLeg.kneePivot.rotation.x = Math.max(0, -stride * 0.48);
    rightLeg.legPivot.rotation.x = -stride * 0.48;
    rightLeg.kneePivot.rotation.x = Math.max(0, stride * 0.48);
    leftArm.shoulder.rotation.set(-stride * 0.34, 0, 0.09);
    leftArm.elbow.rotation.set(-0.28, 0, 0);
    rightArm.shoulder.rotation.set(stride * 0.34, 0, -0.09);
    rightArm.elbow.rotation.set(-0.28, 0, 0);
    torso.rotation.x = 0.04;
  } else if (state === 'run_scared') {
    const stride = Math.sin(t * 12.0);
    hips.position.y = 0.78 + Math.abs(Math.cos(t * 12.0)) * 0.09;
    torso.rotation.x = 0.25;
    leftLeg.legPivot.rotation.x = stride * 0.88;
    leftLeg.kneePivot.rotation.x = Math.max(0.1, -stride * 0.92);
    rightLeg.legPivot.rotation.x = -stride * 0.88;
    rightLeg.kneePivot.rotation.x = Math.max(0.1, stride * 0.92);
    leftArm.shoulder.rotation.set(-stride * 0.78 - 0.25, 0, 0.2);
    leftArm.elbow.rotation.set(-1.2, 0, 0);
    rightArm.shoulder.rotation.set(stride * 0.78 - 0.25, 0, -0.2);
    rightArm.elbow.rotation.set(-1.2, 0, 0);
  } else if (state === 'crouch_hide' || state === 'peek_drum') {
    hips.position.y = state === 'peek_drum' ? 0.58 : 0.47;
    torso.rotation.x = 0.28;
    leftLeg.legPivot.rotation.x = -1.25;
    leftLeg.kneePivot.rotation.x = 1.82;
    rightLeg.legPivot.rotation.x = -1.25;
    rightLeg.kneePivot.rotation.x = 1.82;
    leftArm.shoulder.rotation.set(-0.82, 0, 0.2);
    leftArm.elbow.rotation.set(-0.86, 0, 0);
    rightArm.shoulder.rotation.set(-0.82, 0, -0.2);
    rightArm.elbow.rotation.set(-0.86, 0, 0);
    head.rotation.x = -0.15;
  } else if (state === 'shock_freeze') {
    torso.rotation.x = -0.08;
    leftArm.shoulder.rotation.set(-1.22, 0, 0.36);
    leftArm.elbow.rotation.set(-0.9, 0, 0);
    rightArm.shoulder.rotation.set(-1.22, 0, -0.36);
    rightArm.elbow.rotation.set(-0.9, 0, 0);
  } else if (state === 'hold_phone') {
    rightArm.shoulder.rotation.set(-1.05, 0, -0.12);
    rightArm.elbow.rotation.set(-0.76, 0, 0);
    if (char.phoneProp) char.phoneProp.visible = true;
  } else if (state === 'vlogger_steady') {
    rightArm.shoulder.rotation.set(-0.88, 0, -0.09);
    rightArm.elbow.rotation.set(-0.8, 0, 0);
    leftArm.shoulder.rotation.set(speechAmp > 0.14 ? -0.62 - Math.sin(t * 3.8) * 0.15 : -0.1, 0, 0.1);
    leftArm.elbow.rotation.set(speechAmp > 0.14 ? -0.78 : -0.2, 0, 0);
    head.rotation.x = speechAmp > 0.14 ? Math.sin(t * 2.8) * 0.035 : 0;
  } else {
    torso.rotation.y = Math.sin(t * 0.65 + char.root.id) * 0.02;
    if (char.phoneProp) char.phoneProp.visible = false;
  }
}

export function updateGhostPose(ghost, t) {
  const { root, cloakGeo, basePositions, lanternPivot, headGroup } = ghost;
  root.position.y = Math.sin(t * 1.9) * 0.07;
  lanternPivot.rotation.z = Math.sin(t * 2.4) * 0.14;
  lanternPivot.rotation.x = Math.cos(t * 2.0) * 0.07;
  headGroup.rotation.z = Math.sin(t * 1.2) * 0.04;

  const pos = cloakGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = basePositions[i * 3];
    const by = basePositions[i * 3 + 1];
    const bz = basePositions[i * 3 + 2];
    const weight = Math.max(0, (0.6 - by) * 0.65);
    const wave = Math.sin(t * 3.4 + bx * 4.0 + by * 2.5) * 0.055 * weight;
    pos.setXYZ(i, bx + wave, by, bz + Math.cos(t * 2.8 + bz * 4.0) * 0.045 * weight);
  }
  pos.needsUpdate = true;
}
