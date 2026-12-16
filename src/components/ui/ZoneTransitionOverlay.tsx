import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { ZoneId } from '../../data/worldMap';

interface ZonePlaqueMeta {
  numeral: string;
  title: string;
  verse: string;
}

const ZONE_PLAQUE_META: Record<ZoneId, ZonePlaqueMeta> = {
  zone_9_archway: {
    numeral: '玖',
    title: '入镇牌坊',
    verse: '青雾锁山道，归途已断绝',
  },
  zone_1_street: {
    numeral: '壹',
    title: '主要大街',
    verse: '烟火旧街巷，灯影照虚实',
  },
  zone_5_lin_house: {
    numeral: '伍',
    title: '林家旧宅',
    verse: '朱门犹在目，旧信藏尘灰',
  },
  zone_6_paper_shop: {
    numeral: '陆',
    title: '青雾纸扎铺',
    verse: '水巷漂荷灯，纸人笑迎客',
  },
  zone_3_school: {
    numeral: '叁',
    title: '废旧民国学堂',
    verse: '铃断空阶冷，残壁犹书声',
  },
  zone_4_mystery_house: {
    numeral: '肆',
    title: '神秘老宅',
    verse: '回廊锁残梦，朱砂镇旧魂',
  },
  zone_7_pier: {
    numeral: '柒',
    title: '灵佛渡口',
    verse: '乌篷泊寒水，摆渡不问归',
  },
  zone_8_graveyard: {
    numeral: '捌',
    title: '镇外荒坟',
    verse: '残碑荒草深，寒鸦啼夜霜',
  },
  zone_2_temple: {
    numeral: '贰',
    title: '密宗古寺',
    verse: '青铜香火盛，血封锁山门',
  },
  zone_2_mahavira_hall: {
    numeral: '终',
    title: '大雄宝殿',
    verse: '莲台千手影，破执见真明',
  },
};

/**
 * Triggered whenever Lin Xiaozhan crosses a zone portal or teleports via [M] Town Map:
 * - 0.56s dark-ink fade transition
 * - Centered brush-calligraphy zone plaque ("肆 · 神秘老宅") + concise poetic verse
 */
export const ZoneTransitionOverlay: React.FC = () => {
  const { state } = useGameStore();
  const prevZoneRef = useRef<ZoneId>(state.currentZone);
  const [transition, setTransition] = useState<{ id: number; zone: ZoneId } | null>(null);

  useEffect(() => {
    if (state.appScreen !== 'playing') {
      prevZoneRef.current = state.currentZone;
      return;
    }
    if (prevZoneRef.current === state.currentZone) return;
    const nextZone = state.currentZone;
    prevZoneRef.current = nextZone;

    const id = Date.now();
    setTransition({ id, zone: nextZone });
    const timer = window.setTimeout(() => {
      setTransition((cur) => (cur && cur.id === id ? null : cur));
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [state.currentZone, state.appScreen]);

  if (!transition) return null;
  const meta = ZONE_PLAQUE_META[transition.zone];

  return (
    <div
      key={transition.id}
      className="fixed inset-0 pointer-events-none z-[28] flex items-center justify-center"
      aria-hidden="true"
    >
      {/* 0.56s Ink Fade Veil */}
      <div
        className="absolute inset-0 anim-zone-ink-fade"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(14, 10, 8, 0.78) 0%, rgba(8, 6, 5, 0.96) 100%)',
        }}
      />

      {/* Centered Brush-Calligraphy Zone Plaque */}
      <div className="relative anim-zone-plaque flex flex-col items-center px-10 py-5">
        <div className="w-40 h-px bg-gradient-to-r from-transparent via-[#cfa76e]/80 to-transparent mb-3" />
        <div className="flex items-center gap-3.5 text-[#f4e4c4] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
          <span className="text-[18px] tracking-[0.2em] text-[#cfa76e] font-semibold">
            {meta.numeral}
          </span>
          <span className="text-[#9e7c4c] text-[18px]" aria-hidden="true">
            ·
          </span>
          <span className="text-[30px] font-bold tracking-[0.26em]">{meta.title}</span>
        </div>
        <p className="mt-2 text-[13px] tracking-[0.28em] text-[#cbb692] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          {meta.verse}
        </p>
        <div className="w-40 h-px bg-gradient-to-r from-transparent via-[#cfa76e]/80 to-transparent mt-3" />
      </div>
    </div>
  );
};
