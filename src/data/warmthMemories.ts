import { ZoneId } from './worldMap';

export interface WarmthMemory {
  id: string;
  zoneId: ZoneId;
  title: string;
  locationLabel: string;
  objectType: string;
  excerpt: string;
  body: string[];
  inscriptionDate: string;
  afterthought: string;
}

/**
 * 《灵佛烟火志》——“过去的人间烟火气”微探索系统
 * 铁律：不受主线幕次锁定，玩家随时可调查并收录，感受物是人非的民国温情余烬。
 */
export const WARMTH_MEMORIES: WarmthMemory[] = [
  {
    id: 'warmth_noodle_chalkboard',
    zoneId: 'zone_1_street',
    title: '赵记茶面·学生赊面黑板',
    locationLabel: '① 主要大街 · 茶面摊檐下',
    objectType: '旧杉木粉笔黑板',
    excerpt: '“西街学堂孩童饿肚者，进棚径食阳春面一碗，免钱，不记账。”',
    body: [
      '一块被灶烟熏得油润发黑的小杉木板，边角已经磨圆。上面用半截白粉笔工工整整写着价目：阳春面铜元三枚，笋干浇头加一枚。',
      '黑板最底下被人用红蓝铅笔反复描粗了一行小字：“凡古镇学堂读书娃，若逢家中揭不开锅，掀帘进来喊一声赵叔，热面管饱，切莫空腹听先生讲课。”',
      '木板右下角还留着几个稚嫩的粉笔圆圈——那是当年受过接济的孩子们偷偷画上的小太阳。粉笔灰竟像是昨日刚落，可指尖一碰，却冻得像陈年寒霜。',
    ],
    inscriptionDate: '落款：民国廿三年秋 · 赵守仁 谨立',
    afterthought:
      '林小盏轻声念出落款。民国廿三年距今已近百年……那个在灶台后笑呵呵盛面的赵师傅，和那些啃着葱油面赶去上学的孩子，早就都不在人世了。',
  },
  {
    id: 'warmth_road_stele',
    zoneId: 'zone_1_street',
    title: '民国廿四年修路功德残碑',
    locationLabel: '① 主要大街 · 百草堂侧墙根',
    objectType: '青石功德残碑',
    excerpt: '“连年梅雨泥泞，老幼行路维艰，合镇街坊各捐薄资，共铺青石长街。”',
    body: [
      '半截嵌在墙根青苔里的青石碑，碑首雕着质朴的莲纹。碑文早已剥蚀大半，细辨之下，记的竟不是什么达官贵人，而是全镇街坊凑钱修路的一笔细账：',
      '“百草堂陈掌柜捐银元十二块；东渡船夫老蒋捐工七日；林氏绸庄捐石料三十方；西街阿婆卖鞋垫积蓄铜元八十枚，悉数入账……”',
      '字里行间全是邻里互助的热乎气。石缝里还残留着几粒干枯的桂花，仿佛还能听见那年冬月石板铺成时，满街鞭炮与孩童跑过的清脆脚步。',
    ],
    inscriptionDate: '落款：民国廿四年冬月吉日 · 灵佛合镇街坊敬立',
    afterthought:
      '可如今这青石街被包装成“许愿必灵的网红古镇”，碑上这数十个鲜活的名字，却早化作乱葬岗上风吹雨打的一抔黄土。',
  },
  {
    id: 'warmth_canal_lantern_note',
    zoneId: 'zone_6_paper_shop',
    title: '青雾桥头·夜航灯棚木牌',
    locationLabel: '⑥ 纸扎铺外 · 石拱桥西首',
    objectType: '桐油松木告示牌',
    excerpt: '“雾重夜黑，过桥灯油由桥头茶社添足，夜归摇橹人请慢行，莫惊桥下宿燕。”',
    body: [
      '钉在石拱桥灯柱旁的旧松木牌，刷过厚厚的桐油，字迹竟至今清晰。牌上嘱咐过往船家夜雾深时多敲一声铜锣，又说桥洞下筑着燕窝，切勿用竹篙乱捅。',
      '木牌背面还用小刀刻着一双歪扭的姓名与一艘小船，大概是哪个等夫归来的妇人，借着桥头暖灯一笔笔刻下的念想。',
    ],
    inscriptionDate: '落款：民国廿五年清明 · 桥头护灯会立',
    afterthought:
      '昔年护夜归人的暖灯，如今换成了苍白刺眼的纸扎白灯笼。水雾还是那片水雾，只是再没有等门的人了。',
  },
  {
    id: 'warmth_temple_tea_shed',
    zoneId: 'zone_2_temple',
    title: '古刹山门·旧义茶亭残匾',
    locationLabel: '② 密宗古刹 · 山门石阶西侧',
    objectType: '风化樟木残匾',
    excerpt: '“山高路陡，暑天备薄荷凉茶，寒冬煮姜汤两桶，不取香客分文。”',
    body: [
      '半截斜倚在古柏根下的樟木残匾，原是山门外供行脚挑夫歇脚的义茶亭匾额。匾后还用朱漆写着小字，记着哪户农家送的生姜，哪位货郎捎来的粗陶大碗。',
      '匾额边缘有被烟火熏黑的焦痕，显然当年某场变故后，这座给穷苦人施茶的小亭再没重修过。',
    ],
    inscriptionDate: '落款：民国廿二年夏 · 灵佛镇善众同建',
    afterthought:
      '山门内香火愈发鼎盛奢靡，山门外施一碗热茶的慈悲，却早已被遗忘在杂草与荒烟里。',
  },
];

export const WARMTH_BY_ID: Record<string, WarmthMemory> = WARMTH_MEMORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, WarmthMemory>
);
