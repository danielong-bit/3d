export interface ConsumableItem {
  id: string;
  name: string;
  shortLabel: string;
  categoryTag: string; // e.g. '消耗品 · 养神'
  iconGlyph: string;
  effectSummary: string;
  lore: string;
  /** Gameplay effects when used */
  hpRestore?: number;
  yangRestore?: number;
  sanityRestore?: number;
  /** Temporary 3D oil lamp range boost in seconds */
  lampBoostSeconds?: number;
  /** Whether usable directly from inventory / hotbar */
  usable: boolean;
}

export const CONSUMABLE_CATALOG: Record<string, ConsumableItem> = {
  cons_apothecary_broth: {
    id: 'cons_apothecary_broth',
    name: '安神驱邪汤',
    shortLabel: '安神汤',
    categoryTag: '消耗品 · 回元',
    iconGlyph: '汤',
    effectSummary: '恢复命火 +60、阳火 +50。',
    lore: '百草堂最后一碗赠药。碗底刻着一行小字，愿来年不再有人挨冻。',
    hpRestore: 60,
    yangRestore: 50,
    usable: true,
  },
  cons_cinnabar_talisman: {
    id: 'cons_cinnabar_talisman',
    name: '朱砂黄符',
    shortLabel: '黄符',
    categoryTag: '消耗品 · 镇煞',
    iconGlyph: '符',
    effectSummary: '驱散周身阴煞，立即恢复阳火 +25，心智 +12。',
    lore: '以陈年辰砂调松烟墨绘于毛边黄纸之上，燃之清香扑鼻，寻常阴雾不敢近身三尺。',
    yangRestore: 25,
    sanityRestore: 12,
    usable: true,
  },
  cons_hemostatic: {
    id: 'cons_hemostatic',
    name: '止血散',
    shortLabel: '止血散',
    categoryTag: '消耗品 · 疗伤',
    iconGlyph: '药',
    effectSummary: '敷于伤口止血回元，立即恢复命火 +35。',
    lore: '百草堂孙大夫祖传秘方，取三七、白及与田七细研成粉，纸包上仍印着“济世”小红戳。',
    hpRestore: 35,
    usable: true,
  },
  cons_incense_stub: {
    id: 'cons_incense_stub',
    name: '降真残香',
    shortLabel: '残香',
    categoryTag: '消耗品 · 凝神',
    iconGlyph: '香',
    effectSummary: '点燃清心宁神，恢复心智 +28，阳火 +10。',
    lore: '密宗古刹早年所制降真沉香，未沾后世贪欲浊气，烟气笔直如线。',
    sanityRestore: 28,
    yangRestore: 10,
    usable: true,
  },
  cons_coarse_tea: {
    id: 'cons_coarse_tea',
    name: '陈年粗茶',
    shortLabel: '粗茶',
    categoryTag: '消耗品 · 养神',
    iconGlyph: '茶',
    effectSummary: '微苦回甘，恢复阳火 +22、心智 +18。',
    lore: '赵记茶面摊铁壶里常年温着的江南炒青粗茶，虽不名贵，却最能驱散冬日湿冷。',
    yangRestore: 22,
    sanityRestore: 18,
    usable: true,
  },
  cons_fire_striker: {
    id: 'cons_fire_striker',
    name: '老式火折子',
    shortLabel: '火折',
    categoryTag: '消耗品 · 引火',
    iconGlyph: '火',
    effectSummary: '吹亮火星重振灯焰，立即恢复阳火 +30。',
    lore: '竹筒内塞满浸过硝石与松香的草纸卷，拔盖一吹便起暖黄火星，夜行必备。',
    yangRestore: 30,
    usable: true,
  },
  cons_paper_candle: {
    id: 'cons_paper_candle',
    name: '白纸烛',
    shortLabel: '纸烛',
    categoryTag: '消耗品 · 祭礼',
    iconGlyph: '烛',
    effectSummary: '安抚游离阴气，恢复心智 +20，命火 +10。',
    lore: '纸扎铺素蜡浇成的细身白烛，在浓雾中燃烧时焰心呈静谧淡青色。',
    sanityRestore: 20,
    hpRestore: 10,
    usable: true,
  },
  cons_realgar_wine: {
    id: 'cons_realgar_wine',
    name: '雄黄酒',
    shortLabel: '雄黄酒',
    categoryTag: '消耗品 · 辟阴',
    iconGlyph: '酒',
    effectSummary: '烈酒暖腑辟邪，恢复命火 +15、阳火 +35、心智 +15。',
    lore: '船夫老蒋珍藏的端午老黄酒兑细研雄黄，抿上一口胸腹滚烫，水雾阴寒尽退。',
    hpRestore: 15,
    yangRestore: 35,
    sanityRestore: 15,
    usable: true,
  },
  cons_lamp_oil: {
    id: 'cons_lamp_oil',
    name: '松脂灯油',
    shortLabel: '灯油',
    categoryTag: '消耗品 · 增明',
    iconGlyph: '油',
    effectSummary: '添入油灯：45 秒内大幅扩大 3D 场景油灯照亮范围，并恢复阳火 +25。',
    lore: '巡夜更夫老耿秘配的清亮松脂煤油，燃起时灯晕如昼，砖墙隐纹无所遁形。',
    yangRestore: 25,
    lampBoostSeconds: 45,
    usable: true,
  },
};

export const CONSUMABLE_LIST = Object.values(CONSUMABLE_CATALOG);

export type EquipSlotId = 'head' | 'neck' | 'body' | 'hand' | 'waist' | 'feet' | 'curio';

export const EQUIP_SLOT_META: Record<
  EquipSlotId,
  {
    label: string;
    anchorX: number; // % on center portrait container
    anchorY: number; // % on center portrait container
    side: 'left' | 'right';
    cardY: number; // % vertical position of slot button
  }
> = {
  head: { label: '头戴', anchorX: 50, anchorY: 14, side: 'left', cardY: 10 },
  neck: { label: '颈饰', anchorX: 50, anchorY: 27, side: 'right', cardY: 18 },
  body: { label: '身穿', anchorX: 50, anchorY: 44, side: 'left', cardY: 38 },
  hand: { label: '手持', anchorX: 32, anchorY: 42, side: 'right', cardY: 44 },
  waist: { label: '腰带', anchorX: 50, anchorY: 56, side: 'left', cardY: 66 },
  feet: { label: '足具', anchorX: 48, anchorY: 90, side: 'left', cardY: 88 },
  curio: { label: '奇珍', anchorX: 68, anchorY: 82, side: 'right', cardY: 76 },
};

export interface EquipmentItem {
  id: string;
  slot: EquipSlotId;
  name: string;
  rarityLabel: string;
  iconGlyph: string;
  maxHpBonus: number;
  maxYangBonus: number;
  yinResist: number; // 阴抗
  fogPierce: number; // 破雾
  gearScore: number;
  specialEffectText: string;
  lore: string;
  /** Gameplay modifier flags */
  oilLampRangeBonus?: number; // extra 3D PointLight distance
  yangDrainMultiplier?: number; // e.g., 0.5 reduces spirit vision yang drain by 50%
  eldritchResistBonus?: number; // reduces eldritch shock sanity/yang loss
}

export const EQUIPMENT_CATALOG: Record<string, EquipmentItem> = {
  // === 手持 (hand) ===
  equip_old_oil_lamp: {
    id: 'equip_old_oil_lamp',
    slot: 'hand',
    name: '老式黄铜油灯',
    rarityLabel: '祖传 · 器物',
    iconGlyph: '灯',
    maxHpBonus: 0,
    maxYangBonus: 15,
    yinResist: 8,
    fogPierce: 22,
    gearScore: 140,
    specialEffectText: '3D 场景暖光范围大幅扩大，斜照砖墙更易显现隐藏法线暗纹。',
    lore: '林家祖传防风黄铜灯，罩壁略熏淡黄，火苗却在狂风浓雾中始终挺立不灭。',
    oilLampRangeBonus: 5.5,
  },
  equip_red_paper_umbrella: {
    id: 'equip_red_paper_umbrella',
    slot: 'hand',
    name: '驱邪红纸伞',
    rarityLabel: '民俗 · 珍品',
    iconGlyph: '伞',
    maxHpBonus: 10,
    maxYangBonus: 25,
    yinResist: 24,
    fogPierce: 16,
    gearScore: 220,
    specialEffectText: '江南细雨与【黑猫灵视】状态下，阳火流失速度降低 50%！',
    lore: '沈先生常借给孩子的二十四骨油纸伞，伞面暗印镇煞云纹，雨打不湿、阴气不侵。',
    yangDrainMultiplier: 0.5,
    oilLampRangeBonus: 1.5,
  },
  equip_bronze_ruler: {
    id: 'equip_bronze_ruler',
    slot: 'hand',
    name: '残缺青铜法尺',
    rarityLabel: '古刹 · 法器',
    iconGlyph: '尺',
    maxHpBonus: 15,
    maxYangBonus: 10,
    yinResist: 32,
    fogPierce: 30,
    gearScore: 245,
    specialEffectText: '大幅提升阴抗与破雾属性，直视禁忌畸变态时惊魂损耗减半。',
    lore: '孙大夫藏在百子柜里的镇坛法尺，虽断去一寸，尺身密宗铭文仍隐隐发烫。',
    eldritchResistBonus: 0.5,
    oilLampRangeBonus: 2.5,
  },

  // === 头戴 (head) ===
  equip_bronze_hairpin: {
    id: 'equip_bronze_hairpin',
    slot: 'head',
    name: '青铜木簪',
    rarityLabel: '旧物 · 凡品',
    iconGlyph: '簪',
    maxHpBonus: 5,
    maxYangBonus: 5,
    yinResist: 6,
    fogPierce: 4,
    gearScore: 70,
    specialEffectText: '素雅枣木嵌青铜莲头，稳固灵台清气。',
    lore: '林小盏自幼佩戴的旧发簪，木纹已被岁月盘得温润发亮。',
  },
  equip_jade_comb: {
    id: 'equip_jade_comb',
    slot: 'head',
    name: '沉香避雾木梳',
    rarityLabel: '民俗 · 良品',
    iconGlyph: '梳',
    maxHpBonus: 8,
    maxYangBonus: 14,
    yinResist: 15,
    fogPierce: 12,
    gearScore: 145,
    specialEffectText: '淡淡沉香气萦绕眉心，提升心神抗扰能力。',
    lore: '民国老匠人以古寺枯枝雕就的细齿木梳，逢阴雨天自散幽香。',
  },

  // === 颈饰 (neck) ===
  equip_peace_pendant: {
    id: 'equip_peace_pendant',
    slot: 'neck',
    name: '平安竹牌',
    rarityLabel: '旧物 · 凡品',
    iconGlyph: '牌',
    maxHpBonus: 10,
    maxYangBonus: 5,
    yinResist: 8,
    fogPierce: 5,
    gearScore: 85,
    specialEffectText: '贴身佩戴护持心脉，略微提高命火上限。',
    lore: '一片磨圆边角的青竹小牌，正面刻着端正的“平安”二字。',
  },
  equip_silver_collar: {
    id: 'equip_silver_collar',
    slot: 'neck',
    name: '辟邪长命锁',
    rarityLabel: '民俗 · 珍品',
    iconGlyph: '锁',
    maxHpBonus: 20,
    maxYangBonus: 15,
    yinResist: 20,
    fogPierce: 10,
    gearScore: 190,
    specialEffectText: '老银锁寒光内敛，显著提升命火上限与阴抗。',
    lore: '林家旧箱底翻出的百福老银锁，锁背雕着祥云瑞兽，专镇小儿夜惊与荒郊阴风。',
  },

  // === 身穿 (body) ===
  equip_republic_blouse: {
    id: 'equip_republic_blouse',
    slot: 'body',
    name: '民国靛蓝布衫',
    rarityLabel: '常服 · 凡品',
    iconGlyph: '衫',
    maxHpBonus: 15,
    maxYangBonus: 10,
    yinResist: 10,
    fogPierce: 6,
    gearScore: 110,
    specialEffectText: '斜襟盘扣利落轻便，适宜长街与荒坡奔走。',
    lore: '江南土布手染的靛蓝斜襟短衫配墨青百褶裙，衣角还沾着山道细雨。',
  },
  equip_cinnabar_cloak: {
    id: 'equip_cinnabar_cloak',
    slot: 'body',
    name: '暗纹护寒斗篷',
    rarityLabel: '民俗 · 良品',
    iconGlyph: '袍',
    maxHpBonus: 25,
    maxYangBonus: 18,
    yinResist: 22,
    fogPierce: 14,
    gearScore: 205,
    specialEffectText: '夹层缝有艾草与朱砂细囊，御寒抗煞兼备。',
    lore: '厚实深褐粗呢斗篷，领口暗绣八卦云纹，穿行乱葬岗亦不觉刺骨阴风。',
  },

  // === 腰带 (waist) ===
  equip_linen_sash: {
    id: 'equip_linen_sash',
    slot: 'waist',
    name: '粗麻束腰',
    rarityLabel: '常服 · 凡品',
    iconGlyph: '带',
    maxHpBonus: 5,
    maxYangBonus: 5,
    yinResist: 5,
    fogPierce: 4,
    gearScore: 60,
    specialEffectText: '便于悬系火折、香囊与零碎信物。',
    lore: '素色手织粗麻腰带，结实耐磨。',
  },
  equip_cinnabar_sash: {
    id: 'equip_cinnabar_sash',
    slot: 'waist',
    name: '朱砂绣囊腰带',
    rarityLabel: '民俗 · 良品',
    iconGlyph: '囊',
    maxHpBonus: 10,
    maxYangBonus: 18,
    yinResist: 16,
    fogPierce: 14,
    gearScore: 155,
    specialEffectText: '内置干艾与辰砂碎粒，稳固灵视阳火。',
    lore: '靛布绣暗红缠枝纹，腰侧垂着一枚辟湿香囊。',
  },

  // === 足具 (feet) ===
  equip_cloth_shoes: {
    id: 'equip_cloth_shoes',
    slot: 'feet',
    name: '千层底青布鞋',
    rarityLabel: '常服 · 凡品',
    iconGlyph: '履',
    maxHpBonus: 5,
    maxYangBonus: 5,
    yinResist: 5,
    fogPierce: 6,
    gearScore: 65,
    specialEffectText: '踩在湿滑青石板上悄无声息，脚步沉稳。',
    lore: '细密棉线纳成的圆口布鞋，轻巧耐走。',
  },
  equip_straw_sandals: {
    id: 'equip_straw_sandals',
    slot: 'feet',
    name: '行脚辟露布履',
    rarityLabel: '民俗 · 良品',
    iconGlyph: '靴',
    maxHpBonus: 12,
    maxYangBonus: 12,
    yinResist: 14,
    fogPierce: 16,
    gearScore: 150,
    specialEffectText: '鞋底刷过桐油防湿，过桥穿雾步履轻捷。',
    lore: '山乡老鞋匠专为走夜路之人缝制的厚底防潮布靴。',
  },

  // === 奇珍 (curio) ===
  equip_cat_spirit_bell: {
    id: 'equip_cat_spirit_bell',
    slot: 'curio',
    name: '黑猫引灵铃',
    rarityLabel: '古刹 · 奇珍',
    iconGlyph: '铃',
    maxHpBonus: 10,
    maxYangBonus: 25,
    yinResist: 26,
    fogPierce: 35,
    gearScore: 260,
    specialEffectText: '黑猫灵视穿透力与预警感应大幅增强，阳火消耗额外降低 20%！',
    lore: '老蒋自船头取下的古老青铜引灵铃，轻摇一声，百丈浓雾应声退避。',
    yangDrainMultiplier: 0.8,
    oilLampRangeBonus: 2.0,
  },
  equip_warmth_amber: {
    id: 'equip_warmth_amber',
    slot: 'curio',
    name: '旧日烟火琥珀坠',
    rarityLabel: '人间 · 奇珍',
    iconGlyph: '珀',
    maxHpBonus: 15,
    maxYangBonus: 20,
    yinResist: 18,
    fogPierce: 24,
    gearScore: 215,
    specialEffectText: '凝聚百年人间温情余烬，平复心智动荡。',
    lore: '一枚封着干枯桂花瓣的暖黄老琥珀，握在掌心总像藏着一缕灶膛热气。',
  },
};

export const EQUIPMENT_LIST = Object.values(EQUIPMENT_CATALOG);

export type EquippedMap = Record<EquipSlotId, string | null>;

export const INITIAL_EQUIPPED: EquippedMap = {
  head: 'equip_bronze_hairpin',
  neck: 'equip_peace_pendant',
  body: 'equip_republic_blouse',
  hand: 'equip_old_oil_lamp',
  waist: 'equip_linen_sash',
  feet: 'equip_cloth_shoes',
  curio: 'equip_warmth_amber',
};

export const INITIAL_OWNED_EQUIPMENT: string[] = [
  'equip_bronze_hairpin',
  'equip_jade_comb',
  'equip_peace_pendant',
  'equip_republic_blouse',
  'equip_old_oil_lamp',
  'equip_linen_sash',
  'equip_cloth_shoes',
  'equip_warmth_amber',
];

export interface ComputedCharacterStats {
  maxHp: number;
  maxYang: number;
  yinResist: number;
  fogPierce: number;
  gearScore: number;
  oilLampRangeBonus: number;
  yangDrainMultiplier: number;
  eldritchResistBonus: number;
}

export function computeCharacterStats(equipped: EquippedMap): ComputedCharacterStats {
  let maxHp = 100;
  let maxYang = 100;
  let yinResist = 12;
  let fogPierce = 15;
  let gearScore = 0;
  let oilLampRangeBonus = 0;
  let yangDrainMultiplier = 1.0;
  let eldritchResistBonus = 0;

  (Object.keys(equipped) as EquipSlotId[]).forEach((slot) => {
    const id = equipped[slot];
    if (!id) return;
    const item = EQUIPMENT_CATALOG[id];
    if (!item) return;
    maxHp += item.maxHpBonus;
    maxYang += item.maxYangBonus;
    yinResist += item.yinResist;
    fogPierce += item.fogPierce;
    gearScore += item.gearScore;
    if (item.oilLampRangeBonus) oilLampRangeBonus += item.oilLampRangeBonus;
    if (item.yangDrainMultiplier) yangDrainMultiplier *= item.yangDrainMultiplier;
    if (item.eldritchResistBonus) {
      eldritchResistBonus = Math.min(0.75, eldritchResistBonus + item.eldritchResistBonus);
    }
  });

  return {
    maxHp,
    maxYang,
    yinResist,
    fogPierce,
    gearScore,
    oilLampRangeBonus,
    yangDrainMultiplier,
    eldritchResistBonus,
  };
}
