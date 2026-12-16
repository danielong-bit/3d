import * as THREE from 'three';
import { LingfoAssetLoader } from '../engine/assetLoader';

export interface LanternRig {
  pivot: THREE.Object3D;
  glowMat: THREE.MeshStandardMaterial;
  haloMat?: THREE.SpriteMaterial;
  light?: THREE.PointLight;
  baseColor: number;
  spiritColor: number;
  phase: number;
}

export interface NpcBillboardRig {
  sprite: THREE.Sprite;
  surfaceTex: THREE.Texture;
  spiritTex: THREE.Texture;
}

export interface ZoneBuildContext {
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  assetLoader: LingfoAssetLoader;
  contactShadowTex: THREE.Texture;
}

export interface ZoneSceneResult {
  group: THREE.Group;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  constrain?: (p: THREE.Vector3) => void;
  getGroundHeight: (x: number, z: number) => number;
  wetMaterials: THREE.MeshStandardMaterial[];
  spiritOnlyObjects: THREE.Object3D[];
  lanterns: LanternRig[];
  npcBillboards: NpcBillboardRig[];
  update?: (
    elapsed: number,
    delta: number,
    isSpirit: boolean,
    isRain: boolean,
    templeStage: number
  ) => void;
  dispose: () => void;
}
