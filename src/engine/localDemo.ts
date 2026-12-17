import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Local development preview. The supplied model is excluded from production.
export function attachLocalDemo(root: THREE.Group, sprite: THREE.Object3D) {
  if (!import.meta.env.DEV) return;
  let alive = true;
  let holder: THREE.Group | undefined;
  let phase = 0;
  const joints: { bone: THREE.Bone; rest: THREE.Quaternion; axis: THREE.Vector3; kind: string; side: number }[] = [];
  const loader = new GLTFLoader();
  loader.load('/local-demo/sonetto.glb', gltf => {
    if (!alive) return;
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const height = box.max.y - box.min.y;
    if (!Number.isFinite(height) || height < 0.01) return;
    model.traverse(obj => {
      if (!(obj instanceof THREE.Bone)) return;
      const name = obj.name;
      const kind = /UpperLeg/i.test(name) ? 'leg' : /LowerLeg/i.test(name) ? 'knee' : /UpperArm/i.test(name) ? 'arm' : '';
      if (!kind) return;
      const q = obj.getWorldQuaternion(new THREE.Quaternion()).invert();
      const pos = obj.getWorldPosition(new THREE.Vector3());
      const axis = new THREE.Vector3(kind === 'arm' ? 0 : 1, 0, kind === 'arm' ? 1 : 0).applyQuaternion(q).normalize();
      joints.push({ bone: obj, rest: obj.quaternion.clone(), axis, kind, side: Math.sign(pos.x) || 1 });
    });
    const center = box.getCenter(new THREE.Vector3());
    const scale = 1.9 / height;
    model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
    holder = new THREE.Group();
    holder.scale.setScalar(scale);
    holder.add(model);
    root.add(holder);
    sprite.visible = false;
  }, undefined, () => { /* Keep the sprite when the private model is absent. */ });
  root.userData.updateDemo = (dt: number, moving: boolean, running: boolean, x: number, z: number) => {
    if (!holder) return;
    holder.rotation.y = Math.atan2(x, z);
    phase += dt * (running ? 13 : 8);
    for (const j of joints) {
      const swing = moving ? Math.sin(phase) * (running ? .65 : .42) : 0;
      const angle = j.kind === 'arm' ? -j.side * (1.05 + swing * .45)
        : j.kind === 'leg' ? j.side * swing : Math.max(0, -j.side * swing) * .55;
      j.bone.quaternion.copy(j.rest).multiply(new THREE.Quaternion().setFromAxisAngle(j.axis, angle));
    }
  };
  root.userData.disposeDemo = () => {
    alive = false;
    holder?.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          const map = (mat as THREE.MeshStandardMaterial).map;
          map?.dispose();
          mat.dispose();
        }
      }
    });
    if (holder) root.remove(holder);
  };
}
