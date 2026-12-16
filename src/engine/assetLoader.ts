import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';

export interface GlbSlotReplacement {
  slotKey: string;
  url: string;
  scale?: number;
  positionOffset?: [number, number, number];
  rotationY?: number;
}

/**
 * Blender `.glb` & External Asset Compatibility Registry.
 * Allows future low-poly Blender buildings/props to seamlessly replace procedural
 * 3D greybox slots without refactoring scene builders.
 */
export class LingfoAssetLoader {
  private gltfLoader: GLTFLoader;
  private modelCache = new Map<string, THREE.Group>();
  private slotManifest = new Map<string, GlbSlotReplacement>();

  constructor() {
    this.gltfLoader = new GLTFLoader();
  }

  /**
   * Register a Blender `.glb` replacement for a named procedural building/prop slot.
   */
  public registerGlbOverride(entry: GlbSlotReplacement): void {
    this.slotManifest.set(entry.slotKey, entry);
  }

  /**
   * Attempts to load a registered `.glb` for `slotKey` and replace `fallbackGroup` in place.
   * When no `.glb` is registered (default procedural mode), cleanly retains `fallbackGroup` with zero network requests.
   */
  public async trySwapSlotWithGlb(
    slotKey: string,
    parent: THREE.Object3D,
    fallbackGroup: THREE.Object3D
  ): Promise<boolean> {
    const entry = this.slotManifest.get(slotKey);
    if (!entry) return false;

    try {
      const model = await this.loadGlb(entry.url);
      model.position.copy(fallbackGroup.position);
      model.rotation.copy(fallbackGroup.rotation);
      if (entry.positionOffset) {
        model.position.x += entry.positionOffset[0];
        model.position.y += entry.positionOffset[1];
        model.position.z += entry.positionOffset[2];
      }
      if (entry.rotationY !== undefined) {
        model.rotation.y += entry.rotationY;
      }
      if (entry.scale !== undefined) {
        model.scale.setScalar(entry.scale);
      }

      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });

      fallbackGroup.visible = false;
      parent.add(model);
      return true;
    } catch (err) {
      console.warn(`[LingfoAssetLoader] Failed to swap slot "${slotKey}", keeping procedural geometry.`, err);
      return false;
    }
  }

  public loadGlb(url: string): Promise<THREE.Group> {
    const cached = this.modelCache.get(url);
    if (cached) {
      return Promise.resolve(cached.clone(true));
    }

    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf: GLTF) => {
          this.modelCache.set(url, gltf.scene);
          resolve(gltf.scene.clone(true));
        },
        undefined,
        reject
      );
    });
  }

  public dispose(): void {
    this.modelCache.clear();
  }
}
