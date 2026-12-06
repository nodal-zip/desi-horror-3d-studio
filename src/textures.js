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
 * Wet midnight forest road: dark tarmac + subtle cracks + glossy rainwater puddles
 */
export function createWetRoadTextures() {
  const size = 512;
  const rand = seededRandom(101);

  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  ctx.fillStyle = '#1b2022';
  ctx.fillRect(0, 0, size, size);

  // Fine asphalt aggregate
  for (let i = 0; i < 14000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(20 + rand() * 28);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Faint weathered lane edges & central faded dashes
  ctx.fillStyle = 'rgba(130, 145, 138, 0.14)';
  ctx.fillRect(28, 0, 8, size);
  ctx.fillRect(size - 36, 0, 8, size);
  ctx.fillStyle = 'rgba(195, 180, 130, 0.18)';
  ctx.fillRect(size / 2 - 4, 40, 8, 170);
  ctx.fillRect(size / 2 - 4, 300, 8, 170);

  // Subtle cracks
  ctx.strokeStyle = 'rgba(8, 11, 12, 0.65)';
  ctx.lineWidth = 1.5;
  for (let c = 0; c < 14; c++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (rand() - 0.5) * 40;
      y += (rand() - 0.5) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Roughness map (dark = glossy wet puddle, light = damp asphalt)
  const rough = createCanvas(size, size);
  const rctx = rough.getContext('2d');
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, size, size);
  for (let p = 0; p < 18; p++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 30 + rand() * 85;
    const ry = 24 + rand() * 70;
    const grad = rctx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
    grad.addColorStop(0, '#161616');
    grad.addColorStop(0.65, '#383838');
    grad.addColorStop(1, 'rgba(168,168,168,0)');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    rctx.fill();
  }

  // Bump map
  const bump = createCanvas(size, size);
  const bctx = bump.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const v = Math.floor(95 + rand() * 75);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  return {
    map: finalizeTexture(albedo, 1, 14, true),
    roughnessMap: finalizeTexture(rough, 1, 14, false),
    bumpMap: finalizeTexture(bump, 1, 14, false),
  };
}

/**
 * Aged weathered red-brown bricks with dark mortar & damp moss
 */
export function createBrickTextures(repeatX = 1.5, repeatY = 2.5) {
  const size = 512;
  const rand = seededRandom(202);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const bump = createCanvas(size, size);
  const bctx = bump.getContext('2d');

  // Mortar background
  ctx.fillStyle = '#252624';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#222222';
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
      const red = Math.floor(88 + rand() * 44);
      const grn = Math.floor(42 + rand() * 24);
      const blu = Math.floor(30 + rand() * 18);
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(x + pad, y + pad, bw - pad * 2, bh - pad * 2);

      // Subtle dark weathering inside brick
      ctx.fillStyle = `rgba(15, 22, 18, ${0.12 + rand() * 0.25})`;
      ctx.fillRect(x + pad, y + bh * 0.65, bw - pad * 2, bh * 0.35 - pad);

      // Moss patch on some bricks
      if (rand() < 0.22) {
        ctx.fillStyle = `rgba(28, 54, 34, ${0.35 + rand() * 0.35})`;
        ctx.fillRect(x + pad, y + pad, (bw - pad * 2) * (0.4 + rand() * 0.5), bh * 0.45);
      }

      const bv = Math.floor(175 + rand() * 55);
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
 * Deeply grooved dark Banyan / haunted tree bark
 */
export function createBarkTextures(repeatX = 2, repeatY = 4) {
  const size = 512;
  const rand = seededRandom(303);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const bump = createCanvas(size, size);
  const bctx = bump.getContext('2d');

  ctx.fillStyle = '#251e18';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const w = 3 + rand() * 11;
    const tone = Math.floor(22 + rand() * 34);
    ctx.fillStyle = `rgb(${tone + 10},${tone + 4},${tone - 4})`;
    ctx.fillRect(x, 0, w, size);

    const bv = Math.floor(70 + rand() * 150);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, 0, w, size);
  }

  // Organic gnarled creases & moss streaks
  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle = rand() < 0.7 ? 'rgba(12, 9, 7, 0.7)' : 'rgba(28, 48, 36, 0.35)';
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
 * Forest night ground: damp dark moss, soil patches, fallen dry leaves
 */
export function createForestGroundTextures() {
  const size = 512;
  const rand = seededRandom(404);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');

  ctx.fillStyle = '#17231c';
  ctx.fillRect(0, 0, size, size);

  // Mud & moss blotches
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 42;
    const pick = rand();
    ctx.fillStyle =
      pick < 0.45
        ? 'rgba(20, 38, 28, 0.35)'
        : pick < 0.8
        ? 'rgba(34, 28, 21, 0.35)'
        : 'rgba(54, 38, 22, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered grass blades & autumn dry leaf specks
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() < 0.82 ? 'rgba(38, 62, 42, 0.5)' : 'rgba(110, 68, 30, 0.48)';
    ctx.fillRect(x, y, 2 + rand() * 3, 2);
  }

  return {
    map: finalizeTexture(albedo, 16, 16, true),
  };
}

/**
 * Rusted dented metal texture for hiding drum & haunted iron gate
 */
export function createRustedMetalTextures() {
  const size = 512;
  const rand = seededRandom(505);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const rough = createCanvas(size, size);
  const rctx = rough.getContext('2d');

  ctx.fillStyle = '#252c2f';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#888888';
  rctx.fillRect(0, 0, size, size);

  // Horizontal ribs / streaks
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 45;
    ctx.fillStyle =
      rand() < 0.65
        ? `rgba(${98 + Math.floor(rand() * 45)}, ${46 + Math.floor(rand() * 20)}, 22, ${0.22 + rand() * 0.4})`
        : `rgba(18, 22, 24, ${0.25 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    rctx.fillStyle = `rgba(220,220,220,${0.25 + rand() * 0.4})`;
    rctx.beginPath();
    rctx.arc(x, y, r, 0, Math.PI * 2);
    rctx.fill();
  }

  return {
    map: finalizeTexture(albedo, 1, 1, true),
    roughnessMap: finalizeTexture(rough, 1, 1, false),
  };
}

/**
 * Soft drifting ground fog sprite texture
 */
export function createFogSpriteTexture() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(135, 195, 196, 0.34)');
  grad.addColorStop(0.45, 'rgba(85, 145, 148, 0.16)');
  grad.addColorStop(1, 'rgba(20, 48, 52, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized T-shirt fabric texture with subtle KGH chest emblem
 */
export function createShirtTexture(baseHex, emblemText = 'KGH') {
  const size = 512;
  const rand = seededRandom(baseHex.length * 97 + emblemText.charCodeAt(0));
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle fabric weave
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * size, rand() * size, 3, 2);
  }

  // Subtle vertical crease shading
  const shade = ctx.createLinearGradient(0, 0, size, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.18)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  shade.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);

  // Small crisp emblem on chest front (UV center around x=0.5, y=0.35)
  if (emblemText) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 18, 16, 0.42)';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(emblemText, size * 0.5, size * 0.36);
    ctx.restore();
  }

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * Tattered spectral ghost cloak texture with ragged alpha bottom edge
 */
export function createGhostCloakTextures() {
  const size = 512;
  const rand = seededRandom(777);
  const albedo = createCanvas(size, size);
  const ctx = albedo.getContext('2d');
  const alpha = createCanvas(size, size);
  const actx = alpha.getContext('2d');

  // Dirty eerie pale-grey to dark charcoal gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#c8d0ce');
  grad.addColorStop(0.45, '#7c8786');
  grad.addColorStop(0.85, '#252d2f');
  grad.addColorStop(1, '#12181a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Grimy stains & tattered cloth folds
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() < 0.6 ? 'rgba(18, 24, 24, 0.25)' : 'rgba(220, 232, 230, 0.14)';
    ctx.fillRect(rand() * size, rand() * size, 4 + rand() * 14, 40 + rand() * 160);
  }

  // Alpha map: solid top, torn jagged bottom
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
