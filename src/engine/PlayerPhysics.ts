import * as THREE from 'three';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  label?: string;
  /** If set to 'school_iron_gate', collider disables once the iron gate is unlocked. */
  dynamicGate?: 'school_iron_gate';
}

export interface FootColliderSpec {
  radius: number;
  height: number;
  centerOffsetY: number;
}

export const PLAYER_FOOT_COLLIDER: FootColliderSpec = {
  radius: 0.32,
  height: 0.30,
  centerOffsetY: 0.15,
};

export interface PhysicsWorldState {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ColliderBox[];
  getTerrainHeight: (x: number, z: number) => number;
  isWaterBlocked?: (x: number, z: number) => boolean;
}

/**
 * Resolves a circle foot collider (x, z, r) against all active AABB colliders using
 * iterative Minimum Translation Vector (MTV) pushout so oblique movement slides cleanly
 * along walls without snagging or clipping.
 */
export function resolveCircleAABBs(
  pos: THREE.Vector3,
  radius: number,
  colliders: readonly ColliderBox[],
  ironGateUnlocked: boolean
): void {
  for (let pass = 0; pass < 3; pass++) {
    let pushed = false;
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      if (box.dynamicGate === 'school_iron_gate' && ironGateUnlocked) continue;
      if (box.maxY !== undefined && pos.y > box.maxY) continue;

      const cx = Math.max(box.minX, Math.min(box.maxX, pos.x));
      const cz = Math.max(box.minZ, Math.min(box.maxZ, pos.z));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;

      if (d2 >= radius * radius) continue;
      pushed = true;

      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        const pen = radius - d;
        pos.x += (dx / d) * pen;
        pos.z += (dz / d) * pen;
      } else {
        // Center is inside AABB: push out along shallowest axis
        const penLeft = Math.abs(pos.x - box.minX);
        const penRight = Math.abs(box.maxX - pos.x);
        const penFront = Math.abs(pos.z - box.minZ);
        const penBack = Math.abs(box.maxZ - pos.z);
        const minPen = Math.min(penLeft, penRight, penFront, penBack);
        if (minPen === penLeft) pos.x = box.minX - radius;
        else if (minPen === penRight) pos.x = box.maxX + radius;
        else if (minPen === penFront) pos.z = box.minZ - radius;
        else pos.z = box.maxZ + radius;
      }
    }
    if (!pushed) break;
  }
}

/**
 * Steps player XZ displacement with sub-stepped collision, water/steep-slope guard,
 * and continuous terrain height grounding so feet stay glued to stone slabs & bridges.
 */
export function stepPlayerPhysics(
  pos: THREE.Vector3,
  dx: number,
  dz: number,
  world: PhysicsWorldState,
  ironGateUnlocked: boolean,
  dt: number
): boolean {
  const safeDt = Math.min(0.05, Math.max(0.0001, dt));
  const prevX = pos.x;
  const prevZ = pos.z;
  const prevY = world.getTerrainHeight(prevX, prevZ);

  const dist = Math.hypot(dx, dz);
  const steps = dist > 1e-5 ? Math.max(3, Math.ceil(dist / 0.16)) : 1;
  const sx = dx / steps;
  const sz = dz / steps;

  for (let s = 0; s < steps; s++) {
    const tryX = THREE.MathUtils.clamp(pos.x + sx, world.bounds.minX, world.bounds.maxX);
    const tryZ = THREE.MathUtils.clamp(pos.z + sz, world.bounds.minZ, world.bounds.maxZ);

    // Block entering deep canal water outside bridge decks
    if (world.isWaterBlocked?.(tryX, tryZ)) {
      if (!world.isWaterBlocked(tryX, pos.z)) pos.x = tryX;
      else if (!world.isWaterBlocked(pos.x, tryZ)) pos.z = tryZ;
    } else {
      const nextY = world.getTerrainHeight(tryX, tryZ);
      const slope = Math.abs(nextY - prevY) / Math.max(0.12, Math.hypot(tryX - pos.x, tryZ - pos.z));
      if (slope <= 1.25) {
        pos.x = tryX;
        pos.z = tryZ;
      }
    }

    resolveCircleAABBs(pos, PLAYER_FOOT_COLLIDER.radius, world.colliders, ironGateUnlocked);
    pos.x = THREE.MathUtils.clamp(pos.x, world.bounds.minX, world.bounds.maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, world.bounds.minZ, world.bounds.maxZ);
  }

  const targetY = world.getTerrainHeight(pos.x, pos.z);
  pos.y = Math.abs(targetY - pos.y) > 0.45
    ? targetY
    : THREE.MathUtils.damp(pos.y, targetY, 24, safeDt);

  return Math.hypot(pos.x - prevX, pos.z - prevZ) > 1e-4;
}

export interface ColliderDebugVisual {
  group: THREE.Group;
  playerRing: THREE.LineSegments;
  syncPlayer: (pos: THREE.Vector3, ironGateUnlocked: boolean) => void;
  setVisible: (v: boolean) => void;
  dispose: () => void;
}

/**
 * Builds green cylinder wireframe for player foot collider and red AABB wireframes
 * for every building/wall collider so developers can verify zero clipping visually.
 */
export function createColliderDebugVisual(
  colliders: readonly ColliderBox[],
  getTerrainHeight: (x: number, z: number) => number
): ColliderDebugVisual {
  const group = new THREE.Group();
  group.visible = false;
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const greenMat = new THREE.LineBasicMaterial({ color: 0x38ff7a, depthTest: false, transparent: true, opacity: 0.95 });
  const redMat = new THREE.LineBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.8 });
  const gateMat = new THREE.LineBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.9 });
  mats.push(greenMat, redMat, gateMat);

  const cyl = new THREE.CylinderGeometry(PLAYER_FOOT_COLLIDER.radius, PLAYER_FOOT_COLLIDER.radius, PLAYER_FOOT_COLLIDER.height, 16, 1);
  const cylEdges = new THREE.EdgesGeometry(cyl);
  cyl.dispose();
  geos.push(cylEdges);
  const playerRing = new THREE.LineSegments(cylEdges, greenMat);
  playerRing.renderOrder = 999;
  group.add(playerRing);

  const gateLines: THREE.LineSegments[] = [];
  for (const b of colliders) {
    const w = Math.max(0.1, b.maxX - b.minX);
    const d = Math.max(0.1, b.maxZ - b.minZ);
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const baseY = b.minY !== undefined ? b.minY : getTerrainHeight(cx, cz);
    const h = b.maxY !== undefined ? Math.max(1.0, b.maxY - baseY) : 2.6;

    const boxGeo = new THREE.BoxGeometry(w, h, d);
    const edges = new THREE.EdgesGeometry(boxGeo);
    boxGeo.dispose();
    geos.push(edges);

    const line = new THREE.LineSegments(edges, b.dynamicGate ? gateMat : redMat);
    line.position.set(cx, baseY + h * 0.5, cz);
    group.add(line);
    if (b.dynamicGate === 'school_iron_gate') gateLines.push(line);
  }

  return {
    group,
    playerRing,
    syncPlayer(pos, ironGateUnlocked) {
      playerRing.position.set(pos.x, pos.y + PLAYER_FOOT_COLLIDER.centerOffsetY, pos.z);
      for (const gl of gateLines) gl.visible = !ironGateUnlocked;
    },
    setVisible(v) {
      group.visible = v;
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
