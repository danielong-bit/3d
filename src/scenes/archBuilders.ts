import * as THREE from 'three';
import { LanternRig } from './types';
import { createSignboardTexture, createTalismanDecalTexture } from '../engine/proceduralTextures';

export interface SharedArchMaterials {
  greyBrick: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  templeRedWall: THREE.MeshStandardMaterial;
  stonePlinth: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  lacquerRedWood: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  warmWindow: THREE.MeshStandardMaterial;
  dimWindow: THREE.MeshStandardMaterial;
  bronzeMetal: THREE.MeshStandardMaterial;
}

export function createLantern(
  style: 'warmRed' | 'paleWhite' | 'templeGold',
  addPointLight: boolean,
  phase: number
): { group: THREE.Group; rig: LanternRig } {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  // Hanging cord
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.9 });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 6), cordMat);
  cord.position.y = -0.21;
  pivot.add(cord);

  // Top & bottom wooden caps
  const capMat = new THREE.MeshStandardMaterial({
    color: style === 'paleWhite' ? 0x25262a : 0x2a1812,
    roughness: 0.7,
    metalness: 0.15,
  });
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 10), capMat);
  topCap.position.y = -0.44;
  pivot.add(topCap);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.07, 10), capMat);
  botCap.position.y = -0.92;
  pivot.add(botCap);

  // Lantern glowing body (octagonal/ribbed paper cylinder)
  const baseColor =
    style === 'paleWhite' ? 0xdde4e8 : style === 'templeGold' ? 0xf5b856 : 0xd9482b;
  const spiritColor = style === 'paleWhite' ? 0x9bb2c9 : 0xba1c1c;

  const glowMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: new THREE.Color(baseColor),
    emissiveIntensity: style === 'paleWhite' ? 1.05 : 1.35,
    roughness: 0.65,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.44, 10), glowMat);
  body.position.y = -0.68;
  pivot.add(body);

  // Tassel
  const tasselMat = new THREE.MeshStandardMaterial({
    color: style === 'paleWhite' ? 0x909aa2 : 0x8e1f1a,
    roughness: 0.9,
  });
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.24, 6), tasselMat);
  tassel.position.y = -1.08;
  pivot.add(tassel);

  let light: THREE.PointLight | undefined;
  if (addPointLight) {
    light = new THREE.PointLight(
      style === 'paleWhite' ? 0xc2d8e8 : 0xff9e54,
      style === 'paleWhite' ? 1.8 : 2.6,
      9.5,
      1.8
    );
    light.position.set(0, -0.72, 0.35);
    pivot.add(light);
  }

  return {
    group: root,
    rig: { pivot, glowMat, light, baseColor, spiritColor, phase },
  };
}

export interface ShopBuildingOptions {
  width: number;
  height: number;
  depth: number;
  wallStyle: 'greyBrick' | 'plaster';
  signTitle?: string;
  signSubtitle?: string;
  signStyle?: 'goldBlack' | 'whiteFuneral' | 'crimsonTemple';
  lanternStyle?: 'warmRed' | 'paleWhite';
  warmWindows?: boolean;
  recessedDoor?: boolean;
  withLight?: boolean;
  maxAnisotropy: number;
  lanternsOut: LanternRig[];
  phaseSeed?: number;
}

/**
 * Multi-part (9+ sub-meshes) Jiangnan grey-brick / white-plaster shopfront with:
 * real wall thickness, recessed doorway, stone plinth, carved wooden columns,
 * overhanging upturned flying eaves (飞檐), ridge finial horns, lattice windows, signboard & hanging lanterns.
 */
export function createJiangnanShopBuilding(
  mats: SharedArchMaterials,
  opts: ShopBuildingOptions
): THREE.Group {
  const g = new THREE.Group();
  const { width: w, height: h, depth: d } = opts;
  const wallMat = opts.wallStyle === 'plaster' ? mats.plasterWall : mats.greyBrick;

  // 1. Stone Plinth Base (青石勒脚)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.48, d + 0.14), mats.stonePlinth);
  plinth.position.y = 0.24;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // 2. Main structural wall body (recessed slightly for front doorway bay)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  mainBody.position.y = h / 2 + 0.45;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // 3. Thick side wing piers (creating real architectural wall depth / 凹陷门廊)
  const pierW = Math.min(0.65, w * 0.14);
  const pierD = 0.52;
  [-1, 1].forEach((side) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, h - 0.1, pierD), mats.greyBrick);
    pier.position.set(side * (w / 2 - pierW / 2), h / 2 + 0.45, d / 2 + pierD / 2 - 0.05);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);

    // Dark timber front eave pillar
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, h - 0.2, 8), mats.darkWood);
    col.position.set(side * (w / 2 - pierW - 0.18), h / 2 + 0.4, d / 2 + 0.34);
    col.castShadow = true;
    g.add(col);

    // Stone drum column base (柱础石)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.24, 10), mats.stonePlinth);
    drum.position.set(col.position.x, 0.12, col.position.z);
    g.add(drum);
  });

  // 4. Recessed Doorway Frame + Wooden Double Doors (凹陷门框)
  if (opts.recessedDoor !== false) {
    const doorW = Math.min(2.0, w * 0.36);
    const doorH = 2.45;
    // Door frame lintel & jambs protruding slightly forward of recessed door leaf
    const doorBacking = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, doorH, 0.12),
      mats.darkWood
    );
    doorBacking.position.set(0, doorH / 2 + 0.46, d / 2 + 0.03);
    doorBacking.receiveShadow = true;
    g.add(doorBacking);

    // Raised wooden door surround frame
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.36, 0.24, 0.32), mats.darkWood);
    lintel.position.set(0, doorH + 0.56, d / 2 + 0.14);
    lintel.castShadow = true;
    g.add(lintel);

    [-1, 1].forEach((side) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, doorH + 0.1, 0.3), mats.darkWood);
      jamb.position.set(side * (doorW / 2 + 0.09), doorH / 2 + 0.46, d / 2 + 0.14);
      jamb.castShadow = true;
      g.add(jamb);
    });

    // Stone entrance step (石阶门槛)
    const step = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, 0.22, 0.62), mats.stonePlinth);
    step.position.set(0, 0.11, d / 2 + 0.35);
    step.receiveShadow = true;
    g.add(step);

    // Bronze door knockers
    [-0.24, 0.24].forEach((kx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 14), mats.bronzeMetal);
      ring.position.set(kx, 1.55, d / 2 + 0.12);
      g.add(ring);
    });
  }

  // 5. Second-floor & flank carved lattice windows
  const winMat = opts.warmWindows !== false ? mats.warmWindow : mats.dimWindow;
  const winCount = w >= 5.2 ? 3 : 2;
  for (let i = 0; i < winCount; i++) {
    const wx = -w * 0.28 + (i * (w * 0.56)) / Math.max(1, winCount - 1);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.18, 0.14), mats.darkWood);
    frame.position.set(wx, h - 0.85, d / 2 + 0.05);
    g.add(frame);

    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.02), winMat);
    pane.position.set(wx, h - 0.85, d / 2 + 0.13);
    g.add(pane);
  }

  // 6. Mid-tier projecting eave canopy (挑出腰檐)
  const midEave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.16, 1.15), mats.roofTile);
  midEave.position.set(0, 3.22, d / 2 + 0.48);
  midEave.rotation.x = 0.24;
  midEave.castShadow = true;
  midEave.receiveShadow = true;
  g.add(midEave);

  // Horizontal wood beam under mid-eave
  const eaveBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.18, 0.22), mats.darkWood);
  eaveBeam.position.set(0, 3.04, d / 2 + 0.34);
  g.add(eaveBeam);

  // 7. Upper double-sloped tile roof + upturned flying eaves (飞檐翘角)
  const roofY = h + 0.45;
  const roofSlopeLen = d * 0.65 + 1.1;
  const frontRoof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.4, 0.18, roofSlopeLen),
    mats.roofTile
  );
  frontRoof.position.set(0, roofY + 0.52, d * 0.25 + 0.22);
  frontRoof.rotation.x = 0.34;
  frontRoof.castShadow = true;
  g.add(frontRoof);

  const backRoof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.4, 0.18, roofSlopeLen),
    mats.roofTile
  );
  backRoof.position.set(0, roofY + 0.52, -(d * 0.25 + 0.22));
  backRoof.rotation.x = -0.34;
  g.add(backRoof);

  // Roof ridge beam & upturned corner horns (正脊与翘角)
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.26, 0.28), mats.stonePlinth);
  ridge.position.set(0, roofY + 1.15, 0);
  g.add(ridge);

  [-1, 1].forEach((sx) => {
    const horn = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.36), mats.roofTile);
    horn.position.set(sx * (w / 2 + 0.78), roofY + 0.32, d / 2 + 0.88);
    horn.rotation.z = sx * 0.42;
    horn.rotation.x = -0.18;
    g.add(horn);
  });

  // 8. Shop Signboard Plaque (匾额)
  if (opts.signTitle) {
    const signTex = createSignboardTexture(
      opts.signTitle,
      opts.signSubtitle ?? '',
      opts.signStyle ?? 'goldBlack',
      opts.maxAnisotropy
    );
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.65,
      metalness: 0.15,
    });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.85, 0.12), signMat);
    plaque.position.set(0, 3.65, d / 2 + 0.55);
    plaque.rotation.x = 0.12;
    plaque.castShadow = true;
    g.add(plaque);
  }

  // 9. Hanging Lanterns under the projecting eave
  const lStyle = opts.lanternStyle ?? 'warmRed';
  const seed = opts.phaseSeed ?? 0;
  [-1, 1].forEach((side, idx) => {
    const { group: lGroup, rig } = createLantern(
      lStyle,
      Boolean(opts.withLight && idx === 0),
      seed + idx * 1.4
    );
    lGroup.position.set(side * (w * 0.34), 3.05, d / 2 + 0.82);
    g.add(lGroup);
    opts.lanternsOut.push(rig);
  });

  return g;
}

/**
 * Foreground wooden corridor column + eave beam placed in front of the playable lane
 * to create unmistakable 2.5D spatial depth occlusion as the camera follows Lin Xiaozhan.
 */
export function createForegroundPillar(
  mats: SharedArchMaterials,
  height = 5.4
): THREE.Group {
  const g = new THREE.Group();

  // Carved stone plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.56), mats.stonePlinth);
  base.position.y = 0.22;
  base.castShadow = true;
  g.add(base);

  // Dark timber column
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, height, 10), mats.darkWood);
  col.position.y = height / 2 + 0.35;
  col.castShadow = true;
  g.add(col);

  // Decorative top bracket (斗拱简形)
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.48), mats.darkWood);
  bracket.position.y = height + 0.18;
  g.add(bracket);

  return g;
}

/**
 * Uncanny retro red vending machine placed incongruously on the ancient town street.
 */
export function createVendingMachine(
  maxAnisotropy: number,
  spiritOnlyOut: THREE.Object3D[]
): THREE.Group {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x8d2420,
    roughness: 0.42,
    metalness: 0.35,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.08, 0.78), bodyMat);
  body.position.y = 1.04;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Glowing glass display panel
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#201516';
  ctx.fillRect(0, 0, 128, 192);
  ctx.fillStyle = '#e8d9c0';
  ctx.fillRect(10, 14, 108, 112);
  // Rows of eerie unlabeled crimson bottles
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = '#4a3d38';
    ctx.fillRect(10, 44 + row * 34, 108, 4);
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = '#992222';
      ctx.fillRect(18 + col * 20, 22 + row * 34, 11, 20);
      ctx.fillStyle = '#d4b886';
      ctx.fillRect(20 + col * 20, 18 + row * 34, 7, 4);
    }
  }
  ctx.fillStyle = '#a8221e';
  ctx.fillRect(16, 142, 96, 32);

  const dispTex = new THREE.CanvasTexture(canvas);
  dispTex.colorSpace = THREE.SRGBColorSpace;
  dispTex.anisotropy = maxAnisotropy;

  const dispMat = new THREE.MeshStandardMaterial({
    map: dispTex,
    emissive: new THREE.Color(0xffb896),
    emissiveMap: dispTex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.44), dispMat);
  glass.position.set(0, 1.18, 0.4);
  g.add(glass);

  // Spirit-only talisman slapped across vending machine
  const talTex = createTalismanDecalTexture('极乐甘露');
  const talMat = new THREE.MeshBasicMaterial({
    map: talTex,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const talMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.72), talMat);
  talMesh.position.set(0.18, 1.24, 0.415);
  talMesh.rotation.z = -0.14;
  talMesh.visible = false;
  g.add(talMesh);
  spiritOnlyOut.push(talMesh);

  return g;
}

/**
 * Floating world-space subtle antique brass diamond marker above interactive hotspots.
 */
export function createHotspotMarker(color = 0xd8b16a): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.65,
  });
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
  g.add(diamond);
  return g;
}

/**
 * Helper to create a traditional Republic-era stone merit stele (功德残碑).
 */
export function createMeritStele(mats: SharedArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.56), mats.stonePlinth);
  base.position.y = 0.16;
  base.castShadow = true;
  g.add(base);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.48, 0.22), mats.stonePlinth);
  slab.position.y = 1.02;
  slab.castShadow = true;
  slab.receiveShadow = true;
  g.add(slab);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.28), mats.greyBrick);
  cap.position.y = 1.82;
  g.add(cap);

  return g;
}

/**
 * Helper to create a cypress / weeping willow stylized 3D multi-part tree.
 */
export function createStylizedTree(
  style: 'cypress' | 'willow',
  mats: SharedArchMaterials
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.24, 2.8, 7),
    mats.darkWood
  );
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({
    color: style === 'cypress' ? 0x1e3024 : 0x2a3b2e,
    roughness: 0.92,
  });

  if (style === 'cypress') {
    [
      { y: 2.8, r: 1.05, h: 1.7 },
      { y: 4.1, r: 0.82, h: 1.5 },
      { y: 5.2, r: 0.52, h: 1.3 },
    ].forEach((tier) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), leafMat);
      cone.position.y = tier.y;
      cone.castShadow = true;
      g.add(cone);
    });
  } else {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), leafMat);
    crown.position.set(0.3, 3.1, 0);
    crown.scale.set(1.25, 0.85, 1.05);
    crown.castShadow = true;
    g.add(crown);

    // Drooping willow strands
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 1.9, 5), leafMat);
      strand.position.set(
        0.3 + Math.cos(angle) * 0.95,
        2.0,
        Math.sin(angle) * 0.75
      );
      g.add(strand);
    }
  }
  return g;
}
