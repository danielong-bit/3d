export type LeisureSpotId =
  | 'leisure_fortune_stall'
  | 'leisure_green_postbox'
  | 'leisure_opera_stage'
  | 'leisure_sugar_stall'
  | 'leisure_notice_board'
  | 'leisure_canal_bench';

export interface LeisureSpotDef {
  id: LeisureSpotId;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  radius: number;
}

export const LEISURE_SPOTS: LeisureSpotDef[] = [
  { id: 'leisure_fortune_stall', label: '荒废测字算命摊', sublabel: '摇动竹签筒 · 抽民国灵签', x: 7.5, z: 11.4, radius: 2.5 },
  { id: 'leisure_green_postbox', label: '老式民国绿邮筒', sublabel: '伸手摸索旧明信片与零散铜钱', x: -12.5, z: 11.4, radius: 2.4 },
  { id: 'leisure_opera_stage', label: '古旧木戏台', sublabel: '登台敲响鼓面 · 听戏腔回响', x: 16.5, z: 6.2, radius: 3.0 },
  { id: 'leisure_sugar_stall', label: '杂货小铺与老式糖画摊', sublabel: '花费 5 铜钱买麦芽糖或纸风车', x: -11.5, z: 19.2, radius: 2.5 },
  { id: 'leisure_notice_board', label: '街道公告栏', sublabel: '翻阅民国启事与褪色打卡海报', x: -2.0, z: 11.6, radius: 2.4 },
  { id: 'leisure_canal_bench', label: '运河边垂柳石凳', sublabel: '携黑猫静坐听雨 · 舒缓心智', x: 22.8, z: 22.5, radius: 2.5 },
];

export interface FortuneSlip {
  rank: string;
  surface: string;
  spirit: string;
}

export const FORTUNE_SLIPS: FortuneSlip[] = [
  {
    rank: '上上签 · 明灯照夜',
    surface: '「灯芯不灭，故人犹在。今朝且饮一碗阳春面，莫问前程风雨。」',
    spirit: '「灯芯烧的是旧梦，若肯吹灭执念，方见天光。」',
  },
  {
    rank: '中平签 · 桥头听雨',
    surface: '「江南细雨湿青衫，渡口扁舟未解缆。宜访老友，忌独自夜行。」',
    spirit: '「船夫撑的不是木桨，是半城没寄出去的回信。」',
  },
  {
    rank: '下下签 · 红纸遮目',
    surface: '「门前红白双灯晃，笑面相迎莫回头。今日不宜赊账买纸马。」',
    spirit: '「签背渗出血字：你早已来过安乐镇七次，这是第八回。」',
  },
  {
    rank: '中吉签 · 玄猫引路',
    surface: '「黑猫踩过湿青石，铃声一响百邪避。顺手摸它两下，自有好运来。」',
    spirit: '「它原是替你守着最后一缕清醒的旧念。」',
  },
  {
    rank: '下签 · 空堂钟鸣',
    surface: '「高台古刹香火盛，切莫贪求极乐名。凡有所求，必有所偿。」',
    spirit: '「香炉里燃的不是沉香，是百年前整座镇子被冻住的时光。」',
  },
  {
    rank: '异签 · 无字竹签',
    surface: '「竹签光秃秃的半字也无，只在末端刻着民国廿六年的小戳。」',
    spirit: '「灵视下浮出细密小楷：林小盏，醒来之前别忘了带走大家的烟火。」',
  },
];

export const POSTBOX_FINDS: Array<{ text: string; coins: number }> = [
  { text: '从生锈投信口摸出一张泛黄明信片，背面写着：“阿妹，县城新开了电报局，下月寄两斤桂花糕回来。”夹缝里还滑出几枚铜钱。', coins: 4 },
  { text: '指尖触到一叠被雨水粘住的汇款回执，收件人是百草堂孙大夫，附言：“药费先赊着，秋收卖了稻谷便还。”顺手拾得散落铜钱。', coins: 3 },
  { text: '摸出一张印着“极乐安乐镇欢迎您”的旧旅游明信片，邮戳日期竟模糊叠印着“民国廿六年”与“2024”。底部躺着几枚铜元。', coins: 5 },
  { text: '一张被折成纸船的作业纸卡在邮筒内壁，歪歪扭扭写着：“致未来的林小盏：桥头糖画摊今天多给了两块麦芽糖！”', coins: 2 },
];

export const NOTICE_BOARD_POSTERS: Array<{ surface: string; spirit: string }> = [
  {
    surface: '公告栏左半边贴着泛黄的《民国廿四年戏班来镇夜演预告：连演三日〈游园惊梦〉，老少咸宜》与一则《面馆招收学徒启事》。',
    spirit: '【灵视】戏班预告的演职员表上，生旦净末丑写的全是同一行字：“极乐梦中人”。',
  },
  {
    surface: '公告栏右半边竟用透明胶粘着一张褪色现代网红海报：“打卡安乐镇古寺许愿池，集赞免门票！”边角被雨水泡得卷边。',
    spirit: '【灵视】海报背面透出密密麻麻的寻人启事，每一张失踪时间都停在薄雾起的那天傍晚。',
  },
];
