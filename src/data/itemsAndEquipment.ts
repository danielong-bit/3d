export interface ConsumableItem {
  id: string; name: string; shortLabel: string; categoryTag: string; iconGlyph: string;
  effectSummary: string; lore: string;
  hpRestore?: number; yangRestore?: number; sanityRestore?: number; lampBoostSeconds?: number; usable: boolean;
}

const mkCons = (
  id: string, name: string, shortLabel: string, categoryTag: string, iconGlyph: string,
  effectSummary: string, lore: string, fx: Partial<Pick<ConsumableItem, 'hpRestore' | 'yangRestore' | 'sanityRestore' | 'lampBoostSeconds'>>
): [string, ConsumableItem] => [id, { id, name, shortLabel, categoryTag, iconGlyph, effectSummary, lore, ...fx, usable: true }];

export const CONSUMABLE_CATALOG: Record<string, ConsumableItem> = Object.fromEntries([
  mkCons('cons_apothecary_broth', '安神驱邪汤', '安神汤', '消耗品 · 回元', '汤', '恢复命火 +60、阳火 +50。', '百草堂最后一碗赠药。碗底刻着一行小字，愿来年不再有人挨冻。', { hpRestore: 60, yangRestore: 50 }),
  mkCons('cons_cinnabar_talisman', '朱砂黄符', '黄符', '消耗品 · 镇煞', '符', '驱散周身阴煞，立即恢复阳火 +25，心智 +12。', '以陈年辰砂调松烟墨绘于毛边黄纸之上，燃之清香扑鼻，寻常阴雾不敢近身三尺。', { yangRestore: 25, sanityRestore: 12 }),
  mkCons('cons_hemostatic', '止血散', '止血散', '消耗品 · 疗伤', '药', '敷于伤口止血回元，立即恢复命火 +35。', '百草堂孙大夫祖传秘方，取三七、白及与田七细研成粉，纸包上仍印着“济世”小红戳。', { hpRestore: 35 }),
  mkCons('cons_incense_stub', '降真残香', '残香', '消耗品 · 凝神', '香', '点燃清心宁神，恢复心智 +28，阳火 +10。', '密宗古刹早年所制降真沉香，未沾后世贪欲浊气，烟气笔直如线。', { sanityRestore: 28, yangRestore: 10 }),
  mkCons('cons_coarse_tea', '陈年粗茶', '粗茶', '消耗品 · 养神', '茶', '微苦回甘，恢复阳火 +22、心智 +18。', '赵记茶面摊铁壶里常年温着的江南炒青粗茶，虽不名贵，却最能驱散冬日湿冷。', { yangRestore: 22, sanityRestore: 18 }),
  mkCons('cons_fire_striker', '老式火折子', '火折', '消耗品 · 引火', '火', '吹亮火星重振灯焰，立即恢复阳火 +30。', '竹筒内塞满浸过硝石与松香的草纸卷，拔盖一吹便起暖黄火星，夜行必备。', { yangRestore: 30 }),
  mkCons('cons_paper_candle', '白纸烛', '纸烛', '消耗品 · 祭礼', '烛', '安抚游离阴气，恢复心智 +20，命火 +10。', '纸扎铺素蜡浇成的细身白烛，在浓雾中燃烧时焰心呈静谧淡青色。', { sanityRestore: 20, hpRestore: 10 }),
  mkCons('cons_realgar_wine', '雄黄酒', '雄黄酒', '消耗品 · 辟阴', '酒', '烈酒暖腑辟邪，恢复命火 +15、阳火 +35、心智 +15。', '船夫老蒋珍藏的端午老黄酒兑细研雄黄，抿上一口胸腹滚烫，水雾阴寒尽退。', { hpRestore: 15, yangRestore: 35, sanityRestore: 15 }),
  mkCons('cons_lamp_oil', '松脂灯油', '灯油', '消耗品 · 增明', '油', '添入油灯：45 秒内大幅扩大 3D 场景油灯照亮范围，并恢复阳火 +25。', '巡夜更夫老耿秘配的清亮松脂煤油，燃起时灯晕如昼，砖墙隐纹无所遁形。', { yangRestore: 25, lampBoostSeconds: 45 }),
]);

export const CONSUMABLE_LIST = Object.values(CONSUMABLE_CATALOG);

export type EquipSlotId = 'head' | 'neck' | 'body' | 'hand' | 'waist' | 'feet' | 'curio';

export const EQUIP_SLOT_META: Record<EquipSlotId, { label: string; anchorX: number; anchorY: number; side: 'left' | 'right'; cardY: number }> = {
  head: { label: '头戴', anchorX: 46, anchorY: 14, side: 'left', cardY: 11 },
  neck: { label: '颈饰', anchorX: 52, anchorY: 29, side: 'right', cardY: 18 },
  body: { label: '身穿', anchorX: 48, anchorY: 44, side: 'left', cardY: 38 },
  hand: { label: '手持', anchorX: 72, anchorY: 54, side: 'right', cardY: 46 },
  waist: { label: '腰带', anchorX: 43, anchorY: 59, side: 'left', cardY: 64 },
  feet: { label: '足具', anchorX: 47, anchorY: 90, side: 'left', cardY: 88 },
  curio: { label: '奇珍', anchorX: 58, anchorY: 66, side: 'right', cardY: 75 },
};

export interface EquipmentItem {
  id: string; slot: EquipSlotId; name: string; rarityLabel: string; iconGlyph: string;
  maxHpBonus: number; maxYangBonus: number; yinResist: number; fogPierce: number; gearScore: number;
  specialEffectText: string; lore: string;
  oilLampRangeBonus?: number; yangDrainMultiplier?: number; eldritchResistBonus?: number;
}

const mkEq = (
  id: string, slot: EquipSlotId, name: string, rarityLabel: string, iconGlyph: string,
  stats: [number, number, number, number, number], specialEffectText: string, lore: string,
  extra?: Partial<Pick<EquipmentItem, 'oilLampRangeBonus' | 'yangDrainMultiplier' | 'eldritchResistBonus'>>
): [string, EquipmentItem] => [
  id,
  { id, slot, name, rarityLabel, iconGlyph, maxHpBonus: stats[0], maxYangBonus: stats[1], yinResist: stats[2], fogPierce: stats[3], gearScore: stats[4], specialEffectText, lore, ...extra },
];

export const EQUIPMENT_CATALOG: Record<string, EquipmentItem> = Object.fromEntries([
  mkEq('equip_old_oil_lamp', 'hand', '老式黄铜油灯', '祖传 · 器物', '灯', [0, 15, 8, 22, 140], '3D 场景暖光范围大幅扩大，斜照砖墙更易显现隐藏法线暗纹。', '林家祖传防风黄铜灯，罩壁略熏淡黄，火苗却在狂风浓雾中始终挺立不灭。', { oilLampRangeBonus: 5.5 }),
  mkEq('equip_red_paper_umbrella', 'hand', '驱邪红纸伞', '民俗 · 珍品', '伞', [10, 25, 24, 16, 220], '江南细雨与【黑猫灵视】状态下，阳火流失速度降低 50%！', '沈先生常借给孩子的二十四骨油纸伞，伞面暗印镇煞云纹，雨打不湿、阴气不侵。', { yangDrainMultiplier: 0.5, oilLampRangeBonus: 1.5 }),
  mkEq('equip_bronze_ruler', 'hand', '残缺青铜法尺', '古刹 · 法器', '尺', [15, 10, 32, 30, 245], '大幅提升阴抗与破雾属性，直视禁忌畸变态时惊魂损耗减半。', '孙大夫藏在百子柜里的镇坛法尺，虽断去一寸，尺身密宗铭文仍隐隐发烫。', { eldritchResistBonus: 0.5, oilLampRangeBonus: 2.5 }),
  mkEq('equip_bronze_hairpin', 'head', '青铜木簪', '旧物 · 凡品', '簪', [5, 5, 6, 4, 70], '素雅枣木嵌青铜莲头，稳固灵台清气。', '林小盏自幼佩戴的旧发簪，木纹已被岁月盘得温润发亮。'),
  mkEq('equip_jade_comb', 'head', '沉香避雾木梳', '民俗 · 良品', '梳', [8, 14, 15, 12, 145], '淡淡沉香气萦绕眉心，提升心神抗扰能力。', '民国老匠人以古寺枯枝雕就的细齿木梳，逢阴雨天自散幽香。'),
  mkEq('equip_peace_pendant', 'neck', '平安竹牌', '旧物 · 凡品', '牌', [10, 5, 8, 5, 85], '贴身佩戴护持心脉，略微提高命火上限。', '一片磨圆边角的青竹小牌，正面刻着端正的“平安”二字。'),
  mkEq('equip_silver_collar', 'neck', '辟邪长命锁', '民俗 · 珍品', '锁', [20, 15, 20, 10, 190], '老银锁寒光内敛，显著提升命火上限与阴抗。', '林家旧箱底翻出的百福老银锁，锁背雕着祥云瑞兽，专镇小儿夜惊与荒郊阴风。'),
  mkEq('equip_republic_blouse', 'body', '民国靛蓝布衫', '常服 · 凡品', '衫', [15, 10, 10, 6, 110], '斜襟盘扣利落轻便，适宜长街与荒坡奔走。', '江南土布手染的靛蓝斜襟短衫配墨青百褶裙，衣角还沾着山道细雨。'),
  mkEq('equip_cinnabar_cloak', 'body', '暗纹护寒斗篷', '民俗 · 良品', '袍', [25, 18, 22, 14, 205], '夹层缝有艾草与朱砂细囊，御寒抗煞兼备。', '厚实深褐粗呢斗篷，领口暗绣八卦云纹，穿行乱葬岗亦不觉刺骨阴风。'),
  mkEq('equip_linen_sash', 'waist', '粗麻束腰', '常服 · 凡品', '带', [5, 5, 5, 4, 60], '便于悬系火折、香囊与零碎信物。', '素色手织粗麻腰带，结实耐磨。'),
  mkEq('equip_cinnabar_sash', 'waist', '朱砂绣囊腰带', '民俗 · 良品', '囊', [10, 18, 16, 14, 155], '内置干艾与辰砂碎粒，稳固灵视阳火。', '靛布绣暗红缠枝纹，腰侧垂着一枚辟湿香囊。'),
  mkEq('equip_cloth_shoes', 'feet', '千层底青布鞋', '常服 · 凡品', '履', [5, 5, 5, 6, 65], '踩在湿滑青石板上悄无声息，脚步沉稳。', '细密棉线纳成的圆口布鞋，轻巧耐走。'),
  mkEq('equip_straw_sandals', 'feet', '行脚辟露布履', '民俗 · 良品', '靴', [12, 12, 14, 16, 150], '鞋底刷过桐油防湿，过桥穿雾步履轻捷。', '山乡老鞋匠专为走夜路之人缝制的厚底防潮布靴。'),
  mkEq('equip_cat_spirit_bell', 'curio', '黑猫引灵铃', '古刹 · 奇珍', '铃', [10, 25, 26, 35, 260], '黑猫灵视穿透力与预警感应大幅增强，阳火消耗额外降低 20%！', '老蒋自船头取下的古老青铜引灵铃，轻摇一声，百丈浓雾应声退避。', { yangDrainMultiplier: 0.8, oilLampRangeBonus: 2.0 }),
  mkEq('equip_warmth_amber', 'curio', '旧日烟火琥珀坠', '人间 · 奇珍', '珀', [15, 20, 18, 24, 215], '凝聚百年人间温情余烬，平复心智动荡。', '一枚封着干枯桂花瓣的暖黄老琥珀，握在掌心总像藏着一缕灶膛热气。'),
]);

export const EQUIPMENT_LIST = Object.values(EQUIPMENT_CATALOG);
export type EquippedMap = Record<EquipSlotId, string | null>;

export const INITIAL_EQUIPPED: EquippedMap = {
  head: 'equip_bronze_hairpin', neck: 'equip_peace_pendant', body: 'equip_republic_blouse',
  hand: 'equip_old_oil_lamp', waist: 'equip_linen_sash', feet: 'equip_cloth_shoes', curio: 'equip_warmth_amber',
};
export const INITIAL_OWNED_EQUIPMENT: string[] = [
  'equip_bronze_hairpin', 'equip_jade_comb', 'equip_peace_pendant', 'equip_republic_blouse',
  'equip_old_oil_lamp', 'equip_linen_sash', 'equip_cloth_shoes', 'equip_warmth_amber',
];

export interface ComputedCharacterStats {
  maxHp: number; maxYang: number; yinResist: number; fogPierce: number; gearScore: number;
  oilLampRangeBonus: number; yangDrainMultiplier: number; eldritchResistBonus: number;
}

export function computeCharacterStats(equipped: EquippedMap): ComputedCharacterStats {
  let maxHp = 100, maxYang = 100, yinResist = 12, fogPierce = 15, gearScore = 0;
  let oilLampRangeBonus = 0, yangDrainMultiplier = 1.0, eldritchResistBonus = 0;
  for (const slot of Object.keys(equipped) as EquipSlotId[]) {
    const id = equipped[slot];
    const item = id ? EQUIPMENT_CATALOG[id] : undefined;
    if (!item) continue;
    maxHp += item.maxHpBonus; maxYang += item.maxYangBonus; yinResist += item.yinResist;
    fogPierce += item.fogPierce; gearScore += item.gearScore;
    if (item.oilLampRangeBonus) oilLampRangeBonus += item.oilLampRangeBonus;
    if (item.yangDrainMultiplier) yangDrainMultiplier *= item.yangDrainMultiplier;
    if (item.eldritchResistBonus) eldritchResistBonus = Math.min(0.75, eldritchResistBonus + item.eldritchResistBonus);
  }
  return { maxHp, maxYang, yinResist, fogPierce, gearScore, oilLampRangeBonus, yangDrainMultiplier, eldritchResistBonus };
}
