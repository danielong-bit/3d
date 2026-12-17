import * as THREE from 'three';

const MIN_PITCH = THREE.MathUtils.degToRad(8);
const MAX_PITCH = THREE.MathUtils.degToRad(32);
const MIN_DIST = 4.5;
const MAX_DIST = 11.5;

const _pivot = new THREE.Vector3();
const _idealPos = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export interface OrbitCameraState {
  yaw: number;
  targetYaw: number;
  pitch: number;
  targetPitch: number;
  distance: number;
  targetDistance: number;
  currentDist: number;
  dragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
  scenicMode: boolean;
}

export function createOrbitCameraState(): OrbitCameraState {
  return {
    yaw: 0,
    targetYaw: 0,
    pitch: THREE.MathUtils.degToRad(15),
    targetPitch: THREE.MathUtils.degToRad(15),
    distance: 7.4,
    targetDistance: 7.4,
    currentDist: 7.4,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    scenicMode: false,
  };
}

/**
 * Binds right-mouse drag, middle-mouse drag, and scroll wheel zoom to the WebGL canvas.
 * Returns a cleanup callback.
 */
export function attachOrbitCameraListeners(
  dom: HTMLElement,
  camState: OrbitCameraState,
  isBlocked: () => boolean
): () => void {
  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  const onPointerDown = (e: PointerEvent) => {
    if (isBlocked()) return;
    // Right button (2) or Middle button (1) starts 360° orbit drag
    if (e.button === 2 || e.button === 1) {
      e.preventDefault();
      camState.dragging = true;
      camState.lastPointerX = e.clientX;
      camState.lastPointerY = e.clientY;
      try { dom.setPointerCapture(e.pointerId); } catch {}
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!camState.dragging) return;
    if (isBlocked()) { camState.dragging = false; return; }
    const dx = e.clientX - camState.lastPointerX;
    const dy = e.clientY - camState.lastPointerY;
    camState.lastPointerX = e.clientX;
    camState.lastPointerY = e.clientY;

    camState.targetYaw -= dx * 0.0062;
    camState.targetPitch = THREE.MathUtils.clamp(
      camState.targetPitch + dy * 0.0046,
      MIN_PITCH,
      MAX_PITCH
    );
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!camState.dragging) return;
    camState.dragging = false;
    try { dom.releasePointerCapture(e.pointerId); } catch {}
  };

  const onWheel = (e: WheelEvent) => {
    if (isBlocked()) return;
    e.preventDefault();
    camState.targetDistance = THREE.MathUtils.clamp(
      camState.targetDistance + e.deltaY * 0.0045,
      MIN_DIST,
      MAX_DIST
    );
  };

  dom.addEventListener('contextmenu', onContextMenu);
  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    dom.removeEventListener('contextmenu', onContextMenu);
    dom.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    dom.removeEventListener('wheel', onWheel);
  };
}

/**
 * Computes camera-relative XZ movement basis from the current orbit yaw.
 * Forward points away from camera into the scene; Right points to screen right.
 */
export function getCameraMoveBasis(yaw: number): { fwdX: number; fwdZ: number; rightX: number; rightZ: number } {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  return {
    fwdX: -sinY,
    fwdZ: -cosY,
    rightX: cosY,
    rightZ: -sinY,
  };
}

/**
 * Updates 360° orbit camera with keyboard arrow yaw rotation, exponential damping,
 * and Raycaster spring-arm wall avoidance (never clips inside buildings!).
 */
export function stepOrbitCameraWithSpringArm(params: {
  camera: THREE.PerspectiveCamera;
  camState: OrbitCameraState;
  playerPos: THREE.Vector3;
  keys: Set<string>;
  wallOccluders: readonly THREE.Object3D[];
  getTerrainHeight: (x: number, z: number) => number;
  paused: boolean;
  delta: number;
}): void {
  const { camera, camState, playerPos, keys, wallOccluders, getTerrainHeight, paused, delta } = params;
  const dt = Math.min(0.05, delta);

  if (!paused) {
    const yawRate = 1.95;
    if (keys.has('ArrowLeft')) camState.targetYaw += yawRate * dt;
    if (keys.has('ArrowRight')) camState.targetYaw -= yawRate * dt;
    if (keys.has('ArrowUp')) camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + 0.9 * dt, MIN_PITCH, MAX_PITCH);
    if (keys.has('ArrowDown')) camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch - 0.9 * dt, MIN_PITCH, MAX_PITCH);
  }

  const desiredDist = camState.scenicMode ? Math.max(camState.targetDistance, 10.6) : camState.targetDistance;
  camState.yaw = THREE.MathUtils.damp(camState.yaw, camState.targetYaw, 11, dt);
  camState.pitch = THREE.MathUtils.damp(camState.pitch, camState.targetPitch, 11, dt);
  camState.distance = THREE.MathUtils.damp(camState.distance, desiredDist, 6.5, dt);

  // Pivot at Lin Xiaozhan's shoulder height
  _pivot.set(playerPos.x, playerPos.y + 1.38, playerPos.z);

  const cosP = Math.cos(camState.pitch);
  const sinP = Math.sin(camState.pitch);
  const sinY = Math.sin(camState.yaw);
  const cosY = Math.cos(camState.yaw);

  _rayDir.set(sinY * cosP, sinP, cosY * cosP).normalize();

  // Spring-arm raycast against building walls & cliffs
  let safeDist = camState.distance;
  if (wallOccluders.length > 0) {
    _raycaster.set(_pivot, _rayDir);
    _raycaster.near = 0.25;
    _raycaster.far = camState.distance + 0.35;
    const hits = _raycaster.intersectObjects(wallOccluders as THREE.Object3D[], false);
    if (hits.length > 0) {
      safeDist = Math.max(1.55, hits[0].distance - 0.35);
    }
  }

  // Pull in fast when obstructed, ease back smoothly when clear
  const springLambda = safeDist < camState.currentDist ? 18 : 6.5;
  camState.currentDist = THREE.MathUtils.damp(camState.currentDist, safeDist, springLambda, dt);

  _idealPos.copy(_pivot).addScaledVector(_rayDir, camState.currentDist);

  // Never dip below ground level
  const groundAtCam = getTerrainHeight(_idealPos.x, _idealPos.z);
  if (_idealPos.y < groundAtCam + 0.65) _idealPos.y = groundAtCam + 0.65;

  if (camera.position.distanceToSquared(_idealPos) > 1600) {
    camera.position.copy(_idealPos);
  } else {
    _camPos.copy(camera.position);
    camera.position.set(
      THREE.MathUtils.damp(_camPos.x, _idealPos.x, 14, dt),
      THREE.MathUtils.damp(_camPos.y, _idealPos.y, 12, dt),
      THREE.MathUtils.damp(_camPos.z, _idealPos.z, 14, dt)
    );
  }
  camera.lookAt(_pivot);
}
