import * as THREE from 'three';
import type { ColliderBox } from './PlayerPhysics';
import type { OutdoorZoneId } from '../data/openWorld.data';

export interface SolidColliderOptions {
  dynamicGate?: 'school_iron_gate';
  addOccluder?: boolean;
  occluderParent?: THREE.Object3D;
  maxYOverride?: number;
  ignoreRoofEaves?: boolean;
}

const _tmpBox = new THREE.Box3();
const _childBox = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();
const _invisMat = new THREE.MeshBasicMaterial({ visible: false });

/**
 * Computes tight world-space AABB for a solid structure while optionally excluding
 * overhanging roof eaves and hanging lanterns so players can walk flush to walls.
 */
function computeSolidBounds(root: THREE.Object3D, ignoreRoofEaves: boolean): THREE.Box3 {
  root.updateMatrixWorld(true);
  if (!ignoreRoofEaves) {
    return _tmpBox.setFromObject(root).clone();
  }
  const acc = new THREE.Box3();
  const walk = (node: THREE.Object3D) => {
    if (!node.visible) return;
    if (node.userData.isRoofEave || node.userData.isLantern || node.userData.skipCollider) return;
    if (node instanceof THREE.Mesh) {
      _childBox.setFromObject(node);
      if (!_childBox.isEmpty()) acc.union(_childBox);
      return;
    }
    for (const c of node.children) walk(c);
  };
  walk(root);
  return acc.isEmpty() ? _tmpBox.setFromObject(root).clone() : acc;
}

/**
 * Central auto-Box3 collision registry for the seamless 3D open world.
 * Automatically extracts tight XZ/Y colliders from real Three.js geometry so
 * every building, wall, stele, stall, pillar, and perimeter fence blocks cleanly.
 */
export class CollisionRegistry {
  public readonly colliders: ColliderBox[] = [];
  public readonly wallOccluders: THREE.Object3D[] = [];

  public registerSolidCollider(
    object3D: THREE.Object3D,
    padding = 0.12,
    label?: string,
    opts?: SolidColliderOptions
  ): ColliderBox | null {
    const box = computeSolidBounds(object3D, opts?.ignoreRoofEaves !== false);
    if (box.isEmpty()) return null;
    box.getSize(_size);
    if (_size.x < 0.08 || _size.z < 0.08 || _size.y < 0.25) return null;

    const entry: ColliderBox = {
      minX: box.min.x - padding,
      maxX: box.max.x + padding,
      minZ: box.min.z - padding,
      maxZ: box.max.z + padding,
      minY: box.min.y,
      maxY: opts?.maxYOverride ?? box.max.y,
      label: label ?? (typeof object3D.userData.solidBuilding === 'string' ? object3D.userData.solidBuilding : undefined),
      dynamicGate: opts?.dynamicGate,
    };
    this.colliders.push(entry);

    if (opts?.addOccluder && opts.occluderParent && _size.y >= 1.8) {
      box.getCenter(_center);
      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.4, _size.x), Math.max(1.8, _size.y), Math.max(0.4, _size.z)),
        _invisMat
      );
      proxy.position.copy(_center);
      opts.occluderParent.add(proxy);
      this.wallOccluders.push(proxy);
    }
    return entry;
  }

  public registerExplicitBox(
    box: ColliderBox,
    occluderParent?: THREE.Object3D,
    occluderHeight = 3.8
  ): ColliderBox {
    this.colliders.push(box);
    if (occluderParent) {
      const w = Math.max(0.3, box.maxX - box.minX);
      const d = Math.max(0.3, box.maxZ - box.minZ);
      const baseY = box.minY ?? 0;
      const proxy = new THREE.Mesh(new THREE.BoxGeometry(w, occluderHeight, d), _invisMat);
      proxy.position.set((box.minX + box.maxX) * 0.5, baseY + occluderHeight * 0.5, (box.minZ + box.maxZ) * 0.5);
      occluderParent.add(proxy);
      this.wallOccluders.push(proxy);
    }
    return box;
  }

  /**
   * Traverses a mounted outdoor zone scene and automatically registers colliders
   * for all solid buildings, props, walls, steles, and ground-level pillars while
   * keeping roadways, open archways, and overhead beams freely walkable.
   */
  public registerMountedZoneColliders(
    zoneGroup: THREE.Group,
    zoneId: OutdoorZoneId,
    occluderParent: THREE.Object3D
  ): void {
    zoneGroup.updateMatrixWorld(true);
    const baseY = zoneGroup.position.y;

    const visit = (node: THREE.Object3D) => {
      if (!node.visible) return;
      if (
        node.userData.zoneGround ||
        node.userData.skipCollider ||
        node.userData.occluder ||
        node.userData.isLantern ||
        node.userData.isRoofEave ||
        node.userData.isHotspotMarker ||
        node.userData.isNpcBillboard
      ) {
        return;
      }

      if (node.userData.solidBuilding) {
        this.registerSolidCollider(node, 0.14, String(node.userData.solidBuilding), {
          addOccluder: true,
          occluderParent,
          ignoreRoofEaves: true,
        });
        return;
      }

      if (node.userData.solidProp) {
        this.registerSolidCollider(node, 0.10, String(node.userData.solidProp), {
          addOccluder: false,
          ignoreRoofEaves: false,
        });
        return;
      }

      if (node instanceof THREE.Mesh) {
        _tmpBox.setFromObject(node);
        if (_tmpBox.isEmpty()) return;
        _tmpBox.getSize(_size);
        // Skip flat ground slabs, distant giant backdrops, tiny clutter, and overhead beams
        if (_size.y < 0.55) return;
        if (_size.x > 26 || _size.z > 26) return;
        if (_size.x < 0.24 && _size.z < 0.24) return;
        if (_tmpBox.min.y > baseY + 1.55) return;
        // For archway/gate/bridge zones, skip wide spanning decks/steps (only pillars & walls collide)
        if (zoneId === 'zone_9_archway' && _size.x > 3.2 && _size.y < 1.2) return;
        if (zoneId === 'zone_7_pier' && _size.y < 0.85 && _size.x > 3.5) return;

        this.registerSolidCollider(node, 0.10, `${zoneId}_mesh`, {
          addOccluder: _size.y >= 2.6 && Math.max(_size.x, _size.z) >= 2.2,
          occluderParent,
          ignoreRoofEaves: false,
        });
        return;
      }

      for (const child of node.children) visit(child);
    };

    for (const child of zoneGroup.children) visit(child);
  }
}
