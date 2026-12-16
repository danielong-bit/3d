import { ZoneId } from './worldMap';
import { LinExpression, NpcFormStage } from './assetRegistry';

export interface DialogueLine {
  speaker: 'lin' | 'npc';
  speakerName: string;
  text: string;
  linExpression?: LinExpression;
  /** Optional small crimson/folk note below main text */
  subNote?: string;
}

export interface DialogueChoice {
  label: string;
  /** Optional requirement: only shown if player meets act or spirit vision */
  requireAct?: number;
  requireSpirit?: boolean;
  /** Effect upon choosing */
  rewardConsumableId?: string;
  rewardConsumableCount?: number;
  rewardEquipId?: string;
  sanityDelta?: number;
  yangDelta?: number;
  replyLines: DialogueLine[];
}

export interface NpcProfile {
  id: string;
  name: string;
  title: string;
  zoneId: ZoneId;
  /** World coordinates inside the 3D scene */
  x: number;
  y: number;
  z: number;
  interactRadius: number;
  /** Visual sprite palette & eldritch motif */
  spriteArchetype:
    | 'noodle_chef'
    | 'watchman'
    | 'doctor'
    | 'paper_boss'
    | 'school_pair'
    | 'boatman'
    | 'monk';
  /** Act threshold where deep truth choices unlock even before bloodSeal>=1 */
  keyAct: number;
  /** Form descriptions for the 3-in-1 Character Encyclopedia */
  stageNames: [string, string, string];
  stageArchives: [string, string, string];
  /** Opening dialogue script per visual form stage (0=normal, 1=drained, 2=eldritch) */
  scripts: Record<
    NpcFormStage,
    {
      lines: DialogueLine[];
      choices: DialogueChoice[];
    }
  >;
}

/**
 * Determine an NPC's active visual & dialogue stage (0: Surface Normal, 1: Drained, 2: Eldritch)
 * based on [Q] Spirit Vision, broken bloodSeals, and currentAct.
 */
export function computeNpcStage(
  npc: NpcProfile,
  opts: { isSpiritVision: boolean; bloodSeals: number; currentAct: number }
): NpcFormStage {
  const { isSpiritVision, bloodSeals, currentAct } = opts;
  if (isSpiritVision && (bloodSeals >= 1 || currentAct >= Math.max(3, npc.keyAct))) {
    return 2;
  }
  if (isSpiritVision || bloodSeals >= 1) {
    return 1;
  }
  return 0;
}

export const CORE_NPCS: NpcProfile[] = [
  {
    id: 'npc_zhao_noodle',
    name: '赵师傅',
    title: '赵记茶面摊老板',
    zoneId: 'zone_1_street',
    x: -1.4,
    y: 1.5,
    z: -1.5,
    interactRadius: 2.3,
    spriteArchetype: 'noodle_chef',
    keyAct: 1,
    stageNames: ['表世界常态 · 笑脸面摊掌柜', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 肉身鼎釜融合体'],
    stageArchives: [
      '扎着藏蓝围裙、手执长筷的茶面摊主，见着游人便热情招呼来碗阳春面。笑容弧度却仿佛丈量过一般分毫不差。',
      '灵视下他眼窝深陷、面色青灰如冷灶死灰，口中不断低语着“留在极乐就再也不用愁生计了”，锅里翻滚的却并非清汤。',
      '禁忌畸变态【肉身鼎釜融合体】：半截胸膛与滚烫乌黑的大铁锅融为一体，沸腾汤气里漂浮着细碎香灰与未散的旧日面香。',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '赵师傅',
            text: '“哟，这位姑娘看着面善！刚从短视频找来灵佛镇打卡吧？坐下吃碗热阳春面，再去北边古刹烧柱头香，保准心想事成！”',
            linExpression: 'neutral',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“大叔，这面锅一直在滚，怎么闻着不像葱油香，反倒带着股陈年香灰味？”',
            linExpression: 'alert',
          },
          {
            speaker: 'npc',
            speakerName: '赵师傅',
            text: '“哈哈，古镇风大，吹来北山古刹的福气香嘛！姑娘若是乏了，喝口粗茶解解乏。”',
            linExpression: 'neutral',
          },
        ],
        choices: [
          {
            label: '打听东边暗巷的怪墙',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '赵师傅',
                text: '“东边那条夹道小巷潮气太重，砖墙长满青苔，哪有什么好看的？游人还是别提油灯往里照，免得沾了一身晦气。”',
                linExpression: 'alert',
              },
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '（他嘴上说别照，眼神却死死瞟向我手里的油灯……暗巷砖墙一定藏着秘密。）',
                linExpression: 'determined',
              },
            ],
          },
          {
            label: '讨一碗摊上的粗茶（首次获赠粗茶）',
            rewardConsumableId: 'cons_coarse_tea',
            rewardConsumableCount: 1,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '赵师傅',
                text: '“好嘞，自家焙的陈年粗茶，带在身上冷了喝一口，心里暖和。”',
                linExpression: 'neutral',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '赵师傅（神魂虚耗）',
            text: '“……别问了……留在极乐就不用再愁房租、不用再愁饿肚子了……一碗面热一百年，谁也不必长大……”',
            linExpression: 'shocked',
            subNote: '黑猫灵视显影：赵师傅双目乌青凹陷，灶台热雾竟是冰冷白气。',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“赵师傅！你醒醒，外头早就不是民国廿三年了！”',
            linExpression: 'sad',
          },
        ],
        choices: [
          {
            label: '追问学堂穷娃与赊账黑板',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '赵师傅（神魂虚耗）',
                text: '“……小梁今天怎么没来吃面？我把账都擦干净了……可雾一起，他们全往古寺山门去了……”',
                linExpression: 'sad',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '肉身鼎釜融合体 · 赵师傅',
            text: '“咕嘟……咕嘟……人进了极乐锅，就不痛不冷了……小盏姑娘，你也来添一勺阳火吧……”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：乌黑铁锅与血肉肩胛焊合，滚沸的香灰汤令油灯剧烈摇曳！',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“黑猫退后！那根本不是灶火，是把整个镇子的烟火执念硬生生熬在了一起！”',
            linExpression: 'determined',
          },
        ],
        choices: [
          {
            label: '稳住心神，记下畸变源头（心智 -4）',
            sanityDelta: -4,
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“赵师傅，我会把古刹的血封全破掉，让你不再被困在这口冷锅里。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },

  {
    id: 'npc_geng_watchman',
    name: '老耿',
    title: '巡夜更夫',
    zoneId: 'zone_1_street',
    x: 4.9,
    y: 1.5,
    z: -1.6,
    interactRadius: 2.3,
    spriteArchetype: 'watchman',
    keyAct: 1,
    stageNames: ['表世界常态 · 敲梆巡夜人', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 鸣锣铜钟裂口怪'],
    stageArchives: [
      '披着旧青布马褂、腰悬铜锣竹梆的巡夜老人，总站在夹道小巷口提醒游人小心脚下青苔。',
      '灵视中他的双耳与喉咙仿佛卡着冰冷铜锈，呆滞重复着“天干物燥，莫入暗巷，留在极乐永无丑时”。',
      '禁忌畸变态【鸣锣铜钟裂口怪】：头颅化作布满裂纹的青铜巨钟，两只枯瘦骨臂机械地敲击自身胸口铜锣，震荡出摄魂阴波。',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '老耿',
            text: '“铛——！天干物燥，小心火烛！姑娘提着老式油灯夜游古镇，倒真有几分老灵佛的派头。”',
            linExpression: 'neutral',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“大爷，现在明明还是白日，您怎么敲起巡夜锣来了？”',
            linExpression: 'alert',
          },
          {
            speaker: 'npc',
            speakerName: '老耿',
            text: '“嘿，山里雾厚，白昼黑夜原就分不清喽。记着，听见三更钟响，可千万莫往北山古刹后院凑！”',
            linExpression: 'alert',
          },
        ],
        choices: [
          {
            label: '询问小巷深处的动静',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '老耿',
                text: '“那堵砖墙斜着照灯能照出旧时候的刻字。我老眼昏花，早不敢细看啦。”',
                linExpression: 'determined',
              },
            ],
          },
          {
            label: '向老耿讨一小瓶松脂灯油（首次获赠灯油）',
            rewardConsumableId: 'cons_lamp_oil',
            rewardConsumableCount: 1,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '老耿',
                text: '“行，巡夜灯油我多的是，分你一壶。添进油灯里，能照透好几丈黑雾呢！”',
                linExpression: 'neutral',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '老耿（神魂虚耗）',
            text: '“铛……一更莫回头，二更莫问路……留在极乐就不用再敲一辈子夜锣了……可我这手怎么停不下来……”',
            linExpression: 'sad',
            subNote: '黑猫灵视显影：老耿握锣锤的十指早已被红线缝死在木柄上。',
          },
        ],
        choices: [
          {
            label: '追问谁在背后敲钟',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '老耿（神魂虚耗）',
                text: '“……是古寺大雄宝殿里头那尊……它以为只要留住全镇人，大家就永远不会散场……”',
                linExpression: 'shocked',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '鸣锣铜钟裂口怪 · 老耿',
            text: '“嗡——铛！！裂口钟鸣，生人止步！三更已到，凡入灵佛者皆留魂魄入钟！”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：青铜巨钟头颅张开锯齿裂口，枯瘦骨臂狂乱敲锣！',
          },
        ],
        choices: [
          {
            label: '捂耳凝神，以油灯逼退钟波（阳火 -5）',
            yangDelta: -5,
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“这钟声里全是民国末年的求救回音……必须尽快破开古刹剩下的血封！”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },

  {
    id: 'npc_sun_doctor',
    name: '孙大夫',
    title: '百草堂坐堂郎中',
    zoneId: 'zone_1_street',
    x: -6.8,
    y: 1.5,
    z: -1.5,
    interactRadius: 2.3,
    spriteArchetype: 'doctor',
    keyAct: 2,
    stageNames: ['表世界常态 · 仁心坐堂医', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 百草药屉缝合畸变态'],
    stageArchives: [
      '立在百草堂木门前的老郎中，衣袖常带苦艾草香，对来往游客极客气地推销安神香囊。',
      '灵视之下他双眼黑晕沉重，嘴唇发紫，木然念叨着“极乐丹能治百病，留在镇里便无病无痛”。',
      '禁忌畸变态【百草药屉缝合畸变态】：身躯被数十格漆黑中药抽屉强行缝合，抽屉缝隙间垂出苍白干草与人发，散发浓郁朱砂苦味。',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '孙大夫',
            text: '“姑娘气色微寒，许是山雾入体。咱们百草堂百年老字号，来包安神香草不？灵佛镇最养人啦。”',
            linExpression: 'neutral',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“大夫，我看您铺子门槛边还留着民国廿二年的赠药旧方……您真是孙济世老先生？”',
            linExpression: 'alert',
          },
          {
            speaker: 'npc',
            speakerName: '孙大夫',
            text: '“咳咳……陈年旧账提它作甚。姑娘若在镇上磕碰着，老夫这儿倒有现成的止血散。”',
            linExpression: 'neutral',
          },
        ],
        choices: [
          {
            label: '收下孙大夫的止血散（首次获赠止血散）',
            rewardConsumableId: 'cons_hemostatic',
            rewardConsumableCount: 1,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '孙大夫',
                text: '“拿去吧，莫提钱字。夜里若撞见什么不干净的，保住心脉阳火最要紧。”',
                linExpression: 'sad',
              },
            ],
          },
          {
            label: '打听林家老宅的旧事',
            requireAct: 2,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '孙大夫',
                text: '“林家啊……南偏西那座红木大门便是。听说祖龛供桌上的牌位早就乱了次序，你若真姓林，便亲自回去看看吧。”',
                linExpression: 'alert',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '孙大夫（神魂虚耗）',
            text: '“……别点香……求一次愿，就割一截魂……我抓了一辈子救命的药，却治不好整座镇子的执念……”',
            linExpression: 'sad',
            subNote: '黑猫灵视显影：孙大夫衣襟下隐约可见药柜拉环的青铜反光。',
          },
        ],
        choices: [
          {
            label: '询问破除虚耗之法',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '孙大夫（神魂虚耗）',
                text: '“粗茶养神，雄黄辟阴。若想真正救下镇民，只能先找齐纸扎铺的朱砂符与老宅里和尚藏的经卷。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '百草药屉缝合畸变态 · 孙大夫',
            text: '“咔嗒……咔嗒……这一格装风寒，那一格装执念……姑娘，你心口那道伤，老夫这百草屉里也装得下……”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：数十只木药屉在胸腹间咔嗒开合，涌出刺鼻朱砂与艾灰！',
          },
        ],
        choices: [
          {
            label: '向老郎中深深一礼，承诺终结噩梦',
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“孙大夫，您当年救过整条街的穷苦人。我绝不会让您永远被缝在这座药柜里。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },

  {
    id: 'npc_sun_paper',
    name: '孙掌柜',
    title: '往生纸扎铺东家',
    zoneId: 'zone_6_paper_shop',
    x: 4.5,
    y: 1.5,
    z: -1.3,
    interactRadius: 2.4,
    spriteArchetype: 'paper_boss',
    keyAct: 2,
    stageNames: ['表世界常态 · 僵笑纸扎匠', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 纸肉倒错体'],
    stageArchives: [
      '瘦削苍白的百年纸扎铺老掌柜，手指纤长，总带着近乎冻结的礼貌微笑守在青雾运河桥头。',
      '灵视下他皮肤薄如宣纸，眼眶深黑，嘴里轻叹着“扎一尊纸人代受苦，留在极乐便永不凋零”。',
      '禁忌畸变态【纸肉倒错体】：削尖竹篾从皮囊内强行撑起关节，脖颈撕裂处竟供奉着一座染血的微型红纸佛龛。',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '孙掌柜',
            text: '“桥头雾滑，姑娘莫站太近。小店专做非遗民俗纸艺，想挑一盏白灯笼，还是挑一柄红纸伞留作纪念？”',
            linExpression: 'neutral',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“掌柜的，门口那几尊笑脸纸人……刚才我过桥时，它们的眼珠是不是转了一下？”',
            linExpression: 'alert',
          },
          {
            speaker: 'npc',
            speakerName: '孙掌柜',
            text: '“呵，河风吹动竹骨罢了。姑娘若是没带名册凭据，还是莫进我这工作台，剪刀红线伤手。”',
            linExpression: 'alert',
          },
        ],
        choices: [
          {
            label: '询问工作台红线阵与生锈铁钥匙',
            requireAct: 2,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '孙掌柜',
                text: '“名册残页上不是写着五方阵序么？乾、离、震、坎、坤——你若能用灵视辨出柜台后头谁是假人，那把通往学校西门的铁钥匙便归你。”',
                linExpression: 'determined',
              },
            ],
          },
          {
            label: '打听义扎账本与“驱邪红纸伞”',
            rewardEquipId: 'equip_red_paper_umbrella',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '孙掌柜',
                text: '“竟还有人肯翻那本积灰的义扎簿……罢了，这柄浸过朱砂桐油的【驱邪红纸伞】你拿去装备上。雨天或开灵视时撑着它，阳火能少耗去一半。”',
                linExpression: 'sad',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '孙掌柜（神魂虚耗）',
            text: '“……纸是人，人也是纸……留在极乐就不用再怕寒冬冻死在桥洞里了……柜台后头真正喘气的，早不是老朽了……”',
            linExpression: 'shocked',
            subNote: '黑猫灵视显影：孙掌柜手腕关节处隐约露出惨白竹篾折痕。',
          },
        ],
        choices: [
          {
            label: '询问朱砂黄符的用途',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '孙掌柜（神魂虚耗）',
                text: '“……古寺后院那口渗雾古井里压着百年湿发……唯有以红线阵印出的朱砂黄符，配乱葬岗的镇魂铜铃，方能镇住。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '纸肉倒错体 · 孙掌柜',
            text: '“嘶啦——竹篾穿骨，红纸糊皮……姑娘快看我颈上这座血纸佛龛，只要剪断你的影子，你也能永远笑着留在水巷里……”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：人皮被削尖竹篾撑开，血纸佛龛自脖颈深处缓缓探出！',
          },
        ],
        choices: [
          {
            label: '举灯照定心神，决意打破幻梦（心智 -4）',
            sanityDelta: -4,
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“孙掌柜，你当年替无名老丐扎棉袄的慈悲才是真的，这具竹篾纸壳不是你！”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },

  {
    id: 'npc_shen_liang_school',
    name: '沈先生 & 小梁',
    title: '灵佛小学师生',
    zoneId: 'zone_3_school',
    x: 3.8,
    y: 1.5,
    z: -1.4,
    interactRadius: 2.5,
    spriteArchetype: 'school_pair',
    keyAct: 3,
    stageNames: ['表世界常态 · 民国师生剪影', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 血肉连理畸变体'],
    stageArchives: [
      '站在教学楼绿灯走廊外的清癯教书先生与腼腆少年同窗，手里还捧着翻旧的国文课本。',
      '灵视下师生二人面如白纸、眼圈乌黑，机械地齐声朗读着没有结尾的课文，反复呢喃“留在极乐便永不散学”。',
      '禁忌畸变态【血肉连理畸变体】：师生肩臂与民国木课桌、黑板粉笔槽呈非欧几何般扭曲粘连，黑板裂缝里渗出暗红粉笔灰。',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '沈先生',
            text: '“下课钟还没敲呢，这位同学怎的提着油灯站在操场上？西边那扇老铁门早已年久失修，切莫靠近。”',
            linExpression: 'neutral',
          },
          {
            speaker: 'npc',
            speakerName: '同窗小梁',
            text: '“姐姐，你是从大城市来的吗？大城市的电灯，真的不用灌煤油也能亮一整晚吗？”',
            linExpression: 'sad',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“……是的，整条街都亮得像白昼一样。小梁，这里的时间停太久了。”',
            linExpression: 'sad',
          },
        ],
        choices: [
          {
            label: '打听围墙西端的封锁铁门',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '沈先生',
                text: '“铁门后头是荒废多年的西北老宅。当年古寺出事那晚，有个叫智净的和尚翻墙逃了进去，从此便再没人敢开那把铁锁。”',
                linExpression: 'alert',
              },
            ],
          },
          {
            label: '收下沈先生珍藏的【残缺青铜法尺】（解锁装备）',
            rewardEquipId: 'equip_bronze_ruler',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '沈先生',
                text: '“这把旧戒尺原是古寺流出的青铜法尺，我留着无用。你带在身边，面对山雾与邪祟时能稳住阳火、大增阴抗。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '沈先生 & 小梁（神魂虚耗）',
            text: '“……人之初，性本善……留在极乐就不用交学费，不用告别……先生，我怎么写不出明天两个字了……”',
            linExpression: 'sad',
            subNote: '黑猫灵视显影：应急绿灯照在二人毫无血色的脸上，影子与教室课桌连成一片。',
          },
        ],
        choices: [
          {
            label: '轻声宽慰小梁，询问老宅暗格线索',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '同窗小梁（神魂虚耗）',
                text: '“……和尚爷爷躲在铁门后的二层老宅里，他说真正的佛不在贪婪的香火里，而在……极乐在心……”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '血肉连理畸变体 · 沈先生 & 小梁',
            text: '“吱嘎——木桌生筋，黑板含骨！朗读声不能停，只要铃声不响，这间教室就永远不会散场……”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：师生躯体与课桌黑板以违背空间常理的角度拧结融合！',
          },
        ],
        choices: [
          {
            label: '紧握油灯，发誓带他们离开永恒课堂（心智 -4）',
            sanityDelta: -4,
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“小梁，沈先生……放学钟声我替你们敲响。这回，是真的放学了。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },

  {
    id: 'npc_jiang_boatman',
    name: '船夫老蒋',
    title: '青雾渡口摆渡人',
    zoneId: 'zone_7_pier',
    x: 2.4,
    y: 1.5,
    z: 0.4,
    interactRadius: 2.5,
    spriteArchetype: 'boatman',
    keyAct: 4,
    stageNames: ['表世界常态 · 披蓑老摆渡', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 水雾藤壶触手化摆渡体'],
    stageArchives: [
      '披着陈旧棕蓑、手扶船篙的老船夫，站在青雾水巷东段木桩栈桥旁，守着一叶永不开航的乌篷木舟。',
      '灵视下他浑身湿冷滴水，双颊灰败凹陷，反复喃喃“留在极乐就能再见到阿翠，雾散了船就开了”。',
      '禁忌畸变态【水雾藤壶触手化摆渡体】：蓑衣下长满湿滑苍白藤壶与浓雾凝成的漆黑触须，船篙已彻底长入他的腕骨。',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '船夫老蒋',
            text: '“雾重了，乌篷船轻易不开。姑娘要往东边荒山走，记得提紧手里那盏油灯——乱葬岗的白灯笼可分不清生人死人。”',
            linExpression: 'neutral',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“蒋叔，您这船停在栈桥边多久了？怎么船舱里还藏着一封寄往柳溪镇的旧信？”',
            linExpression: 'sad',
          },
          {
            speaker: 'npc',
            speakerName: '船夫老蒋',
            text: '“……嗨，等再攒两趟船钱，雾一散我就划过去。姑娘身上寒气重，喝口雄黄酒暖暖身吧。”',
            linExpression: 'sad',
          },
        ],
        choices: [
          {
            label: '接过老蒋递来的雄黄酒（首次获赠雄黄酒）',
            rewardConsumableId: 'cons_realgar_wine',
            rewardConsumableCount: 1,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '船夫老蒋',
                text: '“跑水路的都备着点雄黄酒，辟湿气也辟邪。东边荒山坡陡，千万当心。”',
                linExpression: 'neutral',
              },
            ],
          },
          {
            label: '打听东郊乱葬岗的四盏白灯笼',
            requireAct: 4,
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '船夫老蒋',
                text: '“那是智净和尚当年按大伙走的日子先后立的木牌。照着年份从早到晚依次点亮，石匣里的镇魂铜铃便会现身。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '船夫老蒋（神魂虚耗）',
            text: '“……当年修路我也捐了七日工啊……留在极乐就不用再怕水凉，可阿翠怎么一直没上船呢……”',
            linExpression: 'sad',
            subNote: '黑猫灵视显影：老蒋蓑衣滴落的并非河水，而是冰冷墨色雾浆。',
          },
        ],
        choices: [
          {
            label: '承诺替他带去安息',
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“蒋叔，困住这条运河的血封我一定亲手破开。到那时，雾就会散的。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '水雾藤壶触手化摆渡体 · 老蒋',
            text: '“哗啦……船篙生根，藤壶噬骨……这一江浓雾里漂着全是当年没能过河的魂……姑娘，你也要买一张只去不回的船票吗……”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：湿冷藤壶爬满脸颊，漆黑雾触从破蓑衣下缓缓舒展！',
          },
        ],
        choices: [
          {
            label: '稳住阳火，唤回老蒋残存的记忆（阳火 -5）',
            yangDelta: -5,
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“柳溪镇的阿翠希望你平平安安，不是化作怨雾困守渡口！蒋叔，撑住最后一程！”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },

  {
    id: 'npc_zhijing_monk',
    name: '智净法师',
    title: '密宗古刹守誓老僧',
    zoneId: 'zone_2_temple',
    x: -4.2,
    y: 1.6,
    z: -1.4,
    interactRadius: 2.6,
    spriteArchetype: 'monk',
    keyAct: 4,
    stageNames: ['表世界常态 · 枯瘦扫阶老僧', '里世界一阶 · 阳气虚耗态', '里世界二阶 · 肉身骨塔佛龛（清醒悲悯）'],
    stageArchives: [
      '身披褪色破旧土黄袈裟、手持旧木念珠的守寺老僧，独自立于密宗古刹内院香炉侧畔，目光悲悯深邃。',
      '灵视中他虽早已形销骨立、眼窝青黑，眼神却与所有沉沦镇民截然不同——依旧清明如古井秋水。',
      '禁忌畸变态【肉身骨塔佛龛】：头颅异化为层叠白骨舍利宝塔，周身伸出数百只纤细合十的苍白佛掌，却以非凡定力保持着绝对清醒，将破执重任托付给林小盏！',
    ],
    scripts: {
      0: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '智净法师',
            text: '“阿弥陀佛。女施主手提祖传明灯，又得灵猫相伴，终于还是踏进这山门了。”',
            linExpression: 'alert',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“大师……您认得我？这座古寺到底藏着什么，为何整座灵佛镇的人都停在了近百年前？”',
            linExpression: 'alert',
          },
          {
            speaker: 'npc',
            speakerName: '智净法师',
            text: '“世人贪婪所求之‘极乐’，不过一场画地为牢的大梦。施主若想知晓全部真相，且先去镇中多走走，听一听那些被香灰盖住的人间烟火吧。”',
            linExpression: 'determined',
          },
        ],
        choices: [
          {
            label: '请教内院青铜香炉与后院古井破封之法',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '智净法师',
                text: '“内院露天香炉绝不设蒲团，乃为防人跪拜邪执。须以老宅所得【残香】引动红烟显出‘敕·镇·冥’三篆，再携【朱砂黄符】与乱葬岗【镇魂铜铃】入后院古井镇煞！”',
                linExpression: 'determined',
              },
            ],
          },
          {
            label: '领受法师相赠的【黑猫引灵铃】（解锁奇珍装备）',
            rewardEquipId: 'equip_cat_spirit_bell',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '智净法师',
                text: '“这枚【黑猫引灵铃】本是贫僧旧物，系于身畔可令黑猫破雾之力倍增，亦能护你心智不失。善哉，善哉。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      1: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '智净法师（残魂守誓）',
            text: '“贫僧早该坐化于民国廿六年冬。之所以强留一缕残魂不入轮回，只为等一个既不贪求暴富、又肯铭记凡人温情的提灯人。”',
            linExpression: 'sad',
            subNote: '黑猫灵视显影：老僧合十的双掌间透出微弱金光，死死压制着蔓延向胸口的血丝。',
          },
        ],
        choices: [
          {
            label: '询问《灵佛烟火志》与最终结局的关系',
            replyLines: [
              {
                speaker: 'npc',
                speakerName: '智净法师（残魂守誓）',
                text: '“大雄宝殿里那位听岔了人间愿景的存在，并不懂何为真正的安宁。若你能集齐六则以上民间烟火旧忆，便可唤醒它最初学会的‘友’与‘安’字。”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
      2: {
        lines: [
          {
            speaker: 'npc',
            speakerName: '肉身骨塔佛龛 · 智净法师',
            text: '“莫惧贫僧这副白骨宝塔之相，林小盏施主。血封裂开，寺中怨力反噬，贫僧唯有以身化龛，才能为你挡住大雄宝殿溢出的第一波迷梦！”',
            linExpression: 'shocked',
            subNote: '禁忌畸变直视：层叠白骨宝塔与数百只苍白佛掌齐齐合十——纵身化异相，慈悲定力却丝毫不乱！',
          },
          {
            speaker: 'lin',
            speakerName: '林小盏',
            text: '“法师……您的声音还是清明的！您一直在替全镇人扛着这些执念！”',
            linExpression: 'sad',
          },
          {
            speaker: 'npc',
            speakerName: '肉身骨塔佛龛 · 智净法师',
            text: '“破执之责，贫僧今日尽数托付于你。携好人间烟火，提稳手中明灯，踏入大雄宝殿吧——愿往来旅人，夜行不迷。”',
            linExpression: 'determined',
          },
        ],
        choices: [
          {
            label: '双手合十接过破执重托（恢复阳火 +20，心智 +15）',
            yangDelta: 20,
            sanityDelta: 15,
            replyLines: [
              {
                speaker: 'lin',
                speakerName: '林小盏',
                text: '“弟子林小盏谨记！绝不负灵佛镇百年人间烟火！”',
                linExpression: 'determined',
              },
            ],
          },
        ],
      },
    },
  },
];

export const NPC_BY_ID: Record<string, NpcProfile> = CORE_NPCS.reduce(
  (acc, npc) => {
    acc[npc.id] = npc;
    return acc;
  },
  {} as Record<string, NpcProfile>
);
