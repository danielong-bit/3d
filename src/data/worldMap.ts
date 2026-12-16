export type ZoneId =
  | 'zone_9_archway'
  | 'zone_1_street'
  | 'zone_5_lin_house'
  | 'zone_6_paper_shop'
  | 'zone_3_school'
  | 'zone_4_mystery_house'
  | 'zone_7_pier'
  | 'zone_8_graveyard'
  | 'zone_2_temple'
  | 'zone_2_mahavira_hall';

export interface WalkPortal {
  id: string;
  label: string;
  /** World trigger position */
  x: number;
  z: number;
  radius: number;
  /** Target zone to walk into (null means blocked fog boundary with message) */
  targetZone: ZoneId | null;
  targetSpawn?: { x: number; z: number };
  /** Optional message if targetZone is null (e.g. dense fog wall blocking return) */
  blockedMessage?: string;
  /** If true, requires schoolIronGateUnlocked to pass */
  requiresIronGate?: boolean;
}

export interface ZoneConfig {
  id: ZoneId;
  codeNumber: string;
  name: string;
  shortName: string;
  compass: string;
  subtitle: string;
  description: string;
  /** Map coordinates on the 1000x680 Lingfo Town scroll map */
  mapX: number;
  mapY: number;
  /** All 9 zones now have full playable 3D scenes */
  has3DScene: boolean;
  /** Discovered at game start */
  discoveredByDefault: boolean;
  /** Hidden from map until Act 3 iron gate is opened */
  hiddenUntilUnlocked?: boolean;
  /** Default spawn position inside the 3D scene */
  spawn: { x: number; z: number };
  /** Connected zone IDs for ink roads/waterways on the scroll map */
  connections: ZoneId[];
  /** Natural walkable edge portals for WASD town traversal */
  portals: WalkPortal[];
}

export const WORLD_ZONES: ZoneConfig[] = [
  {
    id: 'zone_9_archway',
    codeNumber: '⑨',
    name: '入镇牌坊',
    shortName: '入镇牌坊',
    compass: '西南入口',
    subtitle: '青石山道 · 木石牌坊 · 失灵打卡牌 · 浓雾封路',
    description:
      '青石山道尽头矗立着高大木石牌坊，坊额刻“极乐灵佛”四字。外侧浓雾如铁墙般封死归路，来者唯有向镇中前行。',
    mapX: 165,
    mapY: 545,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: -2.0, z: 1.5 },
    connections: ['zone_1_street', 'zone_5_lin_house'],
    portals: [
      {
        id: 'portal_archway_fog',
        label: '浓雾归途（已封死）',
        x: -10.8,
        z: 1.0,
        radius: 2.2,
        targetZone: null,
        blockedMessage:
          '浓雾像墙一样堵住了回去的路。灯火探入三寸便被吞没，隐约听见镇中传来低沉的铜钟余响。',
      },
      {
        id: 'portal_archway_to_street',
        label: '→ 沿青石道前往 ① 主要大街',
        x: 10.8,
        z: 0.4,
        radius: 2.2,
        targetZone: 'zone_1_street',
        targetSpawn: { x: -10.8, z: 1.6 },
      },
      {
        id: 'portal_archway_to_lin',
        label: '↘ 拐入南巷前往 ⑤ 林家老宅',
        x: 8.2,
        z: 3.1,
        radius: 2.0,
        targetZone: 'zone_5_lin_house',
        targetSpawn: { x: -8.2, z: 1.5 },
      },
    ],
  },
  {
    id: 'zone_1_street',
    codeNumber: '①',
    name: '主要大街 & 小巷',
    shortName: '主要大街',
    compass: '中央核心',
    subtitle: '百草堂 · 赵记茶面 · 诡异贩卖机 · 法线暗墙小巷',
    description:
      '灵佛镇最繁华的青石长街。表象灯火通明、商铺林立；唯独夹道暗巷潮湿阴冷，墙缝里藏着解开全镇异象的开端。',
    mapX: 485,
    mapY: 390,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: -5.5, z: 1.8 },
    connections: [
      'zone_9_archway',
      'zone_5_lin_house',
      'zone_6_paper_shop',
      'zone_3_school',
      'zone_2_temple',
    ],
    portals: [
      {
        id: 'portal_street_to_school',
        label: '← 西行前往 ③ 古镇学校',
        x: -12.3,
        z: 0.2,
        radius: 2.1,
        targetZone: 'zone_3_school',
        targetSpawn: { x: 9.2, z: 1.6 },
      },
      {
        id: 'portal_street_to_archway',
        label: '↙ 西南前往 ⑨ 入镇牌坊',
        x: -10.4,
        z: 3.1,
        radius: 1.9,
        targetZone: 'zone_9_archway',
        targetSpawn: { x: 8.6, z: 0.8 },
      },
      {
        id: 'portal_street_to_lin',
        label: '↓ 南下前往 ⑤ 林家老宅',
        x: -3.8,
        z: 3.1,
        radius: 1.9,
        targetZone: 'zone_5_lin_house',
        targetSpawn: { x: 0.0, z: 2.4 },
      },
      {
        id: 'portal_street_to_paper',
        label: '↓ 南行前往 ⑥ 纸扎铺（青雾运河）',
        x: 5.5,
        z: 3.1,
        radius: 1.9,
        targetZone: 'zone_6_paper_shop',
        targetSpawn: { x: -6.8, z: 1.2 },
      },
      {
        id: 'portal_street_to_temple',
        label: '→ 北上山道前往 ② 密宗古刹',
        x: 12.6,
        z: 0.4,
        radius: 2.2,
        targetZone: 'zone_2_temple',
        targetSpawn: { x: -10.2, z: 3.2 },
      },
    ],
  },
  {
    id: 'zone_5_lin_house',
    codeNumber: '⑤',
    name: '林家老宅',
    shortName: '林家老宅',
    compass: '南偏西',
    subtitle: '青石阶 · 红木大门 · 石狮子 · 门廊红白灯笼',
    description:
      '林小盏儿时居住的旧院落。朱漆大门前立着一对风化石狮子，门廊下红白灯笼随风轻摇，正堂供桌上尘封着不为人知的身世秘密。',
    mapX: 325,
    mapY: 525,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: 0.0, z: 2.2 },
    connections: ['zone_9_archway', 'zone_1_street', 'zone_6_paper_shop'],
    portals: [
      {
        id: 'portal_lin_to_archway',
        label: '← 西行前往 ⑨ 入镇牌坊',
        x: -9.8,
        z: 1.4,
        radius: 2.0,
        targetZone: 'zone_9_archway',
        targetSpawn: { x: 6.5, z: 2.4 },
      },
      {
        id: 'portal_lin_to_street',
        label: '↑ 返回 ① 主要大街',
        x: 0.0,
        z: 3.4,
        radius: 1.9,
        targetZone: 'zone_1_street',
        targetSpawn: { x: -3.8, z: 2.1 },
      },
      {
        id: 'portal_lin_to_paper',
        label: '→ 东行前往 ⑥ 纸扎铺',
        x: 9.8,
        z: 1.4,
        radius: 2.0,
        targetZone: 'zone_6_paper_shop',
        targetSpawn: { x: -8.6, z: 1.2 },
      },
    ],
  },
  {
    id: 'zone_6_paper_shop',
    codeNumber: '⑥',
    name: '纸扎铺',
    shortName: '纸扎铺',
    compass: '南 · 青雾水巷桥头',
    subtitle: '笑脸纸人 · 白灯笼 · 青雾水巷运河 · 石拱桥',
    description:
      '临运河石桥而建的百年纸扎铺。门口陈列着笑意僵硬的纸人与白灯笼，水巷青雾终年不散，桥那头直通码头渡口。',
    mapX: 520,
    mapY: 555,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: -7.5, z: 1.2 },
    connections: ['zone_5_lin_house', 'zone_1_street', 'zone_7_pier'],
    portals: [
      {
        id: 'portal_paper_to_lin',
        label: '← 西行前往 ⑤ 林家老宅',
        x: -10.2,
        z: 1.0,
        radius: 2.0,
        targetZone: 'zone_5_lin_house',
        targetSpawn: { x: 8.2, z: 1.5 },
      },
      {
        id: 'portal_paper_to_street',
        label: '↑ 北返 ① 主要大街',
        x: -6.2,
        z: 2.0,
        radius: 1.7,
        targetZone: 'zone_1_street',
        targetSpawn: { x: 5.5, z: 2.1 },
      },
      {
        id: 'portal_paper_to_pier',
        label: '→ 过桥前往 ⑦ 码头渡口',
        x: 10.2,
        z: 1.0,
        radius: 2.0,
        targetZone: 'zone_7_pier',
        targetSpawn: { x: -8.4, z: 1.4 },
      },
    ],
  },
  {
    id: 'zone_3_school',
    codeNumber: '③',
    name: '古镇学校',
    shortName: '古镇学校',
    compass: '西',
    subtitle: '操场旗杆 · 民国教学楼 · 应急绿灯走廊 · 封锁铁门',
    description:
      '民国年间兴办的灵佛小学。锈蚀旗杆立于操场中央，教学楼走廊闪着忽明忽暗的应急绿灯；围墙西端锁着一扇通往禁地的铁门。',
    mapX: 210,
    mapY: 315,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: 7.5, z: 1.6 },
    connections: ['zone_1_street', 'zone_4_mystery_house'],
    portals: [
      {
        id: 'portal_school_to_street',
        label: '→ 东返 ① 主要大街',
        x: 11.2,
        z: 1.4,
        radius: 2.1,
        targetZone: 'zone_1_street',
        targetSpawn: { x: -10.8, z: 0.5 },
      },
      {
        id: 'portal_school_to_mystery',
        label: '← 穿过铁门前往 ④ 神秘老宅',
        x: -11.2,
        z: 0.8,
        radius: 2.1,
        targetZone: 'zone_4_mystery_house',
        targetSpawn: { x: 8.2, z: 1.4 },
        requiresIronGate: true,
      },
    ],
  },
  {
    id: 'zone_4_mystery_house',
    codeNumber: '④',
    name: '神秘老宅',
    shortName: '神秘老宅',
    compass: '西北 · 紧挨学校',
    subtitle: '枯藤二层旧宅 · 残破廊柱 · 智净和尚藏匿线索处',
    description:
      '紧挨古镇学校围墙的荒废民国二层老宅，枯藤缠满廊柱，深暗门厅里藏着当年逃出古寺的智净法师留下的经卷与忏悔手记。',
    mapX: 245,
    mapY: 165,
    has3DScene: true,
    discoveredByDefault: false,
    hiddenUntilUnlocked: true,
    spawn: { x: 7.5, z: 1.4 },
    connections: ['zone_3_school', 'zone_2_temple'],
    portals: [
      {
        id: 'portal_mystery_to_school',
        label: '→ 穿回铁门返回 ③ 古镇学校',
        x: 10.2,
        z: 1.2,
        radius: 2.1,
        targetZone: 'zone_3_school',
        targetSpawn: { x: -8.6, z: 1.2 },
      },
    ],
  },
  {
    id: 'zone_7_pier',
    codeNumber: '⑦',
    name: '码头渡口',
    shortName: '码头渡口',
    compass: '东南',
    subtitle: '青雾运河 · 木桩栈桥 · 乌篷木舟 · 旧售票亭 · 船夫老蒋',
    description:
      '运河东段的木桩栈桥渡口，一叶乌篷木舟静泊水畔，昏黄售票亭旁立着披蓑的船夫老蒋。再往东便入荒山乱葬岗。',
    mapX: 765,
    mapY: 515,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: -7.5, z: 1.4 },
    connections: ['zone_6_paper_shop', 'zone_8_graveyard'],
    portals: [
      {
        id: 'portal_pier_to_paper',
        label: '← 西返 ⑥ 纸扎铺（石拱桥）',
        x: -10.5,
        z: 1.2,
        radius: 2.1,
        targetZone: 'zone_6_paper_shop',
        targetSpawn: { x: 8.6, z: 1.0 },
      },
      {
        id: 'portal_pier_to_graveyard',
        label: '→ 东上荒坡前往 ⑧ 荒山乱葬岗',
        x: 10.5,
        z: 1.2,
        radius: 2.1,
        targetZone: 'zone_8_graveyard',
        targetSpawn: { x: -8.8, z: 1.4 },
      },
    ],
  },
  {
    id: 'zone_8_graveyard',
    codeNumber: '⑧',
    name: '荒山乱葬岗',
    shortName: '荒山乱葬岗',
    compass: '东',
    subtitle: '起伏荒坡 · 扭曲枯树 · 白纸灯笼 · 无名木牌 · 旧义庄轮廓',
    description:
      '灵佛镇东郊的阴冷荒坡。扭曲枯树下挂着摇曳的白纸灯笼，高低错落的墓碑群旁立着四块手削无名木牌，浓雾深处隐约可见旧义庄轮廓。',
    mapX: 835,
    mapY: 310,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: -8.0, z: 1.4 },
    connections: ['zone_7_pier', 'zone_2_temple'],
    portals: [
      {
        id: 'portal_grave_to_pier',
        label: '← 西下返回 ⑦ 码头渡口',
        x: -11.0,
        z: 1.2,
        radius: 2.1,
        targetZone: 'zone_7_pier',
        targetSpawn: { x: 8.8, z: 1.2 },
      },
      {
        id: 'portal_grave_to_temple',
        label: '→ 北行山径前往 ② 密宗古刹',
        x: 11.0,
        z: 1.0,
        radius: 2.1,
        targetZone: 'zone_2_temple',
        targetSpawn: { x: 10.6, z: 3.0 },
      },
    ],
  },
  {
    id: 'zone_2_temple',
    codeNumber: '②',
    name: '古寺·密宗古刹',
    shortName: '密宗古刹',
    compass: '北 / 东北',
    subtitle: '朱红高墙 · 山门宝塔 · 青铜香炉[无蒲团] · 月洞门古井 · 大雄宝殿',
    description:
      '雄踞镇北山麓的密宗古刹。朱红高墙压雾，内院中央矗立着沉重青铜大香炉（室外绝无蒲团），穿东侧月洞门可至渗雾古井，正前方即是巍峨大雄宝殿。',
    mapX: 600,
    mapY: 145,
    has3DScene: true,
    discoveredByDefault: true,
    spawn: { x: -9.5, z: 3.2 },
    connections: ['zone_1_street', 'zone_4_mystery_house', 'zone_8_graveyard'],
    portals: [
      {
        id: 'portal_temple_to_street',
        label: '← 下山返回 ① 主要大街',
        x: -12.6,
        z: 3.0,
        radius: 2.2,
        targetZone: 'zone_1_street',
        targetSpawn: { x: 10.8, z: 0.8 },
      },
      {
        id: 'portal_temple_to_graveyard',
        label: '→ 东行山径前往 ⑧ 荒山乱葬岗',
        x: 12.6,
        z: 2.8,
        radius: 2.2,
        targetZone: 'zone_8_graveyard',
        targetSpawn: { x: 9.0, z: 1.0 },
      },
    ],
  },
];

export const MAHAVIRA_HALL_ZONE: ZoneConfig = {
  id: 'zone_2_mahavira_hall',
  codeNumber: '殿',
  name: '大雄宝殿 · 极乐莲台',
  shortName: '大雄宝殿',
  compass: '古刹正殿内部',
  subtitle: '朱红殿柱 · 摇曳经幡 · 异变蒲团 · 千手肉佛莲台',
  description:
    '密宗古刹最深处的宏伟大雄宝殿。高耸朱红殿柱间经幡无风自摇，穹顶洒落压迫感十足的香火光柱，深处巨型金佛莲台之后藏着整座灵佛镇百年执念的真核。',
  mapX: 600,
  mapY: 112,
  has3DScene: true,
  discoveredByDefault: false,
  hiddenUntilUnlocked: true,
  spawn: { x: 0.0, z: 4.8 },
  connections: ['zone_2_temple'],
  portals: [
    {
      id: 'portal_mahavira_exit',
      label: '↓ 退回 ② 古寺内院',
      x: 0.0,
      z: 6.2,
      radius: 1.9,
      targetZone: 'zone_2_temple',
      targetSpawn: { x: 0.0, z: -3.2 },
    },
  ],
};

export const ZONE_BY_ID: Record<ZoneId, ZoneConfig> = [...WORLD_ZONES, MAHAVIRA_HALL_ZONE].reduce(
  (acc, zone) => {
    acc[zone.id] = zone;
    return acc;
  },
  {} as Record<ZoneId, ZoneConfig>
);
