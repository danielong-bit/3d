import { ZoneId } from './worldMap';
import { EndingId } from '../store/saveManager';

export type LinExpression = 'neutral' | 'alert' | 'shocked' | 'sad' | 'determined';
export type NpcFormStage = 0 | 1 | 2;
export type BossFormStage = 0 | 1 | 2 | 3;

export interface AssetEntry {
  /** Priority 1: external HD PNG uploaded under public/assets/... */
  externalUrl: string;
  /** Priority 2: bundled generated HD artwork under src/assets/images/... */
  generatedUrl?: string;
  /** Priority 3: procedural Chinese folklore SVG illustration key */
  fallbackKey: string;
  label: string;
}

const LIN_BUST_GENERATED = '/src/assets/images/lin_xiaozhan_portrait_1797408159588.jpg';
const LIN_FULLBODY_GENERATED = '/src/assets/images/lin_xiaozhan_fullbody_1797409868300.jpg';
const NPC_ZHIJING_GENERATED = '/src/assets/images/npc_zhijing_monk_1797409869306.jpg';
const NPC_SUN_PAPER_GENERATED = '/src/assets/images/npc_paper_boss_sun_1797409870031.jpg';
const SCENE_ALLEY_GENERATED = '/src/assets/images/paper_bride_alley_wall_1797408162289.jpg';
const SCENE_PAPER_SHOP_GENERATED = '/src/assets/images/paper_bride_shop_door_1797408160169.jpg';
const TITLE_BACKDROP_GENERATED = '/src/assets/images/title_lingfo_archway_rain_1797410828536.jpg';
const BOSS_BUDDHA_GENERATED = '/src/assets/images/boss_thousand_arm_buddha_1797410828676.jpg';
const ENDING_DAWN_GENERATED = '/src/assets/images/ending_dawn_lantern_1797410827313.jpg';

export const ASSET_REGISTRY = {
  titleBackdrop(): AssetEntry {
    return {
      externalUrl: '/assets/ui/title_backdrop.png',
      generatedUrl: TITLE_BACKDROP_GENERATED,
      fallbackKey: 'scene_zone_9_archway_spirit',
      label: '明灯传·灵佛镇雨夜牌坊',
    };
  },

  bossForm(stage: BossFormStage): AssetEntry {
    return {
      externalUrl: `/assets/boss/mahavira_boss_stage${stage}.png`,
      generatedUrl: BOSS_BUDDHA_GENERATED,
      fallbackKey: `boss_stage_${stage}`,
      label: `千手肉佛形态 ${stage}`,
    };
  },

  endingArt(endingId: EndingId): AssetEntry {
    return {
      externalUrl: `/assets/endings/ending_${endingId}.png`,
      generatedUrl:
        endingId === 'true_dawn'
          ? ENDING_DAWN_GENERATED
          : endingId === 'bad_bliss'
            ? TITLE_BACKDROP_GENERATED
            : SCENE_ALLEY_GENERATED,
      fallbackKey: `ending_${endingId}`,
      label: `结局插画 ${endingId}`,
    };
  },

  linPortrait(expr: LinExpression): AssetEntry {
    return {
      externalUrl: `/assets/portraits/lin_xiaozhan_${expr}.png`,
      generatedUrl: LIN_BUST_GENERATED,
      fallbackKey: `lin_${expr}`,
      label: `林小盏（${expr}）`,
    };
  },

  linFullBody(): AssetEntry {
    return {
      externalUrl: '/assets/portraits/lin_xiaozhan_fullbody.png',
      generatedUrl: LIN_FULLBODY_GENERATED,
      fallbackKey: 'lin_fullbody',
      label: '林小盏全身立绘',
    };
  },

  blackCatPortrait(): AssetEntry {
    return {
      externalUrl: '/assets/portraits/black_cat.png',
      fallbackKey: 'black_cat',
      label: '随行黑猫',
    };
  },

  npcPortrait(npcId: string, stage: NpcFormStage): AssetEntry {
    const stageSuffix = stage === 0 ? 'normal' : stage === 1 ? 'drained' : 'eldritch';
    let generatedUrl: string | undefined;
    if (npcId === 'npc_zhijing_monk' && stage !== 2) {
      generatedUrl = NPC_ZHIJING_GENERATED;
    } else if (npcId === 'npc_sun_paper' && stage !== 2) {
      generatedUrl = NPC_SUN_PAPER_GENERATED;
    }
    return {
      externalUrl: `/assets/portraits/${npcId}_${stageSuffix}.png`,
      generatedUrl,
      fallbackKey: `${npcId}_${stage}`,
      label: `${npcId}_${stageSuffix}`,
    };
  },

  itemIcon(itemId: string): AssetEntry {
    return {
      externalUrl: `/assets/items/${itemId}.png`,
      fallbackKey: `item_${itemId}`,
      label: itemId,
    };
  },

  scenePreview(zoneId: ZoneId, mode: 'surface' | 'spirit'): AssetEntry {
    let generatedUrl: string | undefined;
    if (zoneId === 'zone_1_street' && mode === 'spirit') {
      generatedUrl = SCENE_ALLEY_GENERATED;
    } else if (zoneId === 'zone_6_paper_shop' && mode === 'spirit') {
      generatedUrl = SCENE_PAPER_SHOP_GENERATED;
    } else if (zoneId === 'zone_9_archway') {
      generatedUrl = TITLE_BACKDROP_GENERATED;
    } else if (zoneId === 'zone_2_mahavira_hall') {
      generatedUrl = BOSS_BUDDHA_GENERATED;
    }
    return {
      externalUrl: `/assets/scenes/${zoneId}_${mode}.png`,
      generatedUrl,
      fallbackKey: `scene_${zoneId}_${mode}`,
      label: `${zoneId}_${mode}`,
    };
  },
};
