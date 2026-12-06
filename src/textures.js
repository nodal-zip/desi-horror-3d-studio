import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Wet midnight road / weathered compound pavement with subtle stone slab seams, cracks & puddles
 */
export function createWetRoadTextures() {
  const size = 512;
  const rand = seededRandom(101);

  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  ctx.fillStyle = '#2c3837';
  ctx.fillRect(0, 0, size, size);

  // Subtle weathered asphalt & concrete grain
  for (let i = 0; i < 12000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(32 + rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 6},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle road shoulder edges & weathered center dashes
  ctx.fillStyle = 'rgba(145, 165, 158, 0.16)';
  ctx.fillRect(24, 0, 10, size);
  ctx.fillRect(size - 34, 0, 10, size);
  ctx.fillStyle = 'rgba(200, 185, 138, 0.16)';
  ctx.fillRect(size / 2 - 4, 42, 8, 168);
  ctx.fillRect(size / 2 - 4, 298, 8, 168);

  // Subtle wet tire tracks & organic cracks
  ctx.fillStyle = 'rgba(14, 22, 22, 0.24)';
  ctx.fillRect(110, 0, 68, size);
  ctx.fillRect(size - 178, 0, 68, size);

  ctx.strokeStyle = 'rgba(12, 18, 18, 0.55)';
  ctx.lineWidth = 1.5;
  for (let c = 0; c < 12; c++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 7; s++) {
      x += (rand() - 0.5) * 38;
      y += (rand() - 0.5) * 38;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const rough = createCanvas(size, size);
  const rctx = rough.getContext('2d');
  rctx.fillStyle = '#a4a4a4';
  rctx.fillRect(0, 0, size, size);
  for (let p = 0; p < 16; p++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 32 + rand() * 82;
    const ry = 24 + rand() * 68;
    const grad = rctx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
    grad.addColorStop(0, '#181818');
    grad.addColorStop(0.65, '#3c3c3c');
    grad.addColorStop(1, 'rgba(164,164,164,0)');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    rctx.fill();
  }

  const bump = createCanvas(size, size);
  const bctx = bump.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 8000; i++) {
    const v = Math.floor(95 + rand() * 75);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  return {
    map: finalizeTexture(albedo, 1, 16, true),
    roughnessMap: finalizeTexture(rough, 1, 16, false),
    bumpMap: finalizeTexture(bump, 1, 16, false),
  };
}

/**
 * Weathered red-brown brick pillars with crisp pale mortar lines & mossy corners (exact MJH 02:30 & 04:10)
 */
export function createBrickTextures(repeatX = 1.4, repeatY = 2.6) {
  const size = 512;
  const rand = seededRandom(202);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const bump = createCanvas(size, size);
  const bctx = bump.getContext('2d');

  // Visible weathered grey-beige mortar
  ctx.fillStyle = '#5c5850';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 6;
  const bh = size / rows;
  const bw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const pad = 4;
      const red = Math.floor(118 + rand() * 44);
      const grn = Math.floor(54 + rand() * 24);
      const blu = Math.floor(38 + rand() * 16);
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(x + pad, y + pad, bw - pad * 2, bh - pad * 2);

      ctx.fillStyle = `rgba(18, 22, 18, ${0.12 + rand() * 0.22})`;
      ctx.fillRect(x + pad, y + bh * 0.65, bw - pad * 2, bh * 0.35 - pad);

      if (rand() < 0.24) {
        ctx.fillStyle = `rgba(34, 62, 42, ${0.32 + rand() * 0.3})`;
        ctx.fillRect(x + pad, y + pad, (bw - pad * 2) * (0.4 + rand() * 0.5), bh * 0.45);
      }

      const bv = Math.floor(180 + rand() * 55);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + pad, y + pad, bw - pad * 2, bh - pad * 2);
    }
  }

  return {
    map: finalizeTexture(albedo, repeatX, repeatY, true),
    bumpMap: finalizeTexture(bump, repeatX, repeatY, false),
  };
}

/**
 * Deeply grooved gnarled Banyan & forest tree bark
 */
export function createBarkTextures(repeatX = 2, repeatY = 4) {
  const size = 512;
  const rand = seededRandom(303);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const bump = createCanvas(size, size);
  const bctx = bump.getContext('2d');

  ctx.fillStyle = '#2d251d';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const w = 3 + rand() * 10;
    const tone = Math.floor(28 + rand() * 38);
    ctx.fillStyle = `rgb(${tone + 12},${tone + 5},${tone - 4})`;
    ctx.fillRect(x, 0, w, size);

    const bv = Math.floor(70 + rand() * 150);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, 0, w, size);
  }

  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle = rand() < 0.72 ? 'rgba(12, 9, 7, 0.72)' : 'rgba(30, 56, 40, 0.38)';
    ctx.lineWidth = 2 + rand() * 4;
    ctx.beginPath();
    let x = rand() * size;
    ctx.moveTo(x, 0);
    for (let y = 0; y <= size; y += 32) {
      x += (rand() - 0.5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return {
    map: finalizeTexture(albedo, repeatX, repeatY, true),
    bumpMap: finalizeTexture(bump, repeatX, repeatY, false),
  };
}

/**
 * Damp forest grass & mossy yard ground (matches MJH 07:55 mossy green grass patches)
 */
export function createForestGroundTextures() {
  const size = 512;
  const rand = seededRandom(404);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');

  ctx.fillStyle = '#243829';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 44;
    const pick = rand();
    ctx.fillStyle =
      pick < 0.5
        ? 'rgba(34, 58, 38, 0.42)'
        : pick < 0.82
        ? 'rgba(42, 38, 28, 0.34)'
        : 'rgba(66, 48, 28, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 5200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() < 0.82 ? 'rgba(54, 86, 56, 0.52)' : 'rgba(128, 78, 34, 0.48)';
    ctx.fillRect(x, y, 2 + rand() * 3, 2);
  }

  return {
    map: finalizeTexture(albedo, 18, 18, true),
  };
}

/**
 * Galvanized / weathered iron metal texture for drum & wrought iron gate
 */
export function createRustedMetalTextures() {
  const size = 512;
  const rand = seededRandom(505);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const rough = createCanvas(size, size);
  const rctx = rough.getContext('2d');

  ctx.fillStyle = '#333d40';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#848484';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 44;
    ctx.fillStyle =
      rand() < 0.55
        ? `rgba(${96 + Math.floor(rand() * 40)}, ${52 + Math.floor(rand() * 18)}, 26, ${0.18 + rand() * 0.3})`
        : `rgba(22, 28, 30, ${0.22 + rand() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(albedo, 1, 1, true),
    roughnessMap: finalizeTexture(rough, 1, 1, false),
  };
}

/**
 * Fine painted hair strand texture (replaces toy sphere hair!)
 */
export function createHairTexture(baseHex = '#23170f') {
  const size = 256;
  const rand = seededRandom(612);
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    ctx.strokeStyle = rand() < 0.55 ? 'rgba(0,0,0,0.45)' : 'rgba(130,92,62,0.28)';
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 18, size * 0.5, x + (rand() - 0.5) * 12, size);
    ctx.stroke();
  }
  return finalizeTexture(c, 2, 1, true);
}

/**
 * Baked soft radial orange/amber ground light-pool decal (Blender EEVEE look at 0 GPU cost!)
 */
export function createGroundGlowDecalTexture(innerRgba = 'rgba(255, 138, 30, 0.55)', midRgba = 'rgba(255, 92, 12, 0.22)') {
  const size = 256;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, 'rgba(255, 80, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFogSpriteTexture() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(145, 200, 194, 0.26)');
  grad.addColorStop(0.5, 'rgba(82, 138, 134, 0.12)');
  grad.addColorStop(1, 'rgba(20, 48, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShirtTexture(baseHex, emblemText = '') {
  const size = 512;
  const rand = seededRandom(baseHex.length * 97 + 17);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(rand() * size, rand() * size, 3, 2);
  }

  const shade = ctx.createLinearGradient(0, 0, size, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.18)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.07)');
  shade.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);

  // Clean subtle soft cloth wrinkle shadows near waist
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(0, size * 0.84, size, size * 0.16);

  if (emblemText) {
    ctx.fillStyle = 'rgba(18, 18, 18, 0.42)';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(emblemText, size * 0.5, size * 0.36);
  }

  return finalizeTexture(canvas, 1, 1, true);
}

export function createGhostCloakTextures() {
  const size = 512;
  const rand = seededRandom(777);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const alpha = createCanvas(size, size);
  const actx = alpha.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#cad8d6');
  grad.addColorStop(0.45, '#7e8f8e');
  grad.addColorStop(0.85, '#253132');
  grad.addColorStop(1, '#121a1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() < 0.6 ? 'rgba(16, 22, 22, 0.25)' : 'rgba(225, 238, 236, 0.15)';
    ctx.fillRect(rand() * size, rand() * size, 4 + rand() * 14, 40 + rand() * 160);
  }

  actx.fillStyle = '#ffffff';
  actx.fillRect(0, 0, size, size * 0.8);
  for (let x = 0; x < size; x += 6) {
    const cutY = size * (0.76 + Math.sin(x * 0.08) * 0.06 + rand() * 0.16);
    actx.fillStyle = '#ffffff';
    actx.fillRect(x, size * 0.72, 6, Math.max(0, cutY - size * 0.72));
    actx.fillStyle = '#000000';
    actx.fillRect(x, cutY, 6, size - cutY);
  }

  return {
    map: finalizeTexture(albedo, 1, 1, true),
    alphaMap: finalizeTexture(alpha, 1, 1, false),
  };
}
