export interface FourSidedHouseSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY: number;
  wallStyle: 'greyBrick' | 'plaster';
  stories?: 1 | 2;
  horseHeadGables?: boolean;
  signTitle?: string;
  signSubtitle?: string;
  lanternStyle?: 'warmRed' | 'paleWhite';
  warmWindows?: boolean;
}

/**
 * 52 tightly-packed shoulder-to-shoulder 2-story & horse-head Jiangnan buildings
 * forming oppressive 6.5–8.5m dark street corridors across the compact 116m × 88m town.
 * Zero empty plazas, zero floating lone walls; every building auto-registers Box3 colliders.
 */
export const TOWN_DECORATIVE_HOUSES: FourSidedHouseSpec[] = [
  // === 1. Main Street South Wall (z = 14.6, facing north into 7.2m wide Main Street) ===
  { x: -30.5, z: 14.6, w: 6.2, h: 8.0, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, signTitle: '恒丰酱园', warmWindows: false },
  { x: -24.2, z: 14.6, w: 6.2, h: 7.4, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, horseHeadGables: true, signTitle: '永兴米行' },
  { x: -17.8, z: 14.6, w: 6.2, h: 8.2, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, signTitle: '德顺当铺', lanternStyle: 'paleWhite' },
  { x: -11.4, z: 14.6, w: 6.2, h: 7.2, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, signTitle: '老裁缝铺', warmWindows: false },
  { x: -5.2, z: 14.6, w: 5.4, h: 7.8, d: 4.6, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, signTitle: '旧粮店' },
  { x: 5.4, z: 14.6, w: 6.2, h: 8.4, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, signTitle: '醉月茶楼' },
  { x: 11.8, z: 14.6, w: 6.2, h: 7.6, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, horseHeadGables: true, signTitle: '南北干货', warmWindows: false },
  { x: 18.2, z: 14.6, w: 6.2, h: 8.0, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, signTitle: '青砖石仓', lanternStyle: 'paleWhite', warmWindows: false },

  // === 2. Main Street North Wall (continuing tightly east/west from zone_1_street) ===
  { x: -24.2, z: 0.4, w: 6.2, h: 8.0, d: 4.8, rotY: 0, wallStyle: 'plaster', stories: 2, signTitle: '广和布庄' },
  { x: -18.0, z: 0.4, w: 6.2, h: 7.6, d: 4.8, rotY: 0, wallStyle: 'greyBrick', stories: 2, horseHeadGables: true, signTitle: '福顺染坊', warmWindows: false },
  { x: 16.5, z: -0.2, w: 6.0, h: 8.0, d: 4.6, rotY: 0, wallStyle: 'greyBrick', stories: 2, signTitle: '古董寄售', lanternStyle: 'paleWhite' },
  { x: 31.8, z: 0.4, w: 6.2, h: 7.8, d: 4.8, rotY: 0, wallStyle: 'plaster', stories: 2, signTitle: '香烛纸马', lanternStyle: 'paleWhite' },
  { x: 38.0, z: 0.4, w: 6.0, h: 7.4, d: 4.6, rotY: 0, wallStyle: 'greyBrick', stories: 2, warmWindows: false },

  // === 3. Central Dark Alley (6.2m narrow oppressive corridor x = -5.6 & +5.6, z = 19..23) ===
  { x: -5.6, z: 20.6, w: 5.4, h: 8.2, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'plaster', stories: 2, signTitle: '暗巷民居', warmWindows: false },
  { x: 5.6, z: 20.6, w: 5.4, h: 8.4, d: 4.6, rotY: -Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, signTitle: '木作坊', lanternStyle: 'paleWhite' },
  { x: -13.0, z: 23.2, w: 6.0, h: 7.8, d: 4.6, rotY: 0, wallStyle: 'greyBrick', stories: 2, horseHeadGables: true },
  { x: 2.0, z: 23.2, w: 5.8, h: 7.6, d: 4.6, rotY: 0, wallStyle: 'plaster', stories: 2, lanternStyle: 'paleWhite', warmWindows: false },

  // === 4. West Alley (connecting School -> Lin House -> Archway tightly) ===
  { x: -41.5, z: 12.0, w: 6.0, h: 8.0, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'plaster', stories: 2, signTitle: '西巷绣坊', warmWindows: false },
  { x: -41.5, z: 18.4, w: 6.0, h: 7.8, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, horseHeadGables: true },
  { x: -41.5, z: 24.8, w: 6.0, h: 8.2, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'plaster', stories: 2, signTitle: '镇口客栈' },
  { x: -31.0, z: 20.8, w: 5.8, h: 7.6, d: 4.6, rotY: -Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -53.2, z: 29.0, w: 6.2, h: 8.0, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, lanternStyle: 'paleWhite', warmWindows: false },

  // === 5. South Avenue South Wall (z = 34.4, tight 7m corridor along Lin House & Paper Shop) ===
  { x: -34.5, z: 34.8, w: 6.2, h: 8.0, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, signTitle: '茶水驿站' },
  { x: -28.0, z: 34.8, w: 6.2, h: 7.6, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, horseHeadGables: true, warmWindows: false },
  { x: -21.5, z: 34.8, w: 6.2, h: 8.2, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, signTitle: '南街茶室' },
  { x: -15.0, z: 34.8, w: 6.2, h: 7.4, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -8.5, z: 34.8, w: 6.2, h: 8.0, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, signTitle: '南巷旧宅' },
  { x: -2.0, z: 34.8, w: 6.2, h: 7.8, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, lanternStyle: 'paleWhite', signTitle: '冥香老号' },
  { x: 4.5, z: 34.8, w: 6.2, h: 8.2, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, lanternStyle: 'paleWhite', warmWindows: false },
  { x: 11.0, z: 34.8, w: 6.2, h: 7.6, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, lanternStyle: 'paleWhite', signTitle: '寿衣旧铺' },
  { x: 17.5, z: 34.8, w: 6.2, h: 8.0, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, lanternStyle: 'paleWhite', signTitle: '桥头水阁' },

  // === 6. Canal Banks, Pier North Row & Temple Stair Corridor ===
  { x: 20.8, z: 20.6, w: 5.4, h: 7.8, d: 4.4, rotY: -Math.PI * 0.5, wallStyle: 'plaster', stories: 2, signTitle: '枕河人家' },
  { x: 34.0, z: 18.0, w: 6.2, h: 7.8, d: 4.6, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, signTitle: '漕运货栈', warmWindows: false },
  { x: 40.4, z: 21.8, w: 6.0, h: 7.4, d: 4.6, rotY: Math.PI, wallStyle: 'plaster', stories: 2, signTitle: '渔家酒棚' },
  { x: 34.0, z: 9.8, w: 6.2, h: 8.0, d: 4.6, rotY: 0, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: 15.5, z: -9.5, w: 5.8, h: 8.2, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'plaster', stories: 2, signTitle: '香烛斋铺', lanternStyle: 'paleWhite' },
  { x: 15.5, z: -15.8, w: 5.8, h: 7.8, d: 4.6, rotY: Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: 32.5, z: -9.5, w: 5.8, h: 8.2, d: 4.6, rotY: -Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, signTitle: '素斋禅房', lanternStyle: 'paleWhite' },
  { x: 32.5, z: -15.8, w: 5.8, h: 7.8, d: 4.6, rotY: -Math.PI * 0.5, wallStyle: 'plaster', stories: 2, warmWindows: false },

  // === 7. Tight Outer Skyline Ring (seals every town edge seamlessly into fog) ===
  { x: -53.5, z: 16.0, w: 7.4, h: 8.6, d: 4.8, rotY: Math.PI * 0.5, wallStyle: 'plaster', stories: 2, warmWindows: false },
  { x: -53.5, z: 4.0, w: 7.4, h: 8.2, d: 4.8, rotY: Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -53.5, z: -14.0, w: 7.4, h: 8.4, d: 4.8, rotY: Math.PI * 0.5, wallStyle: 'plaster', stories: 2, warmWindows: false },
  { x: -53.5, z: -32.0, w: 7.4, h: 8.6, d: 4.8, rotY: Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -16.0, z: -38.0, w: 7.8, h: 8.8, d: 4.8, rotY: 0, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -4.0, z: -38.0, w: 7.8, h: 8.4, d: 4.8, rotY: 0, wallStyle: 'plaster', stories: 2, warmWindows: false },
  { x: 6.0, z: -18.0, w: 7.2, h: 8.2, d: 4.8, rotY: 0, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -18.0, z: -18.0, w: 7.2, h: 8.4, d: 4.8, rotY: 0, wallStyle: 'plaster', stories: 2, warmWindows: false },
  { x: -6.0, z: -18.0, w: 7.2, h: 8.0, d: 4.8, rotY: 0, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: 46.5, z: -16.0, w: 7.4, h: 8.6, d: 4.8, rotY: -Math.PI * 0.5, wallStyle: 'plaster', stories: 2, warmWindows: false },
  { x: 52.0, z: 24.0, w: 7.4, h: 8.4, d: 4.8, rotY: -Math.PI * 0.5, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
  { x: -44.0, z: 40.5, w: 7.8, h: 8.6, d: 4.8, rotY: Math.PI, wallStyle: 'plaster', stories: 2, warmWindows: false },
  { x: 4.0, z: 40.5, w: 7.8, h: 8.4, d: 4.8, rotY: Math.PI, wallStyle: 'greyBrick', stories: 2, warmWindows: false },
];
