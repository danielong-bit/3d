import * as THREE from 'three';
import { ZoneId, WalkPortal } from '../data/worldMap';
import { WeatherMode } from '../store/gameStore';
import { HotspotDefinition, SCENE_HOTSPOTS } from '../data/questsAndGates';
import { CORE_NPCS, NpcProfile } from '../data/npcs';
import { LEISURE_SPOTS } from '../data/leisureSpots';
import { isOutdoorZone, zoneLocalToWorld, OutdoorZoneId } from '../data/openWorld.data';
import { ThreeStateNpcSprites } from './pixelSprites';
import { ZoneBuildContext, ZoneSceneResult } from '../scenes/types';
import { buildArchwayZone } from '../scenes/zoneArchway';
import { buildStreetZone } from '../scenes/zoneStreet';
import { buildLinHouseZone } from '../scenes/zoneLinHouse';
import { buildPaperShopZone } from '../scenes/zonePaperShop';
import { buildSchoolZone } from '../scenes/zoneSchool';
import { buildMysteryHouseZone } from '../scenes/zoneMysteryHouse';
import { buildPierZone } from '../scenes/zonePier';
import { buildGraveyardZone } from '../scenes/zoneGraveyard';
import { buildTempleZone } from '../scenes/zoneTemple';
import { buildMahaviraHallZone } from '../scenes/zoneMahaviraHall';

export interface EngineSnapshot {
  zoneId: ZoneId; pendingSpawn: { x: number; z: number } | null; weather: WeatherMode;
  isSpiritVision: boolean; isPaused: boolean; currentAct: number; bloodSeals: number; templeStage: number;
  inventoryIds: string[]; schoolIronGateUnlocked: boolean; templeCenserLit: boolean;
  oilLampRangeBonus: number; lampBoostActive: boolean; catBell?: boolean; lotus?: boolean;
  collectedWarmthIds?: string[]; seenNpcStages?: Record<string, number[]>; claimedChoiceKeys?: string[];
  showColliders?: boolean;
}

export interface EngineCallbacks {
  onNearbyHotspotChange: (hotspot: HotspotDefinition | null, catAlert: boolean) => void;
  onNearbyPortalChange: (portal: WalkPortal | null) => void;
  onTriggerInteract: (hotspot: HotspotDefinition) => void;
  onTriggerPortal: (portal: WalkPortal) => void;
  onConsumePendingSpawn: () => void;
  onZoneEntered?: (zoneId: OutdoorZoneId) => void;
}

export interface DynamicNpcEntry {
  profile: NpcProfile; sprite: THREE.Sprite; textures: ThreeStateNpcSprites;
  baseY: number; baseX: number; baseZ: number; cachedStage: number;
}
export interface WarmthMoteEntry {
  mesh: THREE.Mesh; cx: number; cy: number; cz: number; phase: number; r: number;
}

export const ZONE_BUILDERS: Record<ZoneId, (ctx: ZoneBuildContext) => ZoneSceneResult> = {
  zone_9_archway: buildArchwayZone, zone_1_street: buildStreetZone, zone_5_lin_house: buildLinHouseZone,
  zone_6_paper_shop: buildPaperShopZone, zone_3_school: buildSchoolZone, zone_4_mystery_house: buildMysteryHouseZone,
  zone_7_pier: buildPierZone, zone_8_graveyard: buildGraveyardZone, zone_2_temple: buildTempleZone,
  zone_2_mahavira_hall: buildMahaviraHallZone,
};

export const HOTSPOTS_BY_ZONE = new Map<ZoneId, HotspotDefinition[]>();
for (const h of SCENE_HOTSPOTS) {
  const arr = HOTSPOTS_BY_ZONE.get(h.zoneId) ?? []; arr.push(h); HOTSPOTS_BY_ZONE.set(h.zoneId, arr);
}
export const NPCS_BY_ZONE = new Map<ZoneId, NpcProfile[]>();
for (const n of CORE_NPCS) {
  const arr = NPCS_BY_ZONE.get(n.zoneId) ?? []; arr.push(n); NPCS_BY_ZONE.set(n.zoneId, arr);
}

/** All outdoor hotspots transformed into seamless open-world coordinates + the 6 interactive leisure spots */
export const OPEN_WORLD_HOTSPOTS: HotspotDefinition[] = [
  ...SCENE_HOTSPOTS.filter((h) => isOutdoorZone(h.zoneId)).map((h) => {
    const wp = zoneLocalToWorld(h.zoneId, h.x, h.z);
    // Align school iron gate hotspot with the physical hinged iron gate between School & Mystery House
    if (h.id === 'school_locked_iron_gate') return { ...h, x: -36.0, z: -18.2, interactRadius: 3.1 };
    return { ...h, x: wp.x, z: wp.z };
  }),
  ...LEISURE_SPOTS.map((l): HotspotDefinition => ({
    id: l.id, zoneId: 'zone_1_street', kind: 'inspect', label: l.label, sublabel: l.sublabel,
    x: l.x, y: 1.4, z: l.z, interactRadius: l.radius,
  })),
];

export const OPEN_WORLD_NPCS: Array<NpcProfile & { wx: number; wz: number }> = CORE_NPCS
  .filter((n) => isOutdoorZone(n.zoneId))
  .map((n) => {
    const wp = zoneLocalToWorld(n.zoneId, n.x, n.z);
    return { ...n, wx: wp.x, wz: wp.z };
  });

export const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
export const PARTICLE_COUNT = 420;

export const ATMOSPHERE_PRESETS = {
  // [fogHex, bgHex, sunHex, skyHex, gndHex, fogDensity, envInt, sunInt, hemiInt]
  spirit: [0x140407, 0x0b0204, 0xc82a26, 0x3e1218, 0x0d0406, 0.030, 0.07, 0.56, 0.28] as const,
  ash:    [0x191417, 0x100c0e, 0x856158, 0x2a2226, 0x0d090a, 0.036, 0.08, 0.48, 0.26] as const,
  rain:   [0x0b141a, 0x060b10, 0x52738c, 0x172633, 0x080c0f, 0.034, 0.07, 0.44, 0.26] as const,
  sunny:  [0x677274, 0x566062, 0x9faaa7, 0x505d64, 0x1b2021, 0.024, 0.13, 0.72, 0.40] as const,
};

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch { return false; }
}
