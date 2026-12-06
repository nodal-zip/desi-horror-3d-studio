import * as THREE from 'three';

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates a high-detail alpha-cutout leafy twig & branch cluster texture.
 * Replaces primitive geometric spheres/dodecahedrons with real layered organic foliage!
 */
function createLeafClusterTexture(palette = 'forest') {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seeded(palette === 'autumn' ? 881 : palette === 'banyan' ? 553 : 419);

  ctx.clearRect(0, 0, size, size);

  // Fine dark woody twig skeleton radiating from bottom-center
  ctx.strokeStyle = '#241b14';
  ctx.lineCap = 'round';
  const twigs = [
    [256, 490, 256, 80, 9],
    [256, 390, 120, 210, 6],
    [256, 360, 395, 195, 6],
    [256, 260, 145, 115, 5],
    [256, 240, 370, 110, 5],
    [185, 295, 85, 290, 4],
    [325, 280, 430, 275, 4],
  ];
  twigs.forEach(([x1, y1, x2, y2, w]) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5 + (rand() - 0.5) * 35, (y1 + y2) * 0.5, x2, y2);
    ctx.stroke();
  });

  // Color ramps matched to real MJH night foliage (midnight teal-pine & warm autumn rust-amber)
  const colors =
    palette === 'autumn'
      ? ['#6b3618', '#8a481e', '#a45b25', '#542a14', '#b86e2e']
      : palette === 'banyan'
      ? ['#1c362c', '#244538', '#152b23', '#2d5242', '#193128']
      : ['#1b3730', '#23463d', '#152b26', '#2c5349', '#1f3e36'];

  // Paint 220 overlapping organic pointed leaves along the twigs
  for (let i = 0; i < 220; i++) {
    const t = rand();
    const angle = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.62) * 198;
    const cx = 256 + Math.cos(angle) * rad;
    const cy = 248 + Math.sin(angle) * rad * 0.92;
    const len = 18 + rand() * 26;
    const wid = 7 + rand() * 11;
    const rot = rand() * Math.PI * 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.55, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.fill();

    // Subtle specular vein highlight on outer leaves
    if (t > 0.6) {
      ctx.strokeStyle =
        palette === 'autumn' ? 'rgba(235, 160, 88, 0.25)' : 'rgba(130, 200, 185, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-len * 0.4, 0);
      ctx.lineTo(len * 0.45, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const leafTextures = {
  forest: createLeafClusterTexture('forest'),
  autumn: createLeafClusterTexture('autumn'),
  banyan: createLeafClusterTexture('banyan'),
};

const leafMaterials = {
  forest: new THREE.MeshStandardMaterial({
    map: leafTextures.forest,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.02,
  }),
  autumn: new THREE.MeshStandardMaterial({
    map: leafTextures.autumn,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.02,
  }),
  banyan: new THREE.MeshStandardMaterial({
    map: leafTextures.banyan,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.02,
  }),
};

const leafCardGeo = new THREE.PlaneGeometry(2.6, 2.6);

/**
 * Adds an organic crossed 3-plane foliage cluster at (x, y, z) — reads richly from every angle.
 */
function addFoliageCluster(parent, mat, x, y, z, scale = 1.0, rand) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  for (let i = 0; i < 3; i++) {
    const card = new THREE.Mesh(leafCardGeo, mat);
    card.rotation.y = (i * Math.PI) / 3 + rand() * 0.4;
    card.rotation.x = (rand() - 0.5) * 0.55;
    card.rotation.z = (rand() - 0.5) * 0.45;
    g.add(card);
  }
  parent.add(g);
}

/**
 * Builds a realistic multi-branched forest or autumn tree with curved trunk, forked boughs,
 * root flare, and layered alpha-cutout leafy twig canopies.
 */
export function createRealisticTree(barkMat, seed = 1, style = 'forest', scale = 1.0) {
  const rand = seeded(seed * 97 + 13);
  const tree = new THREE.Group();
  const leafMat = leafMaterials[style] || leafMaterials.forest;

  // Curved organic main trunk using TubeGeometry
  const leanX = (rand() - 0.5) * 0.7;
  const leanZ = (rand() - 0.5) * 0.7;
  const height = 5.4 + rand() * 2.2;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.3, height * 0.35, leanZ * 0.3),
    new THREE.Vector3(leanX * 0.75, height * 0.7, leanZ * 0.75),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.24, 7, false), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Flared base root collar
  const rootBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 1.1, 8), barkMat);
  rootBase.position.y = 0.52;
  tree.add(rootBase);

  // 5 forked branches with layered leafy twig clusters
  const branchCount = 5;
  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + rand() * 0.5;
    const startT = 0.48 + (i / branchCount) * 0.42;
    const p0 = curve.getPoint(startT);
    const bLen = 2.0 + rand() * 1.4;
    const pMid = new THREE.Vector3(
      p0.x + Math.cos(a) * bLen * 0.55,
      p0.y + 0.75 + rand() * 0.5,
      p0.z + Math.sin(a) * bLen * 0.55
    );
    const pEnd = new THREE.Vector3(
      p0.x + Math.cos(a) * bLen,
      p0.y + 1.15 + rand() * 0.9,
      p0.z + Math.sin(a) * bLen
    );

    const bCurve = new THREE.CatmullRomCurve3([p0, pMid, pEnd]);
    const bMesh = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 5, 0.1, 6, false), barkMat);
    tree.add(bMesh);

    addFoliageCluster(tree, leafMat, pEnd.x, pEnd.y, pEnd.z, 1.0 + rand() * 0.45, rand);
    addFoliageCluster(tree, leafMat, pMid.x, pMid.y + 0.45, pMid.z, 0.85 + rand() * 0.35, rand);
  }

  // Crown foliage cluster
  const topPt = curve.getPoint(1);
  addFoliageCluster(tree, leafMat, topPt.x, topPt.y + 0.4, topPt.z, 1.35, rand);

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Builds the Hero 100-Year-Old Haunted Banyan Tree:
 * Massive buttressed gnarled trunk, dark hollow doorway, sprawling twisted limbs,
 * hanging aerial prop roots, and dense overhanging leafy canopy.
 */
export function createColossalBanyanTree(barkMat) {
  const rand = seeded(909);
  const group = new THREE.Group();
  const leafMat = leafMaterials.banyan;

  // Massive buttressed trunk core
  const coreTrunk = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 2.7, 7.6, 14), barkMat);
  coreTrunk.position.y = 3.8;
  coreTrunk.castShadow = true;
  coreTrunk.receiveShadow = true;
  group.add(coreTrunk);

  // 7 gnarled buttress roots gripping the ground
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.4, 3.4, Math.sin(a) * 1.4),
      new THREE.Vector3(Math.cos(a) * 2.4, 1.2, Math.sin(a) * 2.4),
      new THREE.Vector3(Math.cos(a) * 3.8, -0.1, Math.sin(a) * 3.8),
    ]);
    const buttress = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 7, 0.42, 7, false), barkMat);
    buttress.castShadow = true;
    group.add(buttress);
  }

  // Deep shadowy hollow in front of trunk (cursed spirit den)
  const hollow = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#05090a', roughness: 1.0 })
  );
  hollow.scale.set(0.75, 1.75, 0.65);
  hollow.position.set(0, 1.65, 2.0);
  group.add(hollow);

  // 10 sprawling gnarled boughs + hanging aerial Banyan roots + dense foliage
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const reach = 5.4 + (i % 3) * 1.3;
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.1, 6.2, Math.sin(a) * 1.1),
      new THREE.Vector3(Math.cos(a) * (reach * 0.55), 8.2 + (i % 2) * 0.9, Math.sin(a) * (reach * 0.55)),
      new THREE.Vector3(Math.cos(a) * reach, 7.6 + (i % 3) * 0.7, Math.sin(a) * reach),
    ]);
    const bough = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.36, 7, false), barkMat);
    bough.castShadow = true;
    group.add(bough);

    // 2 hanging aerial roots per bough reaching down toward earth
    [0.52, 0.82].forEach((rt, idx) => {
      const pt = bCurve.getPoint(rt);
      const len = pt.y * (idx === 0 ? 0.92 : 0.62);
      const aerial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.032, len, 6),
        barkMat
      );
      aerial.position.set(pt.x, pt.y - len * 0.5, pt.z);
      aerial.rotation.z = (rand() - 0.5) * 0.08;
      group.add(aerial);
    });

    const tip = bCurve.getPoint(1);
    const mid = bCurve.getPoint(0.6);
    addFoliageCluster(group, leafMat, tip.x, tip.y + 0.8, tip.z, 2.1, rand);
    addFoliageCluster(group, leafMat, mid.x, mid.y + 1.2, mid.z, 2.3, rand);
  }

  // Towering top canopy
  addFoliageCluster(group, leafMat, 0, 10.6, 0, 3.0, rand);
  addFoliageCluster(group, leafMat, -2.5, 9.8, 1.8, 2.3, rand);
  addFoliageCluster(group, leafMat, 2.6, 9.9, -1.6, 2.3, rand);

  return group;
}
