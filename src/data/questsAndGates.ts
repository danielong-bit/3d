import { ZoneId } from './worldMap';

export type GateStatus =
  | 'SURFACE_LOCKED'
  | 'UNLOCKED_INTERACTIVE'
  | 'WARMTH_MEMORY'
  | 'NPC_DIALOGUE'
  | 'DIALOGUE_ONLY'
  | 'IRON_GATE_UNLOCK'
  | 'MAHAVIRA_HALL_ENTER'
  | 'BOSS_ALTAR_TRIGGER';

export type PaperBridePuzzleId =
  | 'alley_normal_wall'
  | 'lin_house_altar'
  | 'paper_shop_dual'
  | 'mystery_house_monk'
  | 'graveyard_lanterns'
  | 'temple_censer'
  | 'temple_well'
  | 'apothecary'
  | 'school_classroom'
  | 'pier_boat';

export function canUsePuzzleVision(id: PaperBridePuzzleId) {
  return id !== 'apothecary' && id !== 'temple_well';
}

// Restore permanent quest objects only. Their hotbar counterparts are separate consumables.
export function repairQuestItems(inventoryIds: string[], solvedPuzzles: string[]): string[] {
  const items = new Set(['item_oil_lamp', ...inventoryIds]);
  const solved = new Set(solvedPuzzles);
  if (solved.has('temple_well')) items.add('item_zhenxin_key');
  if (solved.has('graveyard_lanterns') || items.has('item_zhenxin_key')) items.add('item_soul_bell');
  if (solved.has('mystery_house_monk') || items.has('item_zhijing_notes') || items.has('item_soul_bell')) {
    for (const item of ['item_annotated_sutra', 'item_zhijing_notes', 'item_temple_seal_map', 'item_incense_stub', 'item_rusty_iron_key']) items.add(item);
  }
  if (solved.has('paper_shop_dual') || items.has('item_rusty_iron_key')) {
    items.add('item_rusty_iron_key');
    items.add('item_cinnabar_talisman');
    items.add('item_wish_ledger_page');
  }
  if (solved.has('lin_house_altar')) items.add('item_cracked_tablet');
  if (solved.has('alley_normal_wall')) items.add('item_wish_ledger_page');
  return [...items];
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'key' | 'clue';
  shortLabel: string;
  description: string;
  iconGlyph: string;
  /** Optional hidden detail revealed when inspected or under Spirit Vision */
  spiritNote?: string;
}

export const ITEM_CATALOG: Record<string, InventoryItem> = {
  item_oil_lamp: {
    id: 'item_oil_lamp',
    name: '老式黄铜油灯',
    category: 'key',
    shortLabel: '油灯',
    description:
      '林家祖传防风油灯，灯芯浸过陈年松脂。斜照砖墙可令阴刻浮雕显影，亦是黑猫灵视中维系阳火之器。',
    iconGlyph: '灯',
  },
  item_wish_ledger_page: {
    id: 'item_wish_ledger_page',
    name: '镇民许愿名册残页',
    category: 'clue',
    shortLabel: '名册',
    description:
      '从小巷法线暗墙取出的泛黄宣纸残页。页角绘着五方红线阵序“乾→离→震→坎→坤”，并盖有林氏与纸扎铺旧印。',
    iconGlyph: '册',
    spiritNote: '红线阵序：乾(天) → 离(火) → 震(雷) → 坎(水) → 坤(地)。',
  },
  item_cracked_tablet: {
    id: 'item_cracked_tablet',
    name: '裂纹牌位',
    category: 'clue',
    shortLabel: '牌位',
    description:
      '从林家老宅供桌暗格中取出的枣木旧牌位，木身一道竖裂，背面似有极浅刻痕。',
    iconGlyph: '牌',
    spiritNote: '【灵视所见】牌位背面竟以朱砂深深刻着三个字：“林小盏”。',
  },
  item_rusty_iron_key: {
    id: 'item_rusty_iron_key',
    name: '生锈铁钥匙',
    category: 'key',
    shortLabel: '铁钥',
    description:
      '纸扎铺工作台暗匣中弹出的沉重铁钥匙，齿纹粗钝，正合古镇学校围墙尽头那扇封锁铁门的旧挂锁。',
    iconGlyph: '钥',
  },
  item_cinnabar_talisman: {
    id: 'item_cinnabar_talisman',
    name: '朱砂黄符',
    category: 'key',
    shortLabel: '黄符',
    description:
      '以朱砂木印盖就的镇煞黄纸符，纸角仍带淡淡松烟香气，可贴镇阴井血封。',
    iconGlyph: '符',
  },
  item_annotated_sutra: {
    id: 'item_annotated_sutra',
    name: '带批注的残破佛经',
    category: 'clue',
    shortLabel: '佛经',
    description:
      '智净法师藏于神秘老宅的民国线装经卷，眉批朱笔力透纸背：“极乐在心，非是困人于雾，它听岔了……”',
    iconGlyph: '经',
  },
  item_zhijing_notes: {
    id: 'item_zhijing_notes',
    name: '智净忏悔手记',
    category: 'clue',
    shortLabel: '手记',
    description:
      '记录着当年乱葬岗四块无名木牌的来历，以及古刹三道血封的镇压之法。',
    iconGlyph: '记',
  },
  item_temple_seal_map: {
    id: 'item_temple_seal_map',
    name: '古寺破封图',
    category: 'clue',
    shortLabel: '封图',
    description:
      '绘有古寺内院青铜香炉与后院古井方位图，注明：以残香引烟现三篆，再以黄符与铜铃破井中血封。',
    iconGlyph: '图',
  },
  item_incense_stub: {
    id: 'item_incense_stub',
    name: '残香',
    category: 'key',
    shortLabel: '残香',
    description:
      '半截未燃尽的古寺降真沉香，燃于内院青铜大香炉中可引出灵视红烟，现出古篆破封诀。',
    iconGlyph: '香',
  },
  item_soul_bell: {
    id: 'item_soul_bell',
    name: '镇魂铜铃',
    category: 'key',
    shortLabel: '铜铃',
    description:
      '从荒山乱葬岗无名碑石盒中取出的古铜摇铃，铃声清越，专克阴井黑雾与湿发怨气。',
    iconGlyph: '铃',
  },
  item_zhenxin_key: {
    id: 'item_zhenxin_key',
    name: '镇心佛钥',
    category: 'key',
    shortLabel: '佛钥',
    description:
      '破除古井血封后显化的金铜法钥，大雄宝殿巍峨殿门已随之轰然洞开。',
    iconGlyph: '佛',
  },
};

export interface HotspotDefinition {
  id: string;
  zoneId: ZoneId;
  label: string;
  sublabel: string;
  kind: 'warmth' | 'puzzle_gate' | 'npc' | 'inspect' | 'iron_gate' | 'mahavira_gate' | 'boss_altar';
  x: number;
  y: number;
  z: number;
  interactRadius: number;
  requiredAct?: number;
  requiredItems?: string[];
  requiredBloodSeals?: number;
  requiresTempleCenser?: boolean;
  warmthMemoryId?: string;
  npcId?: string;
  paperBridePuzzleId?: PaperBridePuzzleId;
  lockedDialogue?: {
    speaker: string;
    text: string;
    catWarning: string;
  };
  surfaceDialogue?: {
    speaker: string;
    text: string;
  };
  spiritDialogue?: {
    speaker: string;
    text: string;
  };
}

export const SCENE_HOTSPOTS: HotspotDefinition[] = [
  // ============ ⑨ 入镇牌坊 ============
  {
    id: 'archway_warmth_stele',
    zoneId: 'zone_9_archway',
    label: '民国廿一年修路功德残碑',
    sublabel: '过去烟火 [1/10] · 随时可查',
    kind: 'warmth',
    x: -4.2,
    y: 1.4,
    z: -2.2,
    interactRadius: 2.4,
    warmthMemoryId: 'warmth_01_road_stele',
  },
  {
    id: 'archway_checkin_board',
    zoneId: 'zone_9_archway',
    label: '失灵的“网红打卡牌”',
    sublabel: '异样物件',
    kind: 'inspect',
    x: 4.4,
    y: 1.6,
    z: -2.1,
    interactRadius: 2.3,
    surfaceDialogue: {
      speaker: '林小盏',
      text: '牌坊旁立着一块霓虹灯管早已接触不良的景区打卡牌，歪斜地亮着“极乐灵佛镇 · 许愿必灵”。二维码早被雨雪泡烂。',
    },
    spiritDialogue: {
      speaker: '林小盏（灵视所见）',
      text: '霓虹灯箱背面竟密密麻麻涂满干涸朱砂：“入此坊者，只记生辰，不计归期。”',
    },
  },

  // ============ ① 主要大街 & 小巷 ============
  {
    id: 'street_warmth_chalkboard',
    zoneId: 'zone_1_street',
    label: '赵师傅的赊账粉笔板',
    sublabel: '过去烟火 [2/10] · 随时可查',
    kind: 'warmth',
    x: -2.6,
    y: 1.5,
    z: -2.6,
    interactRadius: 2.2,
    warmthMemoryId: 'warmth_02_noodle_chalkboard',
  },
  {
    id: 'street_warmth_herb_prescriptions',
    zoneId: 'zone_1_street',
    label: '孙大夫的赠药旧方笺',
    sublabel: '过去烟火 [3/10] · 随时可查',
    kind: 'warmth',
    x: -9.8,
    y: 1.3,
    z: -2.4,
    interactRadius: 2.3,
    warmthMemoryId: 'warmth_03_herb_prescriptions',
  },
  {
    id: 'street_apothecary_door',
    zoneId: 'zone_1_street',
    label: '百草堂 · 内堂药柜',
    sublabel: '法器支线 · 孙大夫的旧方',
    kind: 'puzzle_gate',
    x: -8.45, y: 1.55, z: -1.65, interactRadius: 2.4,
    paperBridePuzzleId: 'apothecary',
    lockedDialogue: {
      speaker: '林小盏', text: '木柜上每只铜环都磨亮了，不知哪几味药能配成一方。',
      catWarning: '黑猫扒了扒门边的旧方笺，又望向孙大夫。',
    },
  },
  {
    id: 'street_npc_sun_doctor',
    zoneId: 'zone_1_street',
    label: '孙大夫（百草堂）',
    sublabel: '三态镇民 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_sun_doctor',
    x: -6.8,
    y: 1.5,
    z: -1.5,
    interactRadius: 2.3,
  },
  {
    id: 'street_npc_zhao_noodle',
    zoneId: 'zone_1_street',
    label: '赵师傅（茶面摊）',
    sublabel: '三态镇民 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_zhao_noodle',
    x: -1.4,
    y: 1.5,
    z: -1.5,
    interactRadius: 2.2,
  },
  {
    id: 'street_npc_geng_watchman',
    zoneId: 'zone_1_street',
    label: '老耿（巡夜更夫）',
    sublabel: '三态镇民 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_geng_watchman',
    x: 4.9,
    y: 1.5,
    z: -1.6,
    interactRadius: 2.2,
  },
  {
    id: 'street_alley_wall',
    zoneId: 'zone_1_street',
    label: '小巷法线暗墙',
    sublabel: '第 1 幕 · 油灯斜照解谜',
    kind: 'puzzle_gate',
    x: 3.1,
    y: 1.7,
    z: -3.2,
    interactRadius: 2.5,
    requiredAct: 1,
    requiredItems: [],
    paperBridePuzzleId: 'alley_normal_wall',
  },
  {
    id: 'street_vending_machine',
    zoneId: 'zone_1_street',
    label: '红色老式自动贩卖机',
    sublabel: '异样物件',
    kind: 'inspect',
    x: 7.4,
    y: 1.6,
    z: -2.5,
    interactRadius: 2.1,
    surfaceDialogue: {
      speaker: '林小盏',
      text: '古色古香的青砖街边突兀立着一台漆皮斑驳的红色贩卖机，灯箱嗡嗡作响，橱窗里只摆着一排没有商标的暗红瓶装饮料。',
    },
    spiritDialogue: {
      speaker: '林小盏（灵视所见）',
      text: '玻璃倒映出的根本不是街景，而是叠得满满当当的红纸人！出货口缓缓渗出湿冷的朱砂香灰。',
    },
  },
  {
    id: 'street_back_alley_door',
    zoneId: 'zone_1_street',
    label: '东街暗巷偏门',
    sublabel: '民俗门扉 · 名册与牌位',
    kind: 'puzzle_gate',
    x: 10.6,
    y: 1.8,
    z: -2.6,
    interactRadius: 2.5,
    requiredAct: 2,
    requiredItems: ['item_wish_ledger_page', 'item_cracked_tablet'],
    paperBridePuzzleId: 'paper_shop_dual',
    lockedDialogue: {
      speaker: '林小盏',
      text: '厚重木门从内反闩，门缝贴满旧符。毫无凭据时贸然撞门无异打草惊蛇——先去小巷法线暗墙用油灯细查端倪吧。',
      catWarning: '【黑猫预警】黑猫弓背炸毛，低嘶着拦在门阶前（先查小巷暗墙，再去⑤林家老宅取裂纹牌位）。',
    },
  },

  // ============ ⑤ 林家老宅 ============
  {
    id: 'lin_house_warmth_shoes',
    zoneId: 'zone_5_lin_house',
    label: '未缝完的红布虎头鞋',
    sublabel: '过去烟火 [4/10] · 随时可查',
    kind: 'warmth',
    x: 3.4,
    y: 1.2,
    z: -1.4,
    interactRadius: 2.3,
    warmthMemoryId: 'warmth_04_tiger_shoes',
  },
  {
    id: 'lin_house_main_door',
    zoneId: 'zone_5_lin_house',
    label: '林家老宅·正堂供桌',
    sublabel: '第 2 幕 A · 牌位排序特写',
    kind: 'puzzle_gate',
    x: 0.0,
    y: 1.9,
    z: -2.4,
    interactRadius: 2.8,
    requiredAct: 2,
    requiredItems: ['item_wish_ledger_page'],
    paperBridePuzzleId: 'lin_house_altar',
    lockedDialogue: {
      speaker: '林小盏',
      text: '祖宅红木大门虚掩着却透出刺骨寒气，门廊红白灯笼无风自晃。我还没弄清镇上名册的来龙去脉，此刻踏入正堂太过贸然。',
      catWarning: '【黑猫预警】黑猫紧贴石狮底座，尾毛竖直发出警惕低鸣（需推进至第 2 幕并持有【镇民许愿名册残页】）。',
    },
  },
  {
    id: 'lin_house_stone_lion',
    zoneId: 'zone_5_lin_house',
    label: '门前风化石狮子',
    sublabel: '宅邸旧物',
    kind: 'inspect',
    x: -3.2,
    y: 1.3,
    z: -1.4,
    interactRadius: 2.2,
    surfaceDialogue: {
      speaker: '林小盏',
      text: '石狮子颈下系着褪色的红布条，石爪早被几代人摸得发亮。小时候我常躲在狮座后头数灯笼。',
    },
    spiritDialogue: {
      speaker: '林小盏（灵视所见）',
      text: '两尊石狮的眼眶里竟塞着干涸的红纸团，嘴里衔着的石珠渗出暗红水渍。',
    },
  },

  // ============ ⑥ 纸扎铺（青雾水巷桥头） ============
  {
    id: 'paper_shop_warmth_ledger',
    zoneId: 'zone_6_paper_shop',
    label: '孙掌柜的义扎账本',
    sublabel: '过去烟火 [5/10] · 随时可查',
    kind: 'warmth',
    x: -5.4,
    y: 1.5,
    z: -1.8,
    interactRadius: 2.3,
    warmthMemoryId: 'warmth_05_paper_ledger',
  },
  {
    id: 'paper_shop_npc_sun',
    zoneId: 'zone_6_paper_shop',
    label: '孙掌柜（往生纸扎铺）',
    sublabel: '三态镇民 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_sun_paper',
    x: 4.5,
    y: 1.5,
    z: -1.3,
    interactRadius: 2.4,
  },
  {
    id: 'canal_paper_shop_door',
    zoneId: 'zone_6_paper_shop',
    label: '往生纸扎铺·柜台与工作台',
    sublabel: '第 2 幕 B · 辨伪与红线阵',
    kind: 'puzzle_gate',
    x: 7.4,
    y: 1.8,
    z: -2.4,
    interactRadius: 2.6,
    requiredAct: 2,
    requiredItems: ['item_wish_ledger_page', 'item_cracked_tablet'],
    paperBridePuzzleId: 'paper_shop_dual',
    lockedDialogue: {
      speaker: '林小盏',
      text: '纸扎铺门口笑脸纸人直勾勾盯着桥头，铺门半掩却寒意逼人。没有名册上的凭据，进门恐难全身而退。',
      catWarning: '【黑猫预警】黑猫对着门口纸人龇牙低吼（需名册残页和⑤林家老宅的裂纹牌位）。',
    },
  },

  // ============ ③ 古镇学校 ============
  {
    id: 'school_warmth_notebook',
    zoneId: 'zone_3_school',
    label: '小梁的旧作文本与弹珠',
    sublabel: '过去烟火 [6/10] · 随时可查',
    kind: 'warmth',
    x: -4.2,
    y: 1.3,
    z: 1.0,
    interactRadius: 2.3,
    warmthMemoryId: 'warmth_06_liang_notebook',
  },
  {
    id: 'school_npc_shen_liang',
    zoneId: 'zone_3_school',
    label: '沈先生 & 同窗小梁',
    sublabel: '三态师生 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_shen_liang_school',
    x: 3.8,
    y: 1.5,
    z: -1.4,
    interactRadius: 2.5,
  },
  {
    id: 'school_locked_iron_gate',
    zoneId: 'zone_3_school',
    label: '围墙尽头·封锁铁门',
    sublabel: '通往西北神秘老宅',
    kind: 'iron_gate',
    x: -10.2,
    y: 1.6,
    z: 0.4,
    interactRadius: 2.6,
    requiredAct: 3,
    requiredItems: ['item_rusty_iron_key'],
    lockedDialogue: {
      speaker: '林小盏',
      text: '学校操场西头围墙嵌着一扇沉重的锈蚀铁门，粗铁链上挂着一把老式铜铁大锁，门后荒藤丛生，隐约露出二层旧宅飞檐。',
      catWarning: '【黑猫预警】铁门锁孔生满铁锈，须先在纸扎铺寻得【生锈铁钥匙】（第 3 幕）方可开启。',
    },
  },
  {
    id: 'school_corridor_door',
    zoneId: 'zone_3_school',
    label: '教学楼·绿灯走廊入口',
    sublabel: '法器支线 · 迟到的放学铃',
    kind: 'puzzle_gate',
    paperBridePuzzleId: 'school_classroom',
    lockedDialogue: {
      speaker: '林小盏', text: '绿色应急灯滋滋闪动，空荡荡的课桌间滚出一颗弹珠。',
      catWarning: '黑猫追着弹珠跑向操场。找到小梁的作文本，或等第三幕再来。',
    },
    x: 0.2,
    y: 1.8,
    z: -2.4,
    interactRadius: 2.3,
    surfaceDialogue: {
      speaker: '林小盏',
      text: '教学楼走廊顶上的绿色应急灯滋滋闪动，空荡荡的木课桌整齐排着，黑板上还留着民国年间的粉笔字迹。',
    },
    spiritDialogue: {
      speaker: '林小盏（灵视所见）',
      text: '绿光下每张课桌前都坐着半透明的童子轮廓，齐齐转头望向操场西侧那扇封锁铁门。',
    },
  },

  // ============ ④ 神秘老宅 ============
  {
    id: 'mystery_warmth_copybook',
    zoneId: 'zone_4_mystery_house',
    label: '智净法师的识字描红本与双茶盏',
    sublabel: '过去烟火 [7/10] · 随时可查',
    kind: 'warmth',
    x: 4.2,
    y: 1.5,
    z: -1.8,
    interactRadius: 2.4,
    warmthMemoryId: 'warmth_07_zhijing_copybook',
  },
  {
    id: 'mystery_house_study',
    zoneId: 'zone_4_mystery_house',
    label: '二层老宅·和尚暗格书案',
    sublabel: '第 3 幕 · 残经拼图与佛匣锁',
    kind: 'puzzle_gate',
    x: -1.5,
    y: 1.8,
    z: -2.4,
    interactRadius: 2.8,
    requiredAct: 3,
    requiredItems: ['item_rusty_iron_key'],
    paperBridePuzzleId: 'mystery_house_monk',
    lockedDialogue: {
      speaker: '林小盏',
      text: '枯藤几乎封死门厅，内室阴暗潮湿，须先取得关键信物方可深入探查。',
      catWarning: '【黑猫预警】黑猫轻踩枯叶，注视着门厅深处的旧书案。',
    },
  },

  // ============ ⑦ 码头渡口 ============
  {
    id: 'pier_warmth_letter',
    zoneId: 'zone_7_pier',
    label: '老蒋未寄出的家书',
    sublabel: '过去烟火 [8/10] · 随时可查',
    kind: 'warmth',
    x: 6.2,
    y: 1.2,
    z: 1.6,
    interactRadius: 2.5,
    warmthMemoryId: 'warmth_08_jiang_letter',
  },
  {
    id: 'pier_laojiang_npc',
    zoneId: 'zone_7_pier',
    label: '船夫老蒋',
    sublabel: '三态镇民 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_jiang_boatman',
    x: 2.4,
    y: 1.5,
    z: 0.4,
    interactRadius: 2.5,
  },
  {
    id: 'pier_ticket_booth',
    zoneId: 'zone_7_pier',
    label: '昏黄旧售票亭',
    sublabel: '法器支线 · 未寄出的家书',
    kind: 'puzzle_gate',
    paperBridePuzzleId: 'pier_boat',
    lockedDialogue: {
      speaker: '林小盏', text: '柜台压着半张旧票，船夫好像在等谁。',
      catWarning: '第二幕起，找老蒋说说话，再查看码头上那封未寄出的家书。',
    },
    x: -4.6,
    y: 1.6,
    z: -2.2,
    interactRadius: 2.4,
    surfaceDialogue: {
      speaker: '林小盏',
      text: '木窗后亮着一盏发黄的钨丝灯泡，票价牌上写着“灵佛渡口 → 县城，铜元二枚”，停在民国廿六年的发船时刻表。',
    },
    spiritDialogue: {
      speaker: '林小盏（灵视所见）',
      text: '窗口内堆满厚厚的冥币船票，每一张的终点站都用朱笔改写成了“极乐”。',
    },
  },

  // ============ ⑧ 荒山乱葬岗 ============
  {
    id: 'graveyard_warmth_tablets',
    zoneId: 'zone_8_graveyard',
    label: '几十块手削无名木牌',
    sublabel: '过去烟火 [9/10] · 随时可查',
    kind: 'warmth',
    x: -5.2,
    y: 1.5,
    z: -1.8,
    interactRadius: 2.4,
    warmthMemoryId: 'warmth_09_grave_tablets',
  },
  {
    id: 'graveyard_nameless_tablets',
    zoneId: 'zone_8_graveyard',
    label: '无名木牌与四盏白灯笼',
    sublabel: '第 4 幕 A · 无名碑引灯阵',
    kind: 'puzzle_gate',
    x: 0.0,
    y: 1.8,
    z: -2.2,
    interactRadius: 2.7,
    requiredAct: 4,
    requiredItems: ['item_zhijing_notes'],
    paperBridePuzzleId: 'graveyard_lanterns',
    lockedDialogue: {
      speaker: '林小盏',
      text: '荒坡上立着四块手削无名木牌与四盏熄灭的白纸灯笼，寒风吹得纸穗猎猎作响。不知这些平民来历之前，不敢贸然点亮引魂灯。',
      catWarning: '【黑猫预警】黑猫毛发微竖，盯着雾中白灯笼（需第 4 幕且持有《智净忏悔手记》方可布灯阵）。',
    },
  },
  {
    id: 'graveyard_charnel_silhouette',
    zoneId: 'zone_8_graveyard',
    label: '雾中旧义庄残碑',
    sublabel: '荒郊勘察',
    kind: 'inspect',
    x: 6.4,
    y: 1.7,
    z: -2.6,
    interactRadius: 2.5,
    surfaceDialogue: {
      speaker: '林小盏',
      text: '浓雾深处隐约立着一座塌了半边飞檐的旧义庄，荒草没膝，所有石碑竟然都齐刷刷朝向镇北密宗古刹的方向。',
    },
    spiritDialogue: {
      speaker: '林小盏（灵视所见）',
      text: '丝丝缕缕惨白念气正从每座土坟中缓缓升腾，被镇北高空那座古刹源源不断吸走。',
    },
  },

  // ============ ② 古寺·密宗古刹 ============
  {
    id: 'temple_warmth_old_wishes',
    zoneId: 'zone_2_temple',
    label: '被香灰掩盖的朴素旧愿',
    sublabel: '过去烟火 [10/10] · 随时可查',
    kind: 'warmth',
    x: -7.8,
    y: 1.5,
    z: 2.0,
    interactRadius: 2.5,
    warmthMemoryId: 'warmth_10_temple_old_wishes',
  },
  {
    id: 'temple_npc_zhijing',
    zoneId: 'zone_2_temple',
    label: '智净法师（密宗古刹）',
    sublabel: '三态老僧 · 立绘对话',
    kind: 'npc',
    npcId: 'npc_zhijing_monk',
    x: -4.2,
    y: 1.6,
    z: -1.4,
    interactRadius: 2.6,
  },
  {
    id: 'temple_bronze_censer',
    zoneId: 'zone_2_temple',
    label: '内院中央·青铜大香炉',
    sublabel: '第 4 幕 B · 燃残香现古篆（无户外蒲团）',
    kind: 'puzzle_gate',
    x: 0.0,
    y: 2.1,
    z: -0.6,
    interactRadius: 2.8,
    requiredAct: 4,
    requiredItems: ['item_incense_stub'],
    paperBridePuzzleId: 'temple_censer',
    lockedDialogue: {
      speaker: '林小盏',
      text: '一人多高的青铜三足大香炉矗立在内院中央，室外并无蒲团。炉灰冰冷，没有特制的降真残香，无法引动香炉上的密宗古篆。',
      catWarning: '【黑猫预警】香炉暗藏灵视烟诀（需第 4 幕并持有【残香】方可点燃勘察）。',
    },
  },
  {
    id: 'temple_ancient_well',
    zoneId: 'zone_2_temple',
    label: '后院月洞门·渗雾古井',
    sublabel: '第 4 幕 B · 黄符铜铃破血封',
    kind: 'puzzle_gate',
    x: 8.4,
    y: 2.0,
    z: -2.4,
    interactRadius: 2.8,
    requiredAct: 4,
    requiredItems: ['item_cinnabar_talisman', 'item_soul_bell'],
    requiresTempleCenser: true,
    paperBridePuzzleId: 'temple_well',
    lockedDialogue: {
      speaker: '林小盏',
      text: '穿过月洞门后的荒祠古井正咕嘟嘟渗出冰冷黑雾，井壁缠满湿发。须先在内院青铜香炉燃起【残香】探明古篆，并备齐【朱砂黄符】与【镇魂铜铃】方可镇封！',
      catWarning: '【黑猫预警】黑猫骤然炸毛低吼，死死挡在古井石栏前（需先燃香炉残香 + 备齐黄符与镇魂铜铃）。',
    },
  },
  {
    id: 'temple_grand_hall_gate',
    zoneId: 'zone_2_temple',
    label: '正殿·大雄宝殿巍峨大门',
    sublabel: '第 5 幕终局 · 需【镇心佛钥】与血封 ≥ 2/3',
    kind: 'mahavira_gate',
    x: 0.0,
    y: 2.6,
    z: -5.4,
    interactRadius: 2.9,
    requiredItems: ['item_zhenxin_key', 'item_cracked_tablet', 'item_cinnabar_talisman'],
    requiredBloodSeals: 2,
    lockedDialogue: {
      speaker: '林小盏',
      text: '大雄宝殿巍峨朱红殿门紧闭，门内传来空洞宏大的千人低诵。须先破除两道古刹血封并取得【镇心佛钥】，方可推门直面极乐之梦的真核。',
      catWarning: '【黑猫预警】黑猫对着紧闭殿门压低身子低吼（需镇心佛钥、裂纹牌位、朱砂黄符与两道血封）。',
    },
  },

  // ============ 殿 大雄宝殿（第 5 幕终局室内空间） ============
  {
    id: 'mahavira_altar_trigger',
    zoneId: 'zone_2_mahavira_hall',
    label: '巨型金佛莲台 · 佛前供案',
    sublabel: '靠近直面“极乐假佛”',
    kind: 'boss_altar',
    x: 0.0,
    y: 1.9,
    z: -1.8,
    interactRadius: 3.1,
  },
];

export interface GateCheckContext {
  currentAct: number;
  inventoryIds: string[];
  schoolIronGateUnlocked: boolean;
  templeCenserLit: boolean;
  bloodSeals?: number;
  collectedWarmthIds?: string[];
  seenNpcStages?: Record<string, number[]>;
  claimedChoiceKeys?: string[];
}

export function evaluateHotspotGate(
  hotspot: HotspotDefinition,
  ctx: GateCheckContext
): GateStatus {
  if (hotspot.kind === 'warmth') {
    return 'WARMTH_MEMORY';
  }
  if (hotspot.kind === 'npc' && hotspot.npcId) {
    return 'NPC_DIALOGUE';
  }
  if (hotspot.kind === 'boss_altar') {
    return 'BOSS_ALTAR_TRIGGER';
  }
  if (hotspot.kind === 'npc' || hotspot.kind === 'inspect') {
    return 'DIALOGUE_ONLY';
  }

  switch (hotspot.paperBridePuzzleId) {
    case 'apothecary':
      return ctx.collectedWarmthIds?.includes('warmth_03_herb_prescriptions') || ctx.seenNpcStages?.npc_sun_doctor?.length
        ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
    case 'school_classroom':
      return ctx.currentAct >= 3 || ctx.collectedWarmthIds?.includes('warmth_06_liang_notebook')
        ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
    case 'pier_boat':
      return ctx.currentAct >= 2 && ctx.collectedWarmthIds?.includes('warmth_08_jiang_letter') &&
        ctx.claimedChoiceKeys?.includes('pier_spoke_after_act2')
        ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
  }

  const reqAct = hotspot.requiredAct ?? 0;
  const reqItems = hotspot.requiredItems ?? [];
  const reqSeals = hotspot.requiredBloodSeals ?? 0;
  const actMet = ctx.currentAct >= reqAct;
  const itemsMet = reqItems.every((id) => ctx.inventoryIds.includes(id));
  const sealsMet = (ctx.bloodSeals ?? 0) >= reqSeals;

  if (hotspot.kind === 'mahavira_gate') {
    if (itemsMet && sealsMet) {
      return 'MAHAVIRA_HALL_ENTER';
    }
    return 'SURFACE_LOCKED';
  }

  if (hotspot.kind === 'iron_gate') {
    if (ctx.schoolIronGateUnlocked) {
      return 'IRON_GATE_UNLOCK';
    }
    if (actMet && itemsMet) {
      return 'IRON_GATE_UNLOCK';
    }
    return 'SURFACE_LOCKED';
  }

  if (hotspot.requiresTempleCenser && !ctx.templeCenserLit) {
    return 'SURFACE_LOCKED';
  }

  if (actMet && itemsMet && sealsMet) {
    return 'UNLOCKED_INTERACTIVE';
  }
  return 'SURFACE_LOCKED';
}
