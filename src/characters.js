import * as THREE from 'three';
import { createShirtTexture, createGhostCloakTextures } from './textures.js';

/**
 * Creates an expressive MJH-inspired stylized 3D character (100% original designs).
 * Full articulated rig: hips -> torso -> head (eyes, pupils, eyelids, brows, animated mouth)
 * + shoulders/elbows/hands + legs/knees/shoes.
 */
export function createHumanCharacter(config) {
  const {
    name = 'char',
    shirtColor = '#d49a2a',
    pantsColor = '#26303a',
    skinColor = '#dfaa82',
    hairColor = '#1c1510',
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
    roughness: 0.62,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: createShirtTexture(shirtColor, isVlogger ? '' : emblem),
    roughness: 0.78,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.88,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#17191c',
    roughness: 0.7,
    metalness: 0.12,
  });

  // Hips / Pelvis pivot (y = 0.82)
  const hips = new THREE.Group();
  hips.position.y = 0.82;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.25), pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Legs
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.12, -0.06, 0);
    hips.add(legPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 12), pantsMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.38;
    legPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 6, 12), pantsMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.26), shoeMat);
    shoe.position.set(0, -0.35, 0.05);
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

  const chestGeo = new THREE.CylinderGeometry(0.24, 0.21, 0.56, 16);
  chestGeo.scale(1.12, 1, 0.72);
  const chest = new THREE.Mesh(chestGeo, shirtMat);
  chest.position.y = 0.28;
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  // Jacket collar detail for Vlogger or Chantu
  if (isVlogger) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.045, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#1b2024', roughness: 0.9 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.55;
    torso.add(collar);
  }

  // Arms
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.5, 0);
    torso.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.14, 6, 12), shirtMat);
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
    elbow.position.y = -0.32;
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
    hand.position.y = -0.27;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Neck + Stylized Sculpted Head (MJH-like readable proportions)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 12), skinMat);
  neck.position.y = 0.6;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.78;
  torso.add(head);

  // Main rounded-oval head
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 20), skinMat);
  skull.scale.set(0.94, 1.06, 0.92);
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.052, 10, 8);
  earGeo.scale(0.55, 1.15, 0.75);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.225, -0.01, -0.01);
  head.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.225;
  head.add(earR);

  // Subtle sculpted nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 10), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.015, 0.225);
  head.add(nose);

  // Eyes (glossy sclera + iris + pupil + blinkable eyelids)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f7f8f8', roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#111316', roughness: 0.15 });
  const eyes = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.078, 0.04, 0.195);
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), scleraMat);
    sclera.scale.set(1.0, 1.05, 0.65);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), pupilMat);
    pupil.position.set(0, 0, 0.024);
    eyeGroup.add(pupil);

    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      skinMat
    );
    eyelid.scale.set(1.02, 1.02, 0.72);
    eyelid.rotation.x = -Math.PI * 0.42;
    eyeGroup.add(eyelid);

    eyes.push({ eyeGroup, pupil, eyelid });
  });

  // Expressive Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.028), browMat);
  browL.position.set(-0.082, 0.105, 0.21);
  head.add(browL);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.028), browMat);
  browR.position.set(0.082, 0.105, 0.21);
  head.add(browR);

  // Articulated Animated Mouth (dark oral cavity + lips)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.098, 0.208);
  head.add(mouthGroup);

  const mouthInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#2b0d0d', roughness: 0.9 })
  );
  mouthInner.scale.set(1.35, 0.28, 0.45);
  mouthGroup.add(mouthInner);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.016, 0.02),
    new THREE.MeshStandardMaterial({ color: '#ecebe4', roughness: 0.4 })
  );
  teeth.position.set(0, 0.012, 0.015);
  mouthGroup.add(teeth);

  // Optional Round Eyeglasses (Bantu)
  if (glasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#15181c',
      roughness: 0.3,
      metalness: 0.75,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: '#c9e6ea',
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
    });
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 8, 24), frameMat);
      rim.position.set(side * 0.082, 0.038, 0.236);
      head.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.054, 18), lensMat);
      lens.position.set(side * 0.082, 0.038, 0.236);
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), frameMat);
    bridge.position.set(0, 0.044, 0.236);
    head.add(bridge);
  }

  // Optional Stylized Goatee Beard (Chantu)
  if (goatee) {
    const beardMat = new THREE.MeshStandardMaterial({ color: '#1b1410', roughness: 0.9 });
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.03), beardMat);
    mustache.position.set(0, -0.058, 0.222);
    head.add(mustache);
    const chinBeard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), beardMat);
    chinBeard.position.set(0, -0.165, 0.19);
    head.add(chinBeard);
    [-1, 1].forEach((side) => {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.115, 0.03), beardMat);
      sideBar.position.set(side * 0.065, -0.11, 0.21);
      head.add(sideBar);
    });
  }

  // Hair / Beanie Cap
  if (isVlogger) {
    // Dark Beanie + Dark Sunglasses
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.258, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: '#7a2224', roughness: 0.92 })
    );
    beanie.position.y = 0.03;
    head.add(beanie);
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.235, 0.04, 10, 22),
      new THREE.MeshStandardMaterial({ color: '#5c181a', roughness: 0.94 })
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.08;
    head.add(cuff);

    const shadesMat = new THREE.MeshStandardMaterial({
      color: '#080b0e',
      roughness: 0.15,
      metalness: 0.8,
    });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), shadesMat);
    shades.position.set(0, 0.04, 0.232);
    head.add(shades);
  } else {
    // Stylized Hair Cap + Spiky Tufts
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.252, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.scale.set(0.96, 1.04, 0.96);
    hairCap.position.y = 0.035;
    hairCap.rotation.x = -0.18;
    head.add(hairCap);

    if (spikyHair) {
      for (let i = 0; i < 11; i++) {
        const angle = (i / 11) * Math.PI * 1.4 - Math.PI * 0.7;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 6), hairMat);
        spike.position.set(
          Math.sin(angle) * 0.16,
          0.22 + (i % 3) * 0.025,
          Math.cos(angle) * 0.14 - 0.02
        );
        spike.rotation.z = -Math.sin(angle) * 0.45;
        spike.rotation.x = Math.cos(angle) * 0.35;
        head.add(spike);
      }
    }
  }

  // Optional Props attached to hands
  let phoneProp = null;
  let cameraProp = null;

  if (name === 'mantu') {
    phoneProp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.155, 0.014),
      new THREE.MeshStandardMaterial({ color: '#12161c', roughness: 0.3, metalness: 0.7 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068, 0.135),
      new THREE.MeshStandardMaterial({
        color: '#88ddff',
        emissive: '#3baaff',
        emissiveIntensity: 1.6,
      })
    );
    screen.position.z = 0.008;
    phoneProp.add(body, screen);
    phoneProp.position.set(0, -0.29, 0.06);
    phoneProp.rotation.x = -0.6;
    phoneProp.visible = false;
    rightArm.elbow.add(phoneProp);
  }

  if (isVlogger) {
    cameraProp = new THREE.Group();
    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.13, 0.16),
      new THREE.MeshStandardMaterial({ color: '#15181c', roughness: 0.4, metalness: 0.65 })
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.058, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.25, metalness: 0.85 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.12;
    const recDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 8, 8),
      new THREE.MeshStandardMaterial({
        color: '#ff2222',
        emissive: '#ff1a1a',
        emissiveIntensity: 3.5,
      })
    );
    recDot.position.set(0.06, 0.04, 0.085);
    const lcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#46747a',
        emissive: '#225258',
        emissiveIntensity: 1.4,
      })
    );
    lcd.rotation.y = Math.PI;
    lcd.position.set(0, 0, -0.082);
    cameraProp.add(camBody, lens, recDot, lcd);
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
 * Creates the towering Kali Ghati Ghost (Saaya) with tattered flowing cloak,
 * glowing ember-red eyes, and swaying antique brass lantern.
 */
export function createGhostEntity() {
  const root = new THREE.Group();
  root.name = 'kali_ghati_ghost';

  const cloakTex = createGhostCloakTextures();
  const cloakMat = new THREE.MeshStandardMaterial({
    map: cloakTex.map,
    alphaMap: cloakTex.alphaMap,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.05,
  });

  // Towering draped body cone (2.4m)
  const cloakGeo = new THREE.CylinderGeometry(0.28, 0.72, 2.35, 24, 16, true);
  // Store base vertex positions for ghostly wind wave
  const posAttr = cloakGeo.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  basePositions.set(posAttr.array);

  const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
  cloakMesh.position.y = 1.25;
  cloakMesh.castShadow = true;
  root.add(cloakMesh);

  // Dark inner core shadow so ghost looks solid inside the tattered robe
  const innerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.36, 1.9, 12),
    new THREE.MeshStandardMaterial({ color: '#050809', roughness: 1.0 })
  );
  innerCore.position.y = 1.3;
  root.add(innerCore);

  // Deep Hooded Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 2.42;
  root.add(headGroup);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 16),
    new THREE.MeshStandardMaterial({ color: '#1b2223', roughness: 0.95, side: THREE.DoubleSide })
  );
  hood.scale.set(0.95, 1.15, 1.12);
  headGroup.add(hood);

  const shadowFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#030506', roughness: 1.0 })
  );
  shadowFace.position.z = 0.06;
  headGroup.add(shadowFace);

  // Two intense glowing ember-red eyes (drives bloom!)
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#ff3300',
    emissive: '#ff1e00',
    emissiveIntensity: 5.5,
    roughness: 0.1,
  });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), eyeMat);
  eyeL.position.set(-0.085, 0.02, 0.285);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  headGroup.add(eyeL, eyeR);

  const eyeGlow = new THREE.PointLight('#ff2200', 1.8, 4.5);
  eyeGlow.position.set(0, 0.02, 0.4);
  headGroup.add(eyeGlow);

  // Extended spectral arm holding swaying broken brass lantern
  const lanternArm = new THREE.Group();
  lanternArm.position.set(0.36, 2.05, 0.15);
  root.add(lanternArm);

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.14, 0.85, 10),
    new THREE.MeshStandardMaterial({ color: '#2b3334', roughness: 0.95 })
  );
  sleeve.rotation.x = Math.PI * 0.38;
  sleeve.position.set(0, -0.18, 0.34);
  lanternArm.add(sleeve);

  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, -0.35, 0.72);
  lanternArm.add(lanternPivot);

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#2a1f16',
    roughness: 0.7,
    metalness: 0.6,
  });
  const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 6), frameMat);
  topCap.position.y = -0.14;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.08, 0.24, 8),
    new THREE.MeshStandardMaterial({
      color: '#ffd266',
      emissive: '#ffaa22',
      emissiveIntensity: 4.0,
      transparent: true,
      opacity: 0.92,
    })
  );
  glass.position.y = -0.3;
  const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.06, 6), frameMat);
  baseCap.position.y = -0.44;

  const ghostLanternLight = new THREE.PointLight('#ffaa28', 6.5, 14, 1.5);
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
 * Deterministic animation updater for human characters.
 */
export function updateHumanPose(char, t, state = 'idle', speechAmp = 0, mood = 'normal', lookTargetY = 0) {
  const { hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, eyes, browL, browR, mouthInner } =
    char;

  // Reset base transforms
  hips.position.y = 0.82;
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

  // Organic breathing
  const breath = Math.sin(t * 2.3 + char.root.id * 0.7);
  torso.position.y = 0.08 + breath * 0.008;

  // Natural blinking every ~3.8 seconds
  const blinkPhase = (t + char.root.id * 1.1) % 3.8;
  const isBlinking = blinkPhase > 3.66;
  eyes.forEach(({ eyelid, pupil }) => {
    eyelid.rotation.x = isBlinking ? 0.08 : mood === 'scared' ? -Math.PI * 0.56 : -Math.PI * 0.42;
    const dart = mood === 'scared' ? Math.sin(t * 7.5) * 0.012 : Math.sin(t * 0.9) * 0.006;
    pupil.position.x = dart;
  });

  // Eyebrow mood
  if (mood === 'angry' || mood === 'smug') {
    browL.rotation.z = -0.22;
    browR.rotation.z = 0.22;
    browL.position.y = 0.098;
    browR.position.y = 0.098;
  } else if (mood === 'scared' || mood === 'worried') {
    browL.rotation.z = 0.28;
    browR.rotation.z = -0.28;
    browL.position.y = 0.122;
    browR.position.y = 0.122;
  } else {
    browL.rotation.z = 0.03;
    browR.rotation.z = -0.03;
    browL.position.y = 0.106;
    browR.position.y = 0.106;
  }

  // Real-time speech lip-sync mouth
  if (mood === 'scared' && speechAmp < 0.12) {
    mouthInner.scale.set(0.85, 0.95, 0.5); // terrified O-shape
  } else {
    const open = 0.22 + Math.min(1.0, speechAmp) * 0.92;
    mouthInner.scale.set(1.25 - open * 0.18, open, 0.45);
  }

  // State machine poses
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
      rightArm.shoulder.rotation.x = -1.25 - speechAmp * 0.35;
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
    const amp = Math.max(0.25, speechAmp);
    leftArm.shoulder.rotation.set(-0.55 - g * 0.35 * amp, 0, 0.25);
    leftArm.elbow.rotation.set(-0.95, 0, 0);
    rightArm.shoulder.rotation.set(-0.65 + g * 0.42 * amp, 0, -0.28);
    rightArm.elbow.rotation.set(-1.05, 0, 0);
    torso.rotation.y = Math.sin(t * 2.1) * 0.08;
    head.rotation.x = Math.sin(t * 4.0) * 0.06;
  } else if (state === 'walk') {
    const stride = Math.sin(t * 5.8);
    hips.position.y = 0.82 + Math.abs(Math.cos(t * 5.8)) * 0.05;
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
    hips.position.y = 0.78 + Math.abs(Math.cos(t * 13.5)) * 0.12;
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
    hips.position.y = state === 'peek_drum' ? 0.56 : 0.46;
    torso.rotation.x = 0.38;
    leftLeg.legPivot.rotation.x = -1.25;
    leftLeg.kneePivot.rotation.x = 1.9;
    rightLeg.legPivot.rotation.x = -1.25;
    rightLeg.kneePivot.rotation.x = 1.9;
    leftArm.shoulder.rotation.set(-0.9, 0, 0.25);
    leftArm.elbow.rotation.set(-0.9, 0, 0);
    rightArm.shoulder.rotation.set(-0.9, 0, -0.25);
    rightArm.elbow.rotation.set(-0.9, 0, 0);
    // Trembling shiver in fear
    torso.rotation.z = Math.sin(t * 28.0) * 0.025;
    head.rotation.x = -0.22;
  } else if (state === 'shock_freeze') {
    torso.rotation.x = -0.14;
    leftArm.shoulder.rotation.set(-1.45, 0, 0.45);
    leftArm.elbow.rotation.set(-1.0, 0, 0);
    rightArm.shoulder.rotation.set(-1.45, 0, -0.45);
    rightArm.elbow.rotation.set(-1.0, 0, 0);
    torso.rotation.z = Math.sin(t * 32.0) * 0.03;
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
    // subtle idle sway
    torso.rotation.y = Math.sin(t * 0.9 + char.root.id) * 0.04;
    if (char.phoneProp) char.phoneProp.visible = false;
  }
}

/**
 * Animates the Kali Ghati Ghost (tattered cloak wave + floating glide + lantern sway).
 */
export function updateGhostPose(ghost, t) {
  const { root, cloakGeo, basePositions, lanternPivot, ghostLanternLight, headGroup } = ghost;

  // Spectral hovering & swaying lantern
  root.position.y = Math.sin(t * 2.1) * 0.09;
  lanternPivot.rotation.z = Math.sin(t * 2.8) * 0.16;
  lanternPivot.rotation.x = Math.cos(t * 2.2) * 0.09;
  ghostLanternLight.intensity = 5.8 + Math.sin(t * 11.3) * 0.8 + Math.cos(t * 19.1) * 0.45;
  headGroup.rotation.z = Math.sin(t * 1.4) * 0.06;

  // Vertex cloth wind ripple along bottom half of cloak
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
