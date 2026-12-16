import { ZoneId } from './worldMap';

export interface WarmthMemory {
  id: string;
  indexNumber: number;
  zoneId: ZoneId;
  title: string;
  locationLabel: string;
  objectType: string;
  excerpt: string;
  body: string[];
  stampText: string;
  inscriptionDate: string;
  afterthoughtSpeaker: '林小盏' | '黑猫';
  afterthought: string;
}

/**
 * 《灵佛烟火志》——全镇 10 处“过去人间烟火”自由探索微故事
 * 铁律：不受主线幕次锁定，随时可按 [E] 查阅并永久收录；集齐 ≥6 条为第 5 幕真结局关键筹码。
 */
export const WARMTH_MEMORIES: WarmthMemory[] = [
  {
    id: 'warmth_01_road_stele',
    indexNumber: 1,
    zoneId: 'zone_9_archway',
    title: '民国廿一年修路功德残碑',
    locationLabel: '⑨ 入镇牌坊 · 青石山道西侧',
    objectType: '风化青石功德碑',
    excerpt: '“合镇二十七户凑铜板修路，连最穷的挑夫都捐了三文钱——愿往来旅人夜行不迷。”',
    body: [
      '半截嵌在山道荒草里的青石残碑，碑首雕着质朴的祥云纹。细辨碑文，上面密密麻麻刻的并不是乡绅显贵的名号，而是当年灵佛镇二十七户普通人家凑钱铺路的细账。',
      '“百草堂孙氏捐银元八块；赵记面摊捐青石五方；东渡船夫老蒋捐工七日；西巷挑夫阿旺家贫，仍捐铜元三枚……”',
      '残碑最末行虽被雨水冲刷得极浅，仍能抚摸出七个工整端庄的楷字：愿往来旅人夜行不迷。',
    ],
    stampText: '民国廿一年冬',
    inscriptionDate: '落款：民国廿一年冬月 · 灵佛合镇街坊同立',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '指尖划过“愿往来旅人夜行不迷”八字，石面冰冷刺骨。可如今牌坊外浓雾封死归路，当年攒着三文钱为外乡人铺路的街坊们，早全都死在了几十年前的雾里。',
  },
  {
    id: 'warmth_02_noodle_chalkboard',
    indexNumber: 2,
    zoneId: 'zone_1_street',
    title: '赵师傅的赊账粉笔板',
    locationLabel: '① 主要大街 · 茶面摊檐下',
    objectType: '旧杉木粉笔黑板',
    excerpt: '“学堂穷学生赊的六碗阳春面，名字早被袖子擦掉，旁批：娃长身体，考上省城再说。”',
    body: [
      '一块被大灶热气熏得发黑发亮的杉木粉笔板，挂在赵记面摊挑檐下。上半截写着阳春面三文、加笋干一文的旧价目，下半截原本记着几笔赊账。',
      '那些赊过六碗阳春面的学堂穷娃名字，早已被赵师傅拿围裙袖子顺手擦成了一片灰白，唯独右侧留着一行用力颇深的白粉笔旁批：',
      '“娃正长身体，空着肚子哪听得进先生讲书？这几碗面不算账，等他日考上省城再说。”',
    ],
    stampText: '民国廿三年秋',
    inscriptionDate: '落款：民国廿三年秋 · 赵记茶面摊',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '板上的粉笔灰像是今晨才落下的，可民国廿三年已是近百年前的事了。那个笑呵呵给穷孩子多添一勺热汤的赵师傅，和那些盼着去省城的娃，都再也没能走出灵佛镇。',
  },
  {
    id: 'warmth_03_herb_prescriptions',
    indexNumber: 3,
    zoneId: 'zone_1_street',
    title: '孙大夫的赠药旧方笺',
    locationLabel: '① 主要大街 · 百草堂药铺前',
    objectType: '麻绳捆扎糙纸方笺',
    excerpt: '“西巷寡妇风寒，附姜糖二两，莫提钱字。”',
    body: [
      '百草堂门槛边的旧木匣里，压着厚厚一叠从未收过诊金的糙草纸药方。纸页发脆泛黄，却仍散着极淡的当归与陈皮苦香。',
      '最上面一张墨迹虽淡，笔锋却极温和：柴胡三钱、防风二钱、炙甘草一钱。方尾用小楷特意叮嘱抓药伙计——“西巷寡妇风寒，另附姜糖二两，煎药时给她家带去，莫提钱字。”',
      '翻看底下十余张，页页皆是如此：或是给码头的老船工免了跌打膏钱，或是替挑水阿婆顺手塞了两包安神草。',
    ],
    stampText: '民国廿二年腊月',
    inscriptionDate: '落款：民国廿二年腊月 · 百草堂孙济世',
    afterthoughtSpeaker: '黑猫',
    afterthought:
      '黑猫轻嗅泛黄药笺，发出一声极低的呜咽。这么一副悬壶济世的温热心肠，如今在浓雾深处却连自己的药屉与皮囊都分不清了。',
  },
  {
    id: 'warmth_04_tiger_shoes',
    indexNumber: 4,
    zoneId: 'zone_5_lin_house',
    title: '未缝完的红布虎头鞋',
    locationLabel: '⑤ 林家老宅 · 门廊石阶边',
    objectType: '半成品虎头布鞋与平安笺',
    excerpt: '“不求大富大贵，只求阿宝今年冬天不咳了。”',
    body: [
      '一只巴掌大的红布虎头鞋静静躺在门廊旧针线笸箩里。鞋底才纳了一半，白棉线还牵连着一根微微生锈的细绣花针，虎头的胡须只绣了左边三根。',
      '鞋筒里塞着一张折成三角的红纸平安条，字迹清秀却带着母亲特有的虔诚：“不求大富大贵，只求阿宝今年冬天不咳了，平平安安长高一寸。”',
      '窗纸映着冷清灯影，针脚细密得仿佛缝鞋的人只是起身去灶房看一眼沸水，转眼就会坐回来继续纳完最后几针。',
    ],
    stampText: '民国廿四年小雪',
    inscriptionDate: '落款：民国廿四年小雪夜 · 林氏母手制',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '我捧着这只永远停在半路的虎头鞋，掌心发凉。这么鲜活温柔的牵挂，却连那年冬天的第一场雪都没能缝完。',
  },
  {
    id: 'warmth_05_paper_ledger',
    indexNumber: 5,
    zoneId: 'zone_6_paper_shop',
    title: '孙掌柜的义扎账本',
    locationLabel: '⑥ 纸扎铺 · 门口旧木柜',
    objectType: '蓝布线装义扎簿',
    excerpt: '“账本记着十余笔‘零文’，替无亲无故的老乞丐扎纸棉袄与引路纸马：黄泉路冷，别冻着。”',
    body: [
      '镇上人平日总嫌纸扎铺晦气，路过都要掩鼻快步。可翻开门口旧柜里这本磨破书脊的蓝布账本，里头密密麻麻记着十余笔收银“零文”的特殊单子。',
      '“城隍庙桥洞老丐冬月亡，无亲无故，赠厚纸棉袄一件、引路小马一匹，零文。”',
      '“东郊无名孤婆婆，赠竹骨灯笼两盏、素色纸鞋一双，零文。”账末只有孙掌柜一行朴素小字：活着已经够苦了，黄泉路冷，别冻着。',
    ],
    stampText: '民国廿五年冬',
    inscriptionDate: '落款：民国廿五年冬 · 往生纸扎铺孙记',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '谁能想到，如今阴森可怖的纸扎铺里，曾住着一个肯在寒夜里替素昧平生的老乞丐多糊一层纸棉袄的好心人。',
  },
  {
    id: 'warmth_06_liang_notebook',
    indexNumber: 6,
    zoneId: 'zone_3_school',
    title: '小梁的旧作文本与弹珠',
    locationLabel: '③ 古镇学校 · 操场旗杆石台边',
    objectType: '毛边作文本与三颗玻璃弹珠',
    excerpt: '“《我的愿望》：明年开春坐老蒋叔的船去大城市，看看不用点油灯就能亮整晚的电灯。”',
    body: [
      '操场边褪色红砖缝里塞着一本折了角的毛边纸作文本，压着三颗磨花纹路的青绿玻璃弹珠。翻开第一页，标题歪歪扭扭写着《我的愿望》。',
      '“先生说省城和上海都有一种玻璃泡子，不用灌煤油也不用剪灯芯，拉一下绳子就能亮一整晚！明年开春我想攒够船钱，坐老蒋叔的乌篷船去大城市瞧一瞧，再给阿娘买一盏带回来。”',
      '作文结尾画着一艘歪斜的小乌篷船，和一颗光芒四射的大太阳。红笔批语写着“甲上，志向可嘉”，落款是沈先生。',
    ],
    stampText: '民国廿五年春',
    inscriptionDate: '落款：民国廿五年春 · 灵佛小学丙班 梁小安',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '我攥紧那几颗冰凉的弹珠。那个满心欢喜盼着开春去看电灯的少年，最终永远留在了没有春天的浓雾和这方空荡操场里。',
  },
  {
    id: 'warmth_07_zhijing_copybook',
    indexNumber: 7,
    zoneId: 'zone_4_mystery_house',
    title: '智净法师的识字描红本与双茶盏',
    locationLabel: '④ 神秘老宅 · 枯藤窗台边',
    objectType: '宣纸描红本与两只粗陶茶盏',
    excerpt: '“宣纸稚拙描着‘雨、灯、友、安’四字，旁批：今日教它识‘友’字，窗外细雨，它把茶盏捧得滚烫。”',
    body: [
      '荒废老宅的积灰窗台上，并排摆着两只早已干涸裂纹的粗陶茶盏，盏旁摊开一本未收拢的宣纸描红本。',
      '纸上反复练着四个字：雨、灯、友、安。起初歪斜如枯枝，越往后越显笨拙却认真的端正。页边留着智净法师秀逸的小楷批注：',
      '“今日教它识‘友’字。窗外江南细雨不停，它听不懂佛经大道理，却笨手笨脚替贫僧续了热茶，把粗陶盏捧得滚烫。世间灵性，原不过如此温柔。”',
    ],
    stampText: '民国廿三年梅雨',
    inscriptionDate: '落款：民国廿三年梅雨季 · 智净记于西窗下',
    afterthoughtSpeaker: '黑猫',
    afterthought:
      '黑猫轻轻跃上窗台，用鼻尖碰了碰那只冷却的茶盏，绿眸里罕见地浮出一层哀伤。原来连酿成整座古镇噩梦的源头，最初也只是个想学会“友”与“安”的孤单存在。',
  },
  {
    id: 'warmth_08_jiang_letter',
    indexNumber: 8,
    zoneId: 'zone_7_pier',
    title: '老蒋未寄出的家书',
    locationLabel: '⑦ 码头渡口 · 乌篷船船板下',
    objectType: '油纸包裹未寄信笺',
    excerpt: '“再攒两趟船钱就娶你进门，咱俩去古寺还个愿，求一辈子平平安安。”',
    body: [
      '泊在木桩栈桥旁的乌篷船板缝里，用桐油纸严严实实裹着一封已经贴好邮票却从未寄出的家书，信封写着“寄对岸柳溪镇阿翠亲启”。',
      '信纸上字大而笨拙，显是请镇上代书先生写完、老蒋又自己歪歪扭扭添了最后两行：',
      '“阿翠莫急，入冬水凉我多穿了棉袄。再摇两趟夜船攒够彩礼钱就托媒人娶你进门，到时咱俩手牵手去镇北古寺还个愿，不求大富，只求一辈子平平安安。”',
    ],
    stampText: '民国廿四年冬',
    inscriptionDate: '落款：民国廿四年冬月廿一 · 蒋大川 书',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '邮票边缘早已被河雾沤得发黑。两趟船钱的距离，老蒋却在这条雾气漫天的运河上摆渡了近百年，再也没能划到阿翠等他的对岸。',
  },
  {
    id: 'warmth_09_grave_tablets',
    indexNumber: 9,
    zoneId: 'zone_8_graveyard',
    title: '几十块手削无名木牌',
    locationLabel: '⑧ 荒山乱葬岗 · 枯树坡下',
    objectType: '柴刀手削松木追思牌',
    excerpt: '“刻着平民外号与生前喜好：‘爱哼小曲的卖糖阿伯’‘总给野猫留鱼骨的阿婆’。”',
    body: [
      '扭曲枯树下的荒草堆里，整齐插着几十块柴刀匆匆削出的松木牌。当年灾变骤起，许多街坊连完整姓名都没能来得及刻上石碑。',
      '智净法师凭着记忆，把他们生前最鲜活的模样一刀一刀刻进了木头里：“爱哼小曲的卖糖阿伯”、“总给野猫留鱼骨的西街阿婆”、“笑声顶响的打铁张哥”、“爱看戏文的小翠”……',
      '刀痕粗粝，每一笔却都刻得极深，生怕山风一场大雨便把这些人曾经热气腾腾活过的痕迹彻底抹去。',
    ],
    stampText: '民国廿六年冬',
    inscriptionDate: '落款：民国廿六年冬 · 罪僧智净 泣立',
    afterthoughtSpeaker: '黑猫',
    afterthought:
      '黑猫伏在“总给野猫留鱼骨的阿婆”木牌前，久久不愿起身。这些鲜活温暖的人，都在几十年前那个漫长冬天里悄无声息地逝去了。',
  },
  {
    id: 'warmth_10_temple_old_wishes',
    indexNumber: 10,
    zoneId: 'zone_2_temple',
    title: '被香灰掩盖的朴素旧愿',
    locationLabel: '② 密宗古刹 · 山门许愿墙背面',
    objectType: '熏黑柏木旧祈愿牌',
    excerpt: '“在疯狂求暴富的贪婪许愿牌底下，压着最早泛黑的小木牌：‘愿今年谷子别生虫’‘愿阿娘腿脚不疼’。”',
    body: [
      '山门许愿墙正面挂满了近年游客求暴富、求偏财、求不劳而获的鲜红漆牌，层层叠叠几乎压弯木架。',
      '绕到许愿墙背光积满厚重香灰的底层，拨开碎灰，才露出一串早已被人遗忘、熏得乌黑的小柏木牌。',
      '上头刻的字质朴得令人鼻酸：“愿今年谷子别生虫”、“愿阿娘入冬腿脚不疼”、“愿东巷娃儿退烧平安”、“愿风调雨顺，大家有热饭吃”。',
    ],
    stampText: '民国十九年春',
    inscriptionDate: '落款：民国十九年春 · 灵佛镇众百姓敬祈',
    afterthoughtSpeaker: '林小盏',
    afterthought:
      '原来古刹最初听见的，全是这般微小、温柔又干净的人间心愿。后来滚滚涌来的贪婪欲念把它们埋在了香灰最底下——可这些旧愿，至今还在黑暗里微弱地发着光。',
  },
];

export const WARMTH_BY_ID: Record<string, WarmthMemory> = WARMTH_MEMORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, WarmthMemory>
);
