import type { ZoneId } from './worldMap';

export type OutdoorZoneId = Exclude<ZoneId, 'zone_2_mahavira_hall'>;

export interface ZoneWorldAnchor {
  id: OutdoorZoneId;
  ox: number;
  oy: number;
  oz: number;
  rect: { minX: number; maxX: number; minZ: number; maxZ: number };
  bannerTitle: string;
  bannerSub: string;
}

/** Compact high-density 116m × 88m enclosed Jiangnan dark-alley town bounds */
export const OPEN_WORLD_BOUNDS = {
  minX: -58,
  maxX: 58,
  minZ: -46,
  maxZ: 42,
};

export const ZONE_WORLD_ANCHORS: Record<OutdoorZoneId, ZoneWorldAnchor> = {
  zone_9_archway: {
    id: 'zone_9_archway', ox: -46, oy: 0, oz: 34,
    rect: { minX: -58, maxX: -34, minZ: 22, maxZ: 42 },
    bannerTitle: '玖 · 入镇牌坊', bannerSub: '西南青石山道 · 浓雾封途',
  },
  zone_1_street: {
    id: 'zone_1_street', ox: 0, oy: 0, oz: 6,
    rect: { minX: -22, maxX: 18, minZ: -8, maxZ: 19 },
    bannerTitle: '壹 · 主要大街', bannerSub: '阴湿青石长街 · 百草堂与夹道暗巷',
  },
  zone_5_lin_house: {
    id: 'zone_5_lin_house', ox: -22, oy: 0, oz: 28,
    rect: { minX: -34, maxX: -4, minZ: 19, maxZ: 42 },
    bannerTitle: '伍 · 林家老宅', bannerSub: '南偏西旧院 · 红白灯笼与石狮',
  },
  zone_6_paper_shop: {
    id: 'zone_6_paper_shop', ox: 13, oy: 0, oz: 28,
    rect: { minX: -4, maxX: 25, minZ: 19, maxZ: 42 },
    bannerTitle: '陆 · 纸扎铺', bannerSub: '青雾水巷桥头 · 往生纸扎',
  },
  zone_3_school: {
    id: 'zone_3_school', ox: -36, oy: 0, oz: -6,
    rect: { minX: -58, maxX: -22, minZ: -19, maxZ: 22 },
    bannerTitle: '叁 · 古镇学校', bannerSub: '正西操场 · 民国砖木教学楼',
  },
  zone_4_mystery_house: {
    id: 'zone_4_mystery_house', ox: -36, oy: 0, oz: -32,
    rect: { minX: -58, maxX: -14, minZ: -46, maxZ: -19 },
    bannerTitle: '肆 · 神秘老宅', bannerSub: '西北荒院 · 枯藤二层旧宅',
  },
  zone_7_pier: {
    id: 'zone_7_pier', ox: 36, oy: 0, oz: 28,
    rect: { minX: 25, maxX: 52, minZ: 16, maxZ: 42 },
    bannerTitle: '柒 · 码头渡口', bannerSub: '青雾运河东岸 · 乌篷木舟',
  },
  zone_8_graveyard: {
    id: 'zone_8_graveyard', ox: 48, oy: 0, oz: 4,
    rect: { minX: 38, maxX: 58, minZ: -12, maxZ: 20 },
    bannerTitle: '捌 · 荒山乱葬岗', bannerSub: '东郊雾坡 · 枯树白灯与无名木牌',
  },
  zone_2_temple: {
    id: 'zone_2_temple', ox: 24, oy: 2.0, oz: -30,
    rect: { minX: 4, maxX: 52, minZ: -46, maxZ: -8 },
    bannerTitle: '贰 · 密宗古刹', bannerSub: '镇北高台 · 朱红山门与青铜香炉',
  },
};

export const OUTDOOR_ZONE_LIST = Object.values(ZONE_WORLD_ANCHORS);

export function isOutdoorZone(zoneId: ZoneId): zoneId is OutdoorZoneId {
  return zoneId !== 'zone_2_mahavira_hall';
}

export function zoneLocalToWorld(zoneId: ZoneId, lx: number, lz: number): { x: number; z: number } {
  if (!isOutdoorZone(zoneId)) return { x: lx, z: lz };
  const a = ZONE_WORLD_ANCHORS[zoneId];
  return { x: a.ox + lx, z: a.oz + lz };
}

export function detectZoneAt(x: number, z: number, fallback: OutdoorZoneId = 'zone_1_street'): OutdoorZoneId {
  for (const a of OUTDOOR_ZONE_LIST) {
    if (x >= a.rect.minX && x <= a.rect.maxX && z >= a.rect.minZ && z <= a.rect.maxZ) return a.id;
  }
  let best = fallback;
  let bestD2 = Infinity;
  for (const a of OUTDOOR_ZONE_LIST) {
    const d2 = (x - a.ox) ** 2 + (z - a.oz) ** 2;
    if (d2 < bestD2) { bestD2 = d2; best = a.id; }
  }
  return best;
}

export function worldToMapPixel(x: number, z: number): { mx: number; my: number } {
  const mx = Math.max(70, Math.min(1210, 620 + x * 9.6));
  const my = Math.max(75, Math.min(675, 365 + (z + 2) * 7.2));
  return { mx, my };
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Continuous terrain height across compact 116m × 88m Lingfo Town (bridges, temple stairs & upper courtyard, graveyard slope) */
export function getOpenWorldTerrainHeight(x: number, z: number): number {
  let h = 0;

  // 1. Stone arch bridge over Qingwu Canal (x ∈ [22..32], z ∈ [25..31], center x=27, z=28)
  if (x >= 22 && x <= 32 && z >= 25.0 && z <= 31.0) {
    const u = Math.max(-1, Math.min(1, (x - 27) / 4.8));
    const arch = Math.cos(u * Math.PI * 0.5);
    h = Math.max(h, arch * arch * 1.12);
  }

  // 2. East wooden footbridge between Pier and Graveyard (center x=41, z=14)
  if (x >= 37 && x <= 45 && z >= 11.2 && z <= 16.8) {
    const u = Math.max(-1, Math.min(1, (x - 41) / 3.8));
    const arch = Math.cos(u * Math.PI * 0.5);
    h = Math.max(h, arch * arch * 0.55);
  }

  // 3. Temple northern high plateau (y=2.0) + inner 5-step stair & upper courtyard (y=2.85)
  if (x >= 4 && x <= 48 && z <= -6) {
    const climbZ = smoothstep(-8, -18, z);
    const edgeX = smoothstep(4, 10, x) * smoothstep(48, 42, x);
    let templeH = 2.0 * climbZ * edgeX;
    // Inner temple courtyard at zone_2_temple anchor (ox=24, oz=-30): steps rise world z=-28.3 -> -30.3
    if (x >= 8 && x <= 42 && z <= -28.2) {
      const localZ = z - -30;
      const innerStep = localZ <= 0 ? 0.85 : 0.17 * Math.max(0, Math.min(5, Math.floor((1.7 - localZ) / 0.44) + 1));
      templeH += innerStep;
    }
    h = Math.max(h, templeH);
  }

  // 4. Rolling misty slope in Graveyard (east x > 42, z ∈ [-10..18])
  if (x >= 42 && z >= -10 && z <= 18) {
    const mask = smoothstep(42, 46, x) * smoothstep(18, 12, z) * smoothstep(-10, -4, z);
    const hill = 0.48 + Math.sin((x - 44) * 0.18) * 0.32 + Math.cos((z - 4) * 0.2) * 0.28;
    h = Math.max(h, Math.max(0, hill) * mask);
  }

  return h;
}

export function isOpenWorldWaterBlocked(x: number, z: number): boolean {
  // Main north-south Qingwu Canal along x ∈ (24.4 .. 29.6), z ∈ (12 .. 42)
  if (x > 24.4 && x < 29.6 && z > 12 && z < 42) {
    if (z >= 25.4 && z <= 30.6) return false;
    return true;
  }
  // Pier southern water edge
  if (x >= 28 && x <= 50 && z > 35.0) return true;
  return false;
}

export interface DevTeleportPoint {
  id: string;
  label: string;
  zoneId: ZoneId;
  worldPos: { x: number; z: number };
  unlockIronGate?: boolean;
}

export const DEV_TELEPORT_POINTS: DevTeleportPoint[] = [
  { id: 'tp_archway', label: '⑨ 入镇牌坊', zoneId: 'zone_9_archway', worldPos: { x: -46, z: 36 } },
  { id: 'tp_street', label: '① 主要大街', zoneId: 'zone_1_street', worldPos: { x: -4, z: 8.5 } },
  { id: 'tp_alley', label: '① 阴暗小巷', zoneId: 'zone_1_street', worldPos: { x: 3.1, z: 4.6 } },
  { id: 'tp_lin', label: '⑤ 林家老宅', zoneId: 'zone_5_lin_house', worldPos: { x: -22, z: 30.5 } },
  { id: 'tp_paper', label: '⑥ 纸扎铺', zoneId: 'zone_6_paper_shop', worldPos: { x: 16, z: 29.5 } },
  { id: 'tp_school', label: '③ 古镇学校', zoneId: 'zone_3_school', worldPos: { x: -34, z: -4 } },
  { id: 'tp_mystery', label: '④ 神秘老宅(开门)', zoneId: 'zone_4_mystery_house', worldPos: { x: -35, z: -29 }, unlockIronGate: true },
  { id: 'tp_pier', label: '⑦ 码头渡口', zoneId: 'zone_7_pier', worldPos: { x: 36, z: 29.5 } },
  { id: 'tp_grave', label: '⑧ 荒山乱葬岗', zoneId: 'zone_8_graveyard', worldPos: { x: 47, z: 6 } },
  { id: 'tp_temple_court', label: '② 古寺内院', zoneId: 'zone_2_temple', worldPos: { x: 24, z: -26 } },
  { id: 'tp_temple_back', label: '② 古寺后院', zoneId: 'zone_2_temple', worldPos: { x: 30, z: -31 } },
  { id: 'tp_mahavira', label: '② 大雄宝殿室内', zoneId: 'zone_2_mahavira_hall', worldPos: { x: 0, z: 4.8 } },
];
