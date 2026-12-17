import * as THREE from 'three';
import type { SpriteDirection } from './pixelSprites';
import type { NormalizedSpriteSheet } from './SpriteSheetNormalizer';
import { getCameraMoveBasis } from './orbitCamera.utils';

/** Fixed square quad dimensions (origin strictly at feet y = 0) */
export const PLAYER_QUAD_SIZE = 1.9;
/** Directional hysteresis deadband to eliminate diagonal walk / orbit flicker */
export const DIRECTION_HYSTERESIS = 0.18;
/** Smooth walk animation cadence (frames per second) */
export const WALK_FPS = 6.5;
export const RUN_FPS = 8.4;
/** Grace period before snapping back to idle col 0 when stopping */
export const IDLE_SNAP_DELAY = 0.08;

export type SpriteRowIndex = 0 | 1 | 2; // 0 = front, 1 = side (right), 2 = back

export interface PlayerSpriteUpdateParams {
  cameraYaw: number;
  facingDir: { x: number; z: number };
  moving: boolean;
  running: boolean;
  delta: number;
  petBend: number;
}

function createEmptyTransparentTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Single authoritative visual mesh & animator for Lin Xiaozhan:
 * - Unique PlaneGeometry(1.9, 1.9) shifted +0.95 up so feet sit at exact y = 0.
 * - ZERO procedural placeholder character fallback (tiny transparent texture until 12 frames load).
 * - NEVER calls lookAt()! Every frame locks playerSpriteMesh.rotation.set(0, cameraYaw, 0).
 * - Left-facing mirrors strictly via mesh.scale.x = -1 (never mutates texture UV repeat/offset).
 * - Computes camera-relative Front/Side/Back directly from cameraYaw with 0.18 hysteresis.
 */
export class PlayerSpriteController {
  public readonly geometry: THREE.PlaneGeometry;
  public readonly material: THREE.MeshBasicMaterial;
  public readonly mesh: THREE.Mesh;

  private readonly emptyTex: THREE.DataTexture;
  private normalizedFrames: THREE.CanvasTexture[][] | null = null;
  private sourceUrl = '';

  private currentRow: SpriteRowIndex = 0;
  private facingLeft = false;
  private walkPhase = 0;
  private idleTimer = 0;
  private currentCol = 0;

  private userScale = 1;
  private userOffsetY = 0;

  constructor(preloaded?: NormalizedSpriteSheet | null) {
    this.emptyTex = createEmptyTransparentTexture();
    this.geometry = new THREE.PlaneGeometry(PLAYER_QUAD_SIZE, PLAYER_QUAD_SIZE);
    this.geometry.translate(0, PLAYER_QUAD_SIZE * 0.5, 0);

    const startTex = preloaded ? preloaded.frames[0][0] : this.emptyTex;
    this.material = new THREE.MeshBasicMaterial({
      map: startTex,
      side: THREE.DoubleSide,
      alphaTest: 0.5,
      depthWrite: true,
      transparent: false,
      toneMapped: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.name = 'playerSpriteMesh';
    this.mesh.scale.set(1, 1, 1);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;

    if (preloaded) {
      this.setNormalizedSheet(preloaded);
    }
  }

  public getSourceUrl(): string {
    return this.sourceUrl;
  }

  public hasAuthoritativeSheet(): boolean {
    return this.normalizedFrames !== null;
  }

  public setNormalizedSheet(bundle: NormalizedSpriteSheet): void {
    this.normalizedFrames = bundle.frames;
    this.sourceUrl = bundle.sourceUrl;
    const frame = this.normalizedFrames[this.currentRow][this.currentCol];
    if (this.material.map !== frame) {
      this.material.map = frame;
      this.material.needsUpdate = true;
    }
  }

  public setTransform(scale: number, offsetY: number): void {
    this.userScale = THREE.MathUtils.clamp(scale, 0.25, 3.0);
    this.userOffsetY = offsetY;
  }

  /**
   * Advances pure cameraYaw billboard alignment, 0.18-hysteresis row selection,
   * 6.5 fps walk cadence, scale.x mirroring, and single-map texture swap.
   */
  public update(params: PlayerSpriteUpdateParams): SpriteDirection {
    const { cameraYaw, facingDir, moving, running, delta, petBend } = params;
    const dt = Math.min(0.05, Math.max(0, delta));

    // 1. Mathematically rock-solid Y-axis alignment (NEVER call lookAt()!)
    this.mesh.rotation.set(0, cameraYaw, 0);

    // 2. Camera horizontal basis directly from cameraYaw (zero damping-lag twist!)
    const basis = getCameraMoveBasis(cameraYaw);
    const fLen = Math.hypot(facingDir.x, facingDir.z);
    const fx = fLen > 1e-5 ? facingDir.x / fLen : 0;
    const fz = fLen > 1e-5 ? facingDir.z / fLen : 1;

    const fDot = fx * basis.fwdX + fz * basis.fwdZ;
    const rDot = fx * basis.rightX + fz * basis.rightZ;

    // 3. Hysteresis deadband (0.18) prevents diagonal/orbit jitter
    const scores: [number, number, number] = [-fDot, Math.abs(rDot), fDot];
    let bestRow: SpriteRowIndex = 0;
    if (scores[1] > scores[bestRow]) bestRow = 1;
    if (scores[2] > scores[bestRow]) bestRow = 2;

    if (bestRow !== this.currentRow && scores[bestRow] > scores[this.currentRow] + DIRECTION_HYSTERESIS) {
      this.currentRow = bestRow;
    }

    if (this.currentRow === 1) {
      if (rDot < -DIRECTION_HYSTERESIS) this.facingLeft = true;
      else if (rDot > DIRECTION_HYSTERESIS) this.facingLeft = false;
    } else {
      this.facingLeft = false;
    }

    // 4. Smooth 6.5 fps walk cycle + 0.08s idle grace
    if (moving) {
      this.idleTimer = 0;
      this.walkPhase = (this.walkPhase + dt * (running ? RUN_FPS : WALK_FPS)) % 4;
      this.currentCol = Math.floor(this.walkPhase) & 3;
    } else {
      this.idleTimer += dt;
      if (this.idleTimer >= IDLE_SNAP_DELAY) {
        this.walkPhase = 0;
        this.currentCol = 0;
      }
    }

    // 5. Left mirror strictly via mesh.scale.x (never mutate UV!)
    const signX = this.currentRow === 1 && this.facingLeft ? -1 : 1;
    this.mesh.scale.set(signX * this.userScale, this.userScale, 1);
    this.mesh.position.set(0, this.userOffsetY - 0.04 * petBend, 0);

    // 6. Frame switch strictly via material.map swap
    if (this.normalizedFrames) {
      const nextTex = this.normalizedFrames[this.currentRow][this.currentCol];
      if (this.material.map !== nextTex) {
        this.material.map = nextTex;
        this.material.needsUpdate = true;
      }
    }

    if (this.currentRow === 2) return 'back';
    if (this.currentRow === 1) return this.facingLeft ? 'left' : 'right';
    return 'front';
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.emptyTex.dispose();
  }
}
