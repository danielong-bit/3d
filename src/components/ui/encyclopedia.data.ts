import { ASSET_REGISTRY } from '../../data/assetRegistry';

export const SCENE_SPIRIT_LORE: Record<string, string> = {
  zone_9_archway: '坊额在灵视下现出血封篆印“只记生辰，不计归期”，外侧浓雾乃百年执念凝成的界墙。',
  zone_1_street: '夹道法线暗墙藏着未烧尽的许愿名册，红皮贩卖机玻璃中映满纸人虚影。',
  zone_5_lin_house: '祖龛供桌暗藏林小盏本名裂纹牌位，门前石狮眼眶塞满干涸红纸团。',
  zone_6_paper_shop: '笑脸纸人随人视线缓缓转头，柜台后隐藏生人纸娘与五方红线朱砂阵。',
  zone_3_school: '绿色应急灯下坐满民国童子残影，围墙尽头锈蚀铁门紧锁西北老宅秘密。',
  zone_4_mystery_house: '智净法师昔年藏身之所，四张佛经残页拼出“极乐在心”真言与第一道血封机关。',
  zone_7_pier: '青雾运河飘荡无重量的空影，售票亭里堆满终点写着“极乐”的冥币船票。',
  zone_8_graveyard: '荒坡四盏白纸灯笼按平民卒年排列，点亮后可唤醒石匣中的镇魂铜铃。',
  zone_2_temple: '内院露天青铜香炉绝无户外蒲团，后院古井压着百年湿发血封，正殿大雄宝殿随血封碎裂而开。',
};

export const HERO_BIOS = [
  {
    id: 'char_lin', name: '林小盏', sub: '提灯归乡人 · 主角档案', tag: '主角档案', h: 'h-[300px]',
    asset: ASSET_REGISTRY.linFullBody(),
    bio: '失业后带着一只收养的黑猫，偶然在短视频里刷到“灵佛古镇许愿极灵”的怪异推送。提着祖传老式黄铜油灯踏入青石牌坊后，归途骤然被浓雾封死。她在寻找出路的过程中，逐渐发现这座百年古镇与自己早已失落的林氏身世息息相关。',
  },
  {
    id: 'char_cat', name: '玄猫（黑猫灵伴）', sub: '破雾引路灵兽 · 预警与灵视之源', tag: '灵伴档案', h: 'h-[270px]',
    asset: ASSET_REGISTRY.blackCatPortrait(),
    bio: '始终紧随林小盏身后的通灵黑猫。靠近封锁阴门或潜藏异变时会自动弓背炸毛预警，更可借其双瞳开启【黑猫灵视 (Q)】，撕开网红古镇繁华假象，直视红白民俗真相与镇民的虚耗畸变之态。',
  },
];
