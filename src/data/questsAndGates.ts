import { ZoneId } from './worldMap';

export type GateStatus =
  | 'SURFACE_LOCKED' | 'UNLOCKED_INTERACTIVE' | 'WARMTH_MEMORY' | 'NPC_DIALOGUE'
  | 'DIALOGUE_ONLY' | 'IRON_GATE_UNLOCK' | 'MAHAVIRA_HALL_ENTER' | 'BOSS_ALTAR_TRIGGER';

export type PaperBridePuzzleId =
  | 'alley_normal_wall' | 'lin_house_altar' | 'paper_shop_dual' | 'mystery_house_monk'
  | 'graveyard_lanterns' | 'temple_censer' | 'temple_well' | 'apothecary' | 'school_classroom' | 'pier_boat';

export function canUsePuzzleVision(id: PaperBridePuzzleId) {
  return id !== 'apothecary' && id !== 'temple_well';
}

export function repairQuestItems(inventoryIds: string[], solvedPuzzles: string[]): string[] {
  const items = new Set(['item_oil_lamp', ...inventoryIds]);
  const solved = new Set(solvedPuzzles);
  if (solved.has('temple_well')) items.add('item_zhenxin_key');
  if (solved.has('graveyard_lanterns') || items.has('item_zhenxin_key')) items.add('item_soul_bell');
  if (solved.has('mystery_house_monk') || items.has('item_zhijing_notes') || items.has('item_soul_bell')) {
    for (const item of ['item_annotated_sutra', 'item_zhijing_notes', 'item_temple_seal_map', 'item_incense_stub', 'item_rusty_iron_key']) items.add(item);
  }
  if (solved.has('paper_shop_dual') || items.has('item_rusty_iron_key')) {
    items.add('item_rusty_iron_key'); items.add('item_cinnabar_talisman'); items.add('item_wish_ledger_page');
  }
  if (solved.has('lin_house_altar')) items.add('item_cracked_tablet');
  if (solved.has('alley_normal_wall')) items.add('item_wish_ledger_page');
  return [...items];
}

export interface InventoryItem {
  id: string; name: string; category: 'key' | 'clue'; shortLabel: string; description: string; iconGlyph: string; spiritNote?: string;
}

const mkItem = (id: string, name: string, category: 'key' | 'clue', shortLabel: string, iconGlyph: string, description: string, spiritNote?: string): [string, InventoryItem] =>
  [id, { id, name, category, shortLabel, iconGlyph, description, ...(spiritNote ? { spiritNote } : {}) }];

export const ITEM_CATALOG: Record<string, InventoryItem> = Object.fromEntries([
  mkItem('item_oil_lamp', '老式黄铜油灯', 'key', '油灯', '灯', '林家祖传防风油灯，灯芯浸过陈年松脂。斜照砖墙可令阴刻浮雕显影，亦是黑猫灵视中维系阳火之器。'),
  mkItem('item_wish_ledger_page', '镇民许愿名册残页', 'clue', '名册', '册', '从小巷法线暗墙取出的泛黄宣纸残页。页角绘着五方红线阵序“乾→离→震→坎→坤”，并盖有林氏与纸扎铺旧印。', '红线阵序：乾(天) → 离(火) → 震(雷) → 坎(水) → 坤(地)。'),
  mkItem('item_cracked_tablet', '裂纹牌位', 'clue', '牌位', '牌', '从林家老宅供桌暗格中取出的枣木旧牌位，木身一道竖裂，背面似有极浅刻痕。', '【灵视所见】牌位背面竟以朱砂深深刻着三个字：“林小盏”。'),
  mkItem('item_rusty_iron_key', '生锈铁钥匙', 'key', '铁钥', '钥', '纸扎铺工作台暗匣中弹出的沉重铁钥匙，齿纹粗钝，正合古镇学校围墙尽头那扇封锁铁门的旧挂锁。'),
  mkItem('item_cinnabar_talisman', '朱砂黄符', 'key', '黄符', '符', '以朱砂木印盖就的镇煞黄纸符，纸角仍带淡淡松烟香气，可贴镇阴井血封。'),
  mkItem('item_annotated_sutra', '带批注的残破佛经', 'clue', '佛经', '经', '智净法师藏于神秘老宅的民国线装经卷，眉批朱笔力透纸背：“极乐在心，非是困人于雾，它听岔了……”'),
  mkItem('item_zhijing_notes', '智净忏悔手记', 'clue', '手记', '记', '记录着当年乱葬岗四块无名木牌的来历，以及古刹三道血封的镇压之法。'),
  mkItem('item_temple_seal_map', '古寺破封图', 'clue', '封图', '图', '绘有古寺内院青铜香炉与后院古井方位图，注明：以残香引烟现三篆，再以黄符与铜铃破井中血封。'),
  mkItem('item_incense_stub', '残香', 'key', '残香', '香', '半截未燃尽的古寺降真沉香，燃于内院青铜大香炉中可引出灵视红烟，现出古篆破封诀。'),
  mkItem('item_soul_bell', '镇魂铜铃', 'key', '铜铃', '铃', '从荒山乱葬岗无名碑石盒中取出的古铜摇铃，铃声清越，专克阴井黑雾与湿发怨气。'),
  mkItem('item_zhenxin_key', '镇心佛钥', 'key', '佛钥', '佛', '破除古井血封后显化的金铜法钥，大雄宝殿巍峨殿门已随之轰然洞开。'),
]);

export interface HotspotDefinition {
  id: string; zoneId: ZoneId; label: string; sublabel: string;
  kind: 'warmth' | 'puzzle_gate' | 'npc' | 'inspect' | 'iron_gate' | 'mahavira_gate' | 'boss_altar';
  x: number; y: number; z: number; interactRadius: number;
  requiredAct?: number; requiredItems?: string[]; requiredBloodSeals?: number; requiresTempleCenser?: boolean;
  warmthMemoryId?: string; npcId?: string; paperBridePuzzleId?: PaperBridePuzzleId;
  lockedDialogue?: { speaker: string; text: string; catWarning: string };
  surfaceDialogue?: { speaker: string; text: string };
  spiritDialogue?: { speaker: string; text: string };
}

const hs = (
  id: string, zoneId: ZoneId, kind: HotspotDefinition['kind'], label: string, sublabel: string,
  pos: [number, number, number, number], extra: Partial<HotspotDefinition> = {}
): HotspotDefinition => ({ id, zoneId, kind, label, sublabel, x: pos[0], y: pos[1], z: pos[2], interactRadius: pos[3], ...extra });

const dlg = (text: string, speaker = '林小盏') => ({ speaker, text });
const lock = (text: string, catWarning: string, speaker = '林小盏') => ({ speaker, text, catWarning });

export const SCENE_HOTSPOTS: HotspotDefinition[] = [
  // ⑨ 入镇牌坊
  hs('archway_warmth_stele', 'zone_9_archway', 'warmth', '民国廿一年修路功德残碑', '过去烟火 [1/10] · 随时可查', [-4.2, 1.4, -2.2, 2.4], { warmthMemoryId: 'warmth_01_road_stele' }),
  hs('archway_checkin_board', 'zone_9_archway', 'inspect', '失灵的“网红打卡牌”', '异样物件', [4.4, 1.6, -2.1, 2.3], {
    surfaceDialogue: dlg('牌坊旁立着一块霓虹灯管早已接触不良的景区打卡牌，歪斜地亮着“极乐灵佛镇 · 许愿必灵”。二维码早被雨雪泡烂。'),
    spiritDialogue: dlg('霓虹灯箱背面竟密密麻麻涂满干涸朱砂：“入此坊者，只记生辰，不计归期。”', '林小盏（灵视所见）'),
  }),
  // ① 主要大街 & 小巷
  hs('street_warmth_chalkboard', 'zone_1_street', 'warmth', '赵师傅的赊账粉笔板', '过去烟火 [2/10] · 随时可查', [-2.6, 1.5, -2.6, 2.2], { warmthMemoryId: 'warmth_02_noodle_chalkboard' }),
  hs('street_warmth_herb_prescriptions', 'zone_1_street', 'warmth', '孙大夫的赠药旧方笺', '过去烟火 [3/10] · 随时可查', [-9.8, 1.3, -2.4, 2.3], { warmthMemoryId: 'warmth_03_herb_prescriptions' }),
  hs('street_apothecary_door', 'zone_1_street', 'puzzle_gate', '百草堂 · 内堂药柜', '法器支线 · 孙大夫的旧方', [-8.45, 1.55, -1.65, 2.4], {
    paperBridePuzzleId: 'apothecary', lockedDialogue: lock('木柜上每只铜环都磨亮了，不知哪几味药能配成一方。', '黑猫扒了扒门边的旧方笺，又望向孙大夫。'),
  }),
  hs('street_npc_sun_doctor', 'zone_1_street', 'npc', '孙大夫（百草堂）', '三态镇民 · 立绘对话', [-6.8, 1.5, -1.5, 2.3], { npcId: 'npc_sun_doctor' }),
  hs('street_npc_zhao_noodle', 'zone_1_street', 'npc', '赵师傅（茶面摊）', '三态镇民 · 立绘对话', [-1.4, 1.5, -1.5, 2.2], { npcId: 'npc_zhao_noodle' }),
  hs('street_npc_geng_watchman', 'zone_1_street', 'npc', '老耿（巡夜更夫）', '三态镇民 · 立绘对话', [4.9, 1.5, -1.6, 2.2], { npcId: 'npc_geng_watchman' }),
  hs('street_alley_wall', 'zone_1_street', 'puzzle_gate', '小巷法线暗墙', '第 1 幕 · 油灯斜照解谜', [3.1, 1.7, -3.2, 2.5], { requiredAct: 1, requiredItems: [], paperBridePuzzleId: 'alley_normal_wall' }),
  hs('street_vending_machine', 'zone_1_street', 'inspect', '红色老式自动贩卖机', '异样物件', [7.4, 1.6, -2.5, 2.1], {
    surfaceDialogue: dlg('古色古香的青砖街边突兀立着一台漆皮斑驳的红色贩卖机，灯箱嗡嗡作响，橱窗里只摆着一排没有商标的暗红瓶装饮料。'),
    spiritDialogue: dlg('玻璃倒映出的根本不是街景，而是叠得满满当当的红纸人！出货口缓缓渗出湿冷的朱砂香灰。', '林小盏（灵视所见）'),
  }),
  hs('street_back_alley_door', 'zone_1_street', 'puzzle_gate', '东街暗巷偏门', '民俗门扉 · 名册与牌位', [10.6, 1.8, -2.6, 2.5], {
    requiredAct: 2, requiredItems: ['item_wish_ledger_page', 'item_cracked_tablet'], paperBridePuzzleId: 'paper_shop_dual',
    lockedDialogue: lock('厚重木门从内反闩，门缝贴满旧符。毫无凭据时贸然撞门无异打草惊蛇——先去小巷法线暗墙用油灯细查端倪吧。', '【黑猫预警】黑猫弓背炸毛，低嘶着拦在门阶前（先查小巷暗墙，再去⑤林家老宅取裂纹牌位）。'),
  }),
  // ⑤ 林家老宅
  hs('lin_house_warmth_shoes', 'zone_5_lin_house', 'warmth', '未缝完的红布虎头鞋', '过去烟火 [4/10] · 随时可查', [3.4, 1.2, -1.4, 2.3], { warmthMemoryId: 'warmth_04_tiger_shoes' }),
  hs('lin_house_main_door', 'zone_5_lin_house', 'puzzle_gate', '林家老宅·正堂供桌', '第 2 幕 A · 牌位排序特写', [0.0, 1.9, -2.4, 2.8], {
    requiredAct: 2, requiredItems: ['item_wish_ledger_page'], paperBridePuzzleId: 'lin_house_altar',
    lockedDialogue: lock('祖宅红木大门虚掩着却透出刺骨寒气，门廊红白灯笼无风自晃。我还没弄清镇上名册的来龙去脉，此刻踏入正堂太过贸然。', '【黑猫预警】黑猫紧贴石狮底座，尾毛竖直发出警惕低鸣（需推进至第 2 幕并持有【镇民许愿名册残页】）。'),
  }),
  hs('lin_house_stone_lion', 'zone_5_lin_house', 'inspect', '门前风化石狮子', '宅邸旧物', [-3.2, 1.3, -1.4, 2.2], {
    surfaceDialogue: dlg('石狮子颈下系着褪色的红布条，石爪早被几代人摸得发亮。小时候我常躲在狮座后头数灯笼。'),
    spiritDialogue: dlg('两尊石狮的眼眶里竟塞着干涸的红纸团，嘴里衔着的石珠渗出暗红水渍。', '林小盏（灵视所见）'),
  }),
  // ⑥ 纸扎铺
  hs('paper_shop_warmth_ledger', 'zone_6_paper_shop', 'warmth', '孙掌柜的义扎账本', '过去烟火 [5/10] · 随时可查', [-5.4, 1.5, -1.8, 2.3], { warmthMemoryId: 'warmth_05_paper_ledger' }),
  hs('paper_shop_npc_sun', 'zone_6_paper_shop', 'npc', '孙掌柜（往生纸扎铺）', '三态镇民 · 立绘对话', [4.5, 1.5, -1.3, 2.4], { npcId: 'npc_sun_paper' }),
  hs('canal_paper_shop_door', 'zone_6_paper_shop', 'puzzle_gate', '往生纸扎铺·柜台与工作台', '第 2 幕 B · 辨伪与红线阵', [7.4, 1.8, -2.4, 2.6], {
    requiredAct: 2, requiredItems: ['item_wish_ledger_page', 'item_cracked_tablet'], paperBridePuzzleId: 'paper_shop_dual',
    lockedDialogue: lock('纸扎铺门口笑脸纸人直勾勾盯着桥头，铺门半掩却寒意逼人。没有名册上的凭据，进门恐难全身而退。', '【黑猫预警】黑猫对着门口纸人龇牙低吼（需名册残页和⑤林家老宅的裂纹牌位）。'),
  }),
  // ③ 古镇学校
  hs('school_warmth_notebook', 'zone_3_school', 'warmth', '小梁的旧作文本与弹珠', '过去烟火 [6/10] · 随时可查', [-4.2, 1.3, 1.0, 2.3], { warmthMemoryId: 'warmth_06_liang_notebook' }),
  hs('school_npc_shen_liang', 'zone_3_school', 'npc', '沈先生 & 同窗小梁', '三态师生 · 立绘对话', [3.8, 1.5, -1.4, 2.5], { npcId: 'npc_shen_liang_school' }),
  hs('school_locked_iron_gate', 'zone_3_school', 'iron_gate', '围墙尽头·封锁铁门', '通往西北神秘老宅', [-10.2, 1.6, 0.4, 2.6], {
    requiredAct: 3, requiredItems: ['item_rusty_iron_key'],
    lockedDialogue: lock('学校操场西头围墙嵌着一扇沉重的锈蚀铁门，粗铁链上挂着一把老式铜铁大锁，门后荒藤丛生，隐约露出二层旧宅飞檐。', '【黑猫预警】铁门锁孔生满铁锈，须先在纸扎铺寻得【生锈铁钥匙】（第 3 幕）方可开启。'),
  }),
  hs('school_corridor_door', 'zone_3_school', 'puzzle_gate', '教学楼·绿灯走廊入口', '法器支线 · 迟到的放学铃', [0.2, 1.8, -2.4, 2.3], {
    paperBridePuzzleId: 'school_classroom',
    lockedDialogue: lock('绿色应急灯滋滋闪动，空荡荡的课桌间滚出一颗弹珠。', '黑猫追着弹珠跑向操场。找到小梁的作文本，或等第三幕再来。'),
    surfaceDialogue: dlg('教学楼走廊顶上的绿色应急灯滋滋闪动，空荡荡的木课桌整齐排着，黑板上还留着民国年间的粉笔字迹。'),
    spiritDialogue: dlg('绿光下每张课桌前都坐着半透明的童子轮廓，齐齐转头望向操场西侧那扇封锁铁门。', '林小盏（灵视所见）'),
  }),
  // ④ 神秘老宅
  hs('mystery_warmth_copybook', 'zone_4_mystery_house', 'warmth', '智净法师的识字描红本与双茶盏', '过去烟火 [7/10] · 随时可查', [4.2, 1.5, -1.8, 2.4], { warmthMemoryId: 'warmth_07_zhijing_copybook' }),
  hs('mystery_house_study', 'zone_4_mystery_house', 'puzzle_gate', '二层老宅·和尚暗格书案', '第 3 幕 · 残经拼图与佛匣锁', [-1.5, 1.8, -2.4, 2.8], {
    requiredAct: 3, requiredItems: ['item_rusty_iron_key'], paperBridePuzzleId: 'mystery_house_monk',
    lockedDialogue: lock('枯藤几乎封死门厅，内室阴暗潮湿，须先取得关键信物方可深入探查。', '【黑猫预警】黑猫轻踩枯叶，注视着门厅深处的旧书案。'),
  }),
  // ⑦ 码头渡口
  hs('pier_warmth_letter', 'zone_7_pier', 'warmth', '老蒋未寄出的家书', '过去烟火 [8/10] · 随时可查', [6.2, 1.2, 1.6, 2.5], { warmthMemoryId: 'warmth_08_jiang_letter' }),
  hs('pier_laojiang_npc', 'zone_7_pier', 'npc', '船夫老蒋', '三态镇民 · 立绘对话', [2.4, 1.5, 0.4, 2.5], { npcId: 'npc_jiang_boatman' }),
  hs('pier_ticket_booth', 'zone_7_pier', 'puzzle_gate', '昏黄旧售票亭', '法器支线 · 未寄出的家书', [-4.6, 1.6, -2.2, 2.4], {
    paperBridePuzzleId: 'pier_boat',
    lockedDialogue: lock('柜台压着半张旧票，船夫好像在等谁。', '第二幕起，找老蒋说说话，再查看码头上那封未寄出的家书。'),
    surfaceDialogue: dlg('木窗后亮着一盏发黄的钨丝灯泡，票价牌上写着“灵佛渡口 → 县城，铜元二枚”，停在民国廿六年的发船时刻表。'),
    spiritDialogue: dlg('窗口内堆满厚厚的冥币船票，每一张的终点站都用朱笔改写成了“极乐”。', '林小盏（灵视所见）'),
  }),
  // ⑧ 荒山乱葬岗
  hs('graveyard_warmth_tablets', 'zone_8_graveyard', 'warmth', '几十块手削无名木牌', '过去烟火 [9/10] · 随时可查', [-5.2, 1.5, -1.8, 2.4], { warmthMemoryId: 'warmth_09_grave_tablets' }),
  hs('graveyard_nameless_tablets', 'zone_8_graveyard', 'puzzle_gate', '无名木牌与四盏白灯笼', '第 4 幕 A · 无名碑引灯阵', [0.0, 1.8, -2.2, 2.7], {
    requiredAct: 4, requiredItems: ['item_zhijing_notes'], paperBridePuzzleId: 'graveyard_lanterns',
    lockedDialogue: lock('荒坡上立着四块手削无名木牌与四盏熄灭的白纸灯笼，寒风吹得纸穗猎猎作响。不知这些平民来历之前，不敢贸然点亮引魂灯。', '【黑猫预警】黑猫毛发微竖，盯着雾中白灯笼（需第 4 幕且持有《智净忏悔手记》方可布灯阵）。'),
  }),
  hs('graveyard_charnel_silhouette', 'zone_8_graveyard', 'inspect', '雾中旧义庄残碑', '荒郊勘察', [6.4, 1.7, -2.6, 2.5], {
    surfaceDialogue: dlg('浓雾深处隐约立着一座塌了半边飞檐的旧义庄，荒草没膝，所有石碑竟然都齐刷刷朝向镇北密宗古刹的方向。'),
    spiritDialogue: dlg('丝丝缕缕惨白念气正从每座土坟中缓缓升腾，被镇北高空那座古刹源源不断吸走。', '林小盏（灵视所见）'),
  }),
  // ② 古寺·密宗古刹
  hs('temple_warmth_old_wishes', 'zone_2_temple', 'warmth', '被香灰掩盖的朴素旧愿', '过去烟火 [10/10] · 随时可查', [-7.8, 1.5, 2.0, 2.5], { warmthMemoryId: 'warmth_10_temple_old_wishes' }),
  hs('temple_npc_zhijing', 'zone_2_temple', 'npc', '智净法师（密宗古刹）', '三态老僧 · 立绘对话', [-4.2, 1.6, -1.4, 2.6], { npcId: 'npc_zhijing_monk' }),
  hs('temple_bronze_censer', 'zone_2_temple', 'puzzle_gate', '内院中央·青铜大香炉', '第 4 幕 B · 燃残香现古篆（无户外蒲团）', [0.0, 2.1, -0.6, 2.8], {
    requiredAct: 4, requiredItems: ['item_incense_stub'], paperBridePuzzleId: 'temple_censer',
    lockedDialogue: lock('一人多高的青铜三足大香炉矗立在内院中央，室外并无蒲团。炉灰冰冷，没有特制的降真残香，无法引动香炉上的密宗古篆。', '【黑猫预警】香炉暗藏灵视烟诀（需第 4 幕并持有【残香】方可点燃勘察）。'),
  }),
  hs('temple_ancient_well', 'zone_2_temple', 'puzzle_gate', '后院月洞门·渗雾古井', '第 4 幕 B · 黄符铜铃破血封', [8.4, 2.0, -2.4, 2.8], {
    requiredAct: 4, requiredItems: ['item_cinnabar_talisman', 'item_soul_bell'], requiresTempleCenser: true, paperBridePuzzleId: 'temple_well',
    lockedDialogue: lock('穿过月洞门后的荒祠古井正咕嘟嘟渗出冰冷黑雾，井壁缠满湿发。须先在内院青铜香炉燃起【残香】探明古篆，并备齐【朱砂黄符】与【镇魂铜铃】方可镇封！', '【黑猫预警】黑猫骤然炸毛低吼，死死挡在古井石栏前（需先燃香炉残香 + 备齐黄符与镇魂铜铃）。'),
  }),
  hs('temple_grand_hall_gate', 'zone_2_temple', 'mahavira_gate', '正殿·大雄宝殿巍峨大门', '第 5 幕终局 · 需【镇心佛钥】与血封 ≥ 2/3', [0.0, 2.6, -5.4, 2.9], {
    requiredItems: ['item_zhenxin_key', 'item_cracked_tablet', 'item_cinnabar_talisman'], requiredBloodSeals: 2,
    lockedDialogue: lock('大雄宝殿巍峨朱红殿门紧闭，门内传来空洞宏大的千人低诵。须先破除两道古刹血封并取得【镇心佛钥】，方可推门直面极乐之梦的真核。', '【黑猫预警】黑猫对着紧闭殿门压低身子低吼（需镇心佛钥、裂纹牌位、朱砂黄符与两道血封）。'),
  }),
  // 殿 大雄宝殿
  hs('mahavira_altar_trigger', 'zone_2_mahavira_hall', 'boss_altar', '巨型金佛莲台 · 佛前供案', '靠近直面“极乐假佛”', [0.0, 1.9, -1.8, 3.1]),
];

export interface GateCheckContext {
  currentAct: number; inventoryIds: string[]; schoolIronGateUnlocked: boolean; templeCenserLit: boolean;
  bloodSeals?: number; collectedWarmthIds?: string[]; seenNpcStages?: Record<string, number[]>; claimedChoiceKeys?: string[];
}

// Dedicated monomorphic 1-slot inline caches + WeakMap fallback (length-checked for in-place push safety)
function makeSetCache() {
  const wm = new WeakMap<readonly string[], { len: number; set: Set<string> }>();
  let lastArr: readonly string[] | undefined;
  let lastLen = -1;
  let lastSet: Set<string> | undefined;
  return (arr?: readonly string[]): Set<string> | undefined => {
    if (!arr) return undefined;
    const len = arr.length;
    if (arr === lastArr && len === lastLen) return lastSet;
    let entry = wm.get(arr);
    if (!entry || entry.len !== len) { entry = { len, set: new Set(arr) }; wm.set(arr, entry); }
    lastArr = arr; lastLen = len; lastSet = entry.set;
    return entry.set;
  };
}
const invSet = makeSetCache(), warmthSet = makeSetCache(), choiceSet = makeSetCache();

export function evaluateHotspotGate(hotspot: HotspotDefinition, ctx: GateCheckContext): GateStatus {
  const kind = hotspot.kind;
  switch (kind) {
    case 'warmth': return 'WARMTH_MEMORY';
    case 'npc': return hotspot.npcId ? 'NPC_DIALOGUE' : 'DIALOGUE_ONLY';
    case 'boss_altar': return 'BOSS_ALTAR_TRIGGER';
    case 'inspect': return 'DIALOGUE_ONLY';
    case 'iron_gate':
      if (ctx.schoolIronGateUnlocked) return 'IRON_GATE_UNLOCK';
      break;
    case 'puzzle_gate': {
      const pid = hotspot.paperBridePuzzleId;
      if (pid === 'apothecary') {
        return warmthSet(ctx.collectedWarmthIds)?.has('warmth_03_herb_prescriptions') || (ctx.seenNpcStages?.npc_sun_doctor?.length ?? 0) > 0
          ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
      }
      if (pid === 'school_classroom') {
        return ctx.currentAct >= 3 || warmthSet(ctx.collectedWarmthIds)?.has('warmth_06_liang_notebook')
          ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
      }
      if (pid === 'pier_boat') {
        return ctx.currentAct >= 2 && warmthSet(ctx.collectedWarmthIds)?.has('warmth_08_jiang_letter') && choiceSet(ctx.claimedChoiceKeys)?.has('pier_spoke_after_act2')
          ? 'UNLOCKED_INTERACTIVE' : 'SURFACE_LOCKED';
      }
      break;
    }
  }

  if (hotspot.requiresTempleCenser && !ctx.templeCenserLit) return 'SURFACE_LOCKED';
  if ((ctx.bloodSeals ?? 0) < (hotspot.requiredBloodSeals ?? 0)) return 'SURFACE_LOCKED';
  if (kind !== 'mahavira_gate' && ctx.currentAct < (hotspot.requiredAct ?? 0)) return 'SURFACE_LOCKED';

  const req = hotspot.requiredItems;
  if (req && req.length > 0) {
    const inv = invSet(ctx.inventoryIds)!;
    for (let i = 0; i < req.length; i++) if (!inv.has(req[i])) return 'SURFACE_LOCKED';
  }

  if (kind === 'mahavira_gate') return 'MAHAVIRA_HALL_ENTER';
  if (kind === 'iron_gate') return 'IRON_GATE_UNLOCK';
  return 'UNLOCKED_INTERACTIVE';
}
