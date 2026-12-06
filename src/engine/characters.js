import * as THREE from 'three';
import { createShirtTexture, createGhostCloakTextures } from '../textures.js';

/**
 * Generates a crisp MJH-inspired stylized facial texture (clean bold eyebrows,
 * iconic goatee/beard, subtle nose shadow, blush) so faces look sharp & charming
 * from every angle instead of dark flat spheres.
 */
function createFaceTexture({ skinColor = '#e9b890', goatee = false, isVlogger = false }) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Warm even stylized skin base
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, size, size);

  // Soft warm forehead/cheek highlight (UV center of front face is x = 0.5, y = 0.5)
  const faceGrad = ctx.createRadialGradient(size * 0.5, size * 0.48, 12, size * 0.5, size * 0.5, 160);
  faceGrad.addColorStop(0, 'rgba(255, 232, 206, 0.28)');
  faceGrad.addColorStop(1, 'rgba(130, 72, 42, 0.14)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle cartoon rosy cheeks
  ctx.fillStyle = 'rgba(218, 110, 92, 0.16)';
  ctx.beginPath();
  ctx.ellipse(size * 0.405, size * 0.545, 26, 15, 0, 0, Math.PI * 2);
  ctx.ellipse(size * 0.595, size * 0.545, 26, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic MJH-style crisp geometric goatee/mustache for Chantu
  if (goatee) {
    ctx.strokeStyle = '#18110d';
    ctx.fillStyle = '#18110d';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    // Mustache bar
    ctx.fillRect(size * 0.425, size * 0.57, size * 0.15, 12);
    // Side vertical bars framing the mouth cleanly
    ctx.fillRect(size * 0.425, size * 0.57, 11, 56);
    ctx.fillRect(size * 0.575 - 11, size * 0.57, 11, 56);
    // Chin strap base
    ctx.fillRect(size * 0.425, size * 0.675, size * 0.15, 13);
  }

  if (isVlogger) {
    // Rugged stubble jaw for the Horror Vlogger
    ctx.fillStyle = 'rgba(22, 18, 15, 0.55)';
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.64, 58, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * MJH-Calibrated Stylized Expressive 3D Character (100% Original Designs).
 * Larger, ultra-readable stylized heads, glossy big eyes, crisp round glasses,
 * saturated shirts with KGH emblem, and responsive syllable lip-sync.
 */
export function createHumanCharacter(config) {
  const {
    name = 'char',
    shirtColor = '#e8a81c',
    pantsColor = '#28364a',
    skinColor = '#ebb990',
    hairColor = '#21160e',
    glasses = false,
    goatee = false,
    spikyHair = true,
    scale = 1.0,
    emblem = 'KGH',
    isVlogger = false,
  } = config;

  const root = new THREE.Group();
  root.name = name;
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.55,
    metalness: 0.02,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createFaceTexture({ skinColor, goatee, isVlogger }),
    roughness: 0.52,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: createShirtTexture(shirtColor, isVlogger ? '' : emblem),
    roughness: 0.68,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#1b1e22',
    roughness: 0.65,
    metalness: 0.1,
  });

  // Hips / Pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.8;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.26), pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.125, -0.05, 0);
    hips.add(legPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.27, 6, 12), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.37;
    legPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.25, 6, 12), pantsMat);
    shin.position.y = -0.17;
    shin.castShadow = true;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.26), shoeMat);
    shoe.position.set(0, -0.34, 0.05);
    shoe.castShadow = true;
    kneePivot.add(shoe);

    return { legPivot, kneePivot };
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chestGeo = new THREE.CylinderGeometry(0.245, 0.215, 0.56, 18);
  chestGeo.scale(1.12, 1, 0.72);
  const chest = new THREE.Mesh(chestGeo, shirtMat);
  chest.position.y = 0.28;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Crisp crew-neck collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.032, 8, 18),
    new THREE.MeshStandardMaterial({ color: isVlogger ? '#181d22' : '#1b1b1b', roughness: 0.85 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.55;
  torso.add(collar);

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.49, 0);
    torso.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.14, 6, 12), shirtMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.058, 0.18, 6, 12),
      isVlogger ? shirtMat : skinMat
    );
    upperArm.position.y = -0.22;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.31;
    shoulder.add(elbow);

    const foreArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.2, 6, 12),
      isVlogger ? shirtMat : skinMat
    );
    foreArm.position.y = -0.14;
    foreArm.castShadow = true;
    elbow.add(foreArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    hand.scale.set(0.95, 1.1, 0.75);
    hand.position.y = -0.26;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Neck + MJH-Proportioned Expressive Stylized Head (slightly larger for comedy readability!)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.12, 12), skinMat);
  neck.position.y = 0.6;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.81;
  torso.add(head);

  // Sphere rotated -Math.PI/2 on Y so UV u=0.5 faces directly +Z!
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.285, 28, 22), faceMat);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.96, 1.04, 0.96);
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.056, 10, 8);
  earGeo.scale(0.55, 1.15, 0.75);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.27, -0.01, -0.01);
  head.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.27;
  head.add(earR);

  // Expressive Eyes (Larger, Bright White Sclera + Dark Iris + Glossy Specular Highlight!)
  const scleraMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 0.14,
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyes = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.092, 0.036, 0.232);
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), scleraMat);
    sclera.scale.set(1.05, 1.05, 0.58);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.026);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), glintMat);
    glint.position.set(0.009, 0.011, 0.044);
    eyeGroup.add(glint);

    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      skinMat
    );
    eyelid.scale.set(1.06, 1.05, 0.68);
    eyelid.rotation.x = -Math.PI * 0.45;
    eyeGroup.add(eyelid);

    eyes.push({ eyeGroup, pupil, eyelid });
  });

  // Bold Cartoon-Readable Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.03), browMat);
  browL.position.set(-0.095, 0.116, 0.242);
  head.add(browL);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.03), browMat);
  browR.position.set(0.095, 0.116, 0.242);
  head.add(browR);

  // Expressive Animated Mouth (Clearly readable open dark mouth + bright teeth)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.105, 0.248);
  head.add(mouthGroup);

  const mouthInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#380e10', roughness: 0.85 })
  );
  mouthInner.scale.set(1.38, 0.28, 0.42);
  mouthGroup.add(mouthInner);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.018, 0.022),
    new THREE.MeshStandardMaterial({ color: '#f8f7f2', roughness: 0.3 })
  );
  teeth.position.set(0, 0.014, 0.016);
  mouthGroup.add(teeth);

  // Crisp Gold/Dark Round Spectacles (Bantu & Chantu look!)
  if (glasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: goatee ? '#d4a648' : '#181c20',
      roughness: 0.28,
      metalness: 0.78,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#d8f2f5',
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 8, 24), frameMat);
      rim.position.set(side * 0.094, 0.036, 0.278);
      head.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 20), lensMat);
      lens.position.set(side * 0.094, 0.036, 0.278);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.012), frameMat);
    bridge.position.set(0, 0.044, 0.278);
    head.add(bridge);
  }

  // Hair / Beanie
  if (isVlogger) {
    const beanieMat = new THREE.MeshStandardMaterial({ color: '#a82c2c', roughness: 0.88 });
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.298, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      beanieMat
    );
    beanie.position.y = 0.03;
    head.add(beanie);
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.275, 0.042, 10, 22),
      new THREE.MeshStandardMaterial({ color: '#7d1e1e', roughness: 0.9 })
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.08;
    head.add(cuff);

    const shadesMat = new THREE.MeshStandardMaterial({
      color: '#0b0e12',
      roughness: 0.14,
      metalness: 0.85,
    });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.092, 0.045), shadesMat);
    shades.position.set(0, 0.038, 0.272);
    head.add(shades);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.292, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.scale.set(0.98, 1.02, 0.98);
    hairCap.position.y = 0.042;
    hairCap.rotation.x = -0.18;
    head.add(hairCap);

    if (spikyHair) {
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 1.5 - Math.PI * 0.75;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 6), hairMat);
        spike.position.set(
          Math.sin(angle) * 0.19,
          0.25 + (i % 3) * 0.025,
          Math.cos(angle) * 0.17 - 0.02
        );
        spike.rotation.z = -Math.sin(angle) * 0.45;
        spike.rotation.x = Math.cos(angle) * 0.35;
        head.add(spike);
      }
    }
  }

  // Props: Mantu's glowing smartphone & Vlogger's DSLR camera
  let phoneProp = null;
  let cameraProp = null;

  if (name === 'mantu') {
    phoneProp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.165, 0.016),
      new THREE.MeshStandardMaterial({ color: '#141920', roughness: 0.3, metalness: 0.75 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.075, 0.145),
      new THREE.MeshStandardMaterial({
        color: '#a8ecff',
        emissive: '#4cc3ff',
        emissiveIntensity: 2.2,
      })
    );
    screen.position.z = 0.009;
    phoneProp.add(body, screen);
    phoneProp.position.set(0, -0.29, 0.06);
    phoneProp.rotation.x = -0.6;
    phoneProp.visible = false;
    rightArm.elbow.add(phoneProp);
  }

  if (isVlogger) {
    cameraProp = new THREE.Group();
    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.14, 0.17),
      new THREE.MeshStandardMaterial({ color: '#1b2026', roughness: 0.4, metalness: 0.7 })
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.062, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#101317', roughness: 0.22, metalness: 0.85 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.13;
    const recDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshStandardMaterial({
        color: '#ff2b2b',
        emissive: '#ff1f1f',
        emissiveIntensity: 4.0,
      })
    );
    recDot.position.set(0.068, 0.044, 0.09);
    cameraProp.add(camBody, lens, recDot);
    cameraProp.position.set(0, -0.28, 0.1);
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
 * Towering Luminous Spectral Ghost (Saaya) — clearly readable in fog!
 * Soft ghostly cyan-white self-lit tattered cloak + blazing red ember eyes + swinging golden lantern.
 */
export function createGhostEntity() {
  const root = new THREE.Group();
  root.name = 'kali_ghati_ghost';

  const cloakTex = createGhostCloakTextures();
  const cloakMat = new THREE.MeshStandardMaterial({
    map: cloakTex.map,
    alphaMap: cloakTex.alphaMap,
    color: '#d6eceb',
    emissive: '#4d7c82',
    emissiveIntensity: 0.55, // ensures Ghost NEVER vanishes into black!
    transparent: true,
    alphaTest: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.05,
  });

  const cloakGeo = new THREE.CylinderGeometry(0.32, 0.82, 2.45, 24, 16, true);
  const posAttr = cloakGeo.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  basePositions.set(posAttr.array);

  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.position.y = 1.3;
  cloakMesh.castShadow = true;
  root.add(cloakMesh);

  // Subtle ghostly aura light illuminating the cloak & surrounding mist
  const auraLight = new THREE.PointLight('#7cd8dc', 4.5, 11, 1.4);
  auraLight.position.set(0, 1.9, 0.85);
  root.add(auraLight);

  const headGroup = new THREE.Group();
  headGroup.position.y = 2.52;
  root.add(headGroup);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 18, 16),
    new THREE.MeshStandardMaterial({
      color: '#b4cece',
      emissive: '#35595e',
      emissiveIntensity: 0.45,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  hood.scale.set(0.95, 1.15, 1.12);
  headGroup.add(hood);

  const shadowFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#070c0d', roughness: 1.0 })
  );
  shadowFace.position.z = 0.08;
  headGroup.add(shadowFace);

  // Two blazing ember-red eyes
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#ff3b14',
    emissive: '#ff2200',
    emissiveIntensity: 6.0,
    roughness: 0.1,
  });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), eyeMat);
  eyeL.position.set(-0.09, 0.02, 0.31);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  headGroup.add(eyeL, eyeR);

  const eyeGlow = new THREE.PointLight('#ff3000', 2.8, 5.5);
  eyeGlow.position.set(0, 0.02, 0.45);
  headGroup.add(eyeGlow);

  // Extended arm holding glowing swinging lantern
  const lanternArm = new THREE.Group();
  lanternArm.position.set(0.4, 2.1, 0.16);
  root.add(lanternArm);

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.15, 0.9, 10),
    new THREE.MeshStandardMaterial({
      color: '#a8c2c2',
      emissive: '#345559',
      emissiveIntensity: 0.4,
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
      emissiveIntensity: 4.5,
    })
  );
  glass.position.y = -0.3;
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.06, 6), frameMat);
  baseCap.position.y = -0.45;

  const ghostLanternLight = new THREE.PointLight('#ffaa28', 11.0, 18, 1.4);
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

export function updateHumanPose(char, t, state = 'idle', speechAmp = 0, mood = 'normal', lookTargetY = 0) {
  const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, eyes, browL, browR, mouthInner } = char;

  hips.position.y = 0.8;
  hips.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0);
  head.rotation.set(0, lookTargetY, 0);
  leftLeg.legPivot.rotation.set(0, 0, 0);
  leftLeg.kneePivot.rotation.set(0, 0, 0);
  rightLeg.legPivot.rotation.set(0, 0, 0);
  rightLeg.kneePivot.rotation.set(0, 0, 0);
  leftArm.shoulder.rotation.set(0, 0, 0.08);
  leftArm.elbow.rotation.set(-0.15, 0, 0);
  rightArm.shoulder.rotation.set(0, 0, -0.08);
  rightArm.elbow.rotation.set(-0.15, 0, 0);

  const breath = Math.sin(t * 2.3 + char.root.id * 0.7);
  torso.position.y = 0.08 + breath * 0.008;

  const blinkPhase = (t + char.root.id * 1.1) % 3.8;
  const isBlinking = blinkPhase > 3.67;
  eyes.forEach(({ eyelid, pupil }) => {
    eyelid.rotation.x = isBlinking ? 0.08 : mood === 'scared' ? -Math.PI * 0.58 : -Math.PI * 0.45;
    const dart = mood === 'scared' ? Math.sin(t * 7.5) * 0.014 : Math.sin(t * 0.9) * 0.006;
    pupil.position.x = dart;
  });

  if (mood === 'angry' || mood === 'smug') {
    browL.rotation.z = -0.22;
    browR.rotation.z = 0.22;
    browL.position.y = 0.106;
    browR.position.y = 0.106;
  } else if (mood === 'scared' || mood === 'worried') {
    browL.rotation.z = 0.28;
    browR.rotation.z = -0.28;
    browL.position.y = 0.132;
    browR.position.y = 0.132;
  } else {
    browL.rotation.z = 0.03;
    browR.rotation.z = -0.03;
    browL.position.y = 0.116;
    browR.position.y = 0.116;
  }

  if (mood === 'scared' && speechAmp < 0.12) {
    mouthInner.scale.set(0.88, 1.0, 0.5);
  } else {
    const open = 0.24 + Math.min(1.0, speechAmp) * 0.95;
    mouthInner.scale.set(1.3 - open * 0.18, open, 0.45);
  }

  if (state === 'sit_drive') {
    hips.position.y = 0.58;
    leftLeg.legPivot.rotation.x = -1.35;
    leftLeg.kneePivot.rotation.x = 1.2;
    rightLeg.legPivot.rotation.x = -1.35;
    rightLeg.kneePivot.rotation.x = 1.2;
    const steer = Math.sin(t * 1.4) * 0.14;
    leftArm.shoulder.rotation.set(-1.05 + steer * 0.5, 0, 0.18);
    leftArm.elbow.rotation.set(-0.45, 0, 0);
    rightArm.shoulder.rotation.set(-1.05 - steer * 0.5, 0, -0.18);
    rightArm.elbow.rotation.set(-0.45, 0, 0);
    head.rotation.x = Math.sin(t * 3.0) * 0.03;
    if (speechAmp > 0.12) {
      head.rotation.y += Math.sin(t * 4.5) * 0.16;
      rightArm.shoulder.rotation.x = -1.22 - speechAmp * 0.35;
    }
  } else if (state === 'sit_passenger') {
    hips.position.y = 0.58;
    leftLeg.legPivot.rotation.x = -1.38;
    leftLeg.kneePivot.rotation.x = 1.25;
    rightLeg.legPivot.rotation.x = -1.38;
    rightLeg.kneePivot.rotation.x = 1.25;
    leftArm.shoulder.rotation.set(-0.45, 0, 0.15);
    leftArm.elbow.rotation.set(-0.8, 0, 0);
    rightArm.shoulder.rotation.set(-0.45, 0, -0.15);
    rightArm.elbow.rotation.set(-0.8, 0, 0);
    if (speechAmp > 0.12) {
      rightArm.shoulder.rotation.x = -1.1 - Math.sin(t * 6.5) * 0.35;
      rightArm.elbow.rotation.x = -0.65;
      head.rotation.z = Math.sin(t * 4.2) * 0.08;
    }
  } else if (state === 'talk_gesturing') {
    const g = Math.sin(t * 5.2);
    const amp = Math.max(0.28, speechAmp);
    leftArm.shoulder.rotation.set(-0.55 - g * 0.35 * amp, 0, 0.25);
    leftArm.elbow.rotation.set(-0.95, 0, 0);
    rightArm.shoulder.rotation.set(-0.65 + g * 0.42 * amp, 0, -0.28);
    rightArm.elbow.rotation.set(-1.05, 0, 0);
    torso.rotation.y = Math.sin(t * 2.1) * 0.08;
    head.rotation.x = Math.sin(t * 4.0) * 0.06;
  } else if (state === 'walk') {
    const stride = Math.sin(t * 5.8);
    hips.position.y = 0.8 + Math.abs(Math.cos(t * 5.8)) * 0.05;
    leftLeg.legPivot.rotation.x = stride * 0.55;
    leftLeg.kneePivot.rotation.x = Math.max(0, -stride * 0.55);
    rightLeg.legPivot.rotation.x = -stride * 0.55;
    rightLeg.kneePivot.rotation.x = Math.max(0, stride * 0.55);
    leftArm.shoulder.rotation.set(-stride * 0.42, 0, 0.12);
    leftArm.elbow.rotation.set(-0.35, 0, 0);
    rightArm.shoulder.rotation.set(stride * 0.42, 0, -0.12);
    rightArm.elbow.rotation.set(-0.35, 0, 0);
    torso.rotation.x = 0.06;
  } else if (state === 'run_scared') {
    const stride = Math.sin(t * 13.5);
    hips.position.y = 0.76 + Math.abs(Math.cos(t * 13.5)) * 0.12;
    torso.rotation.x = 0.26;
    leftLeg.legPivot.rotation.x = stride * 0.95;
    leftLeg.kneePivot.rotation.x = Math.max(0.1, -stride * 1.0);
    rightLeg.legPivot.rotation.x = -stride * 0.95;
    rightLeg.kneePivot.rotation.x = Math.max(0.1, stride * 1.0);
    leftArm.shoulder.rotation.set(-stride * 0.85 - 0.3, 0, 0.25);
    leftArm.elbow.rotation.set(-1.25, 0, 0);
    rightArm.shoulder.rotation.set(stride * 0.85 - 0.3, 0, -0.25);
    rightArm.elbow.rotation.set(-1.25, 0, 0);
  } else if (state === 'crouch_hide' || state === 'peek_drum') {
    hips.position.y = state === 'peek_drum' ? 0.58 : 0.46;
    torso.rotation.x = 0.32;
    leftLeg.legPivot.rotation.x = -1.25;
    leftLeg.kneePivot.rotation.x = 1.9;
    rightLeg.legPivot.rotation.x = -1.25;
    rightLeg.kneePivot.rotation.x = 1.9;
    leftArm.shoulder.rotation.set(-0.9, 0, 0.25);
    leftArm.elbow.rotation.set(-0.9, 0, 0);
    rightArm.shoulder.rotation.set(-0.9, 0, -0.25);
    rightArm.elbow.rotation.set(-0.9, 0, 0);
    torso.rotation.z = Math.sin(t * 26.0) * 0.025;
    head.rotation.x = -0.18;
  } else if (state === 'shock_freeze') {
    torso.rotation.x = -0.12;
    leftArm.shoulder.rotation.set(-1.42, 0, 0.45);
    leftArm.elbow.rotation.set(-1.0, 0, 0);
    rightArm.shoulder.rotation.set(-1.42, 0, -0.45);
    rightArm.elbow.rotation.set(-1.0, 0, 0);
    torso.rotation.z = Math.sin(t * 30.0) * 0.03;
  } else if (state === 'hold_phone') {
    rightArm.shoulder.rotation.set(-1.12, 0, -0.15);
    rightArm.elbow.rotation.set(-0.75, 0, 0);
    if (char.phoneProp) char.phoneProp.visible = true;
  } else if (state === 'vlogger_film') {
    rightArm.shoulder.rotation.set(-1.05, 0, -0.12);
    rightArm.elbow.rotation.set(-0.85, 0, 0);
    leftArm.shoulder.rotation.set(-0.6, 0, 0.2);
    leftArm.elbow.rotation.set(-0.8, 0, 0);
    if (speechAmp > 0.12) {
      leftArm.shoulder.rotation.x = -1.0 - Math.sin(t * 5.2) * 0.25;
    }
  } else {
    torso.rotation.y = Math.sin(t * 0.9 + char.root.id) * 0.04;
    if (char.phoneProp) char.phoneProp.visible = false;
  }
}

export function updateGhostPose(ghost, t) {
  const { root, cloakGeo, basePositions, lanternPivot, ghostLanternLight, headGroup } = ghost;
  root.position.y = Math.sin(t * 2.1) * 0.09;
  lanternPivot.rotation.z = Math.sin(t * 2.8) * 0.16;
  lanternPivot.rotation.x = Math.cos(t * 2.2) * 0.09;
  ghostLanternLight.intensity = 10.5 + Math.sin(t * 11.3) * 1.1;
  headGroup.rotation.z = Math.sin(t * 1.4) * 0.06;

  const pos = cloakGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = basePositions[i * 3];
    const by = basePositions[i * 3 + 1];
    const bz = basePositions[i * 3 + 2];
    const weight = Math.max(0, (0.6 - by) * 0.65);
    const wave = Math.sin(t * 3.8 + bx * 4.0 + by * 2.5) * 0.065 * weight;
    pos.setXYZ(i, bx + wave, by, bz + Math.cos(t * 3.1 + bz * 4.0) * 0.055 * weight);
  }
  pos.needsUpdate = true;
}
