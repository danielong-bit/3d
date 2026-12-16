import {picture,assetKey} from '../../data/artBook';
import React, { useEffect, useState } from 'react';
import { AssetEntry } from '../../data/assetRegistry';

interface FolkloreAssetArtProps {
  asset: AssetEntry;
  alt?: string;
  className?: string;
  /** Optional subtle visual filter applied on top of photo/SVG (e.g. expression or drained tint) */
  imgStyle?: React.CSSProperties;
}

/**
 * 3-Tier Zero-Broken-Image Renderer:
 * 1) Tries external HD PNG under `public/assets/...`
 * 2) Falls back to bundled generated HD art under `src/assets/images/...` (if available)
 * 3) Gracefully renders custom Chinese-folklore SVG artwork (never broken or blank)
 */
export const FolkloreAssetArt: React.FC<FolkloreAssetArtProps> = ({
  asset,
  alt,
  className = 'w-full h-full object-cover',
  imgStyle,
}) => {
  const [tier, setTier] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setTier(0);
  }, [asset.externalUrl, asset.generatedUrl, asset.fallbackKey]);

  const activeUrl = tier===0&&picture(assetKey(asset.externalUrl)) || (
    tier===0&&'lingfoArt' in globalThis ? asset.generatedUrl : tier === 0 ? asset.externalUrl : tier === 1 && asset.generatedUrl ? asset.generatedUrl : null);

  if (activeUrl) {
    return (
      <img
        src={activeUrl}
        alt={alt ?? asset.label}
        referrerPolicy="no-referrer"
        style={imgStyle}
        className={className}
        onError={() => {
          if (tier === 0 && asset.generatedUrl) {
            setTier(1);
          } else {
            setTier(2);
          }
        }}
      />
    );
  }

  return (
    <div className={`w-full h-full flex items-center justify-center overflow-hidden ${className}`} style={imgStyle}>
      <FolkloreSvgFallback fallbackKey={asset.fallbackKey} label={alt ?? asset.label} />
    </div>
  );
};

const FolkloreSvgFallback: React.FC<{ fallbackKey: string; label: string }> = ({
  fallbackKey,
  label,
}) => {
  // === 1. Black Cat Portrait ===
  if (fallbackKey === 'black_cat') {
    return (
      <svg viewBox="0 0 240 300" className="w-full h-full bg-[#14100d]">
        <defs>
          <radialGradient id="catGlow" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#3b2b1d" />
            <stop offset="100%" stopColor="#120d0a" />
          </radialGradient>
        </defs>
        <rect width="240" height="300" fill="url(#catGlow)" />
        <circle cx="120" cy="115" r="78" fill="none" stroke="#8a6c44" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
        {/* Cat ears & silhouette */}
        <path d="M 75 110 L 66 56 L 105 84 Q 120 78 135 84 L 174 56 L 165 110 C 175 142 162 178 148 192 L 164 268 L 76 268 L 92 192 C 78 178 65 142 75 110 Z" fill="#121116" stroke="#473c32" strokeWidth="2" />
        {/* Glowing jade-amber spirit eyes */}
        <ellipse cx="99" cy="126" rx="13" ry="8" fill="#8ce896" />
        <ellipse cx="141" cy="126" rx="13" ry="8" fill="#8ce896" />
        <rect x="97" y="119" width="4" height="14" rx="2" fill="#0d0c10" />
        <rect x="139" y="119" width="4" height="14" rx="2" fill="#0d0c10" />
        {/* Red collar & antique bronze bell */}
        <path d="M 88 188 Q 120 202 152 188" fill="none" stroke="#962c26" strokeWidth="7" strokeLinecap="round" />
        <circle cx="120" cy="204" r="11" fill="#d4a44e" stroke="#5c3e18" strokeWidth="2" />
        <path d="M 113 206 L 127 206" stroke="#36220c" strokeWidth="2" />
        <text x="120" y="286" textAnchor="middle" fill="#baa078" fontSize="13" letterSpacing="4">
          玄猫灵伴
        </text>
      </svg>
    );
  }

  // === 2. 7 Core NPCs across 3 states (0=Normal, 1=Drained, 2=Eldritch) ===
  if (fallbackKey.startsWith('npc_')) {
    const parts = fallbackKey.split('_');
    const stageStr = parts[parts.length - 1];
    const stage = Number(stageStr) as 0 | 1 | 2;
    const isEldritch = stage === 2;
    const isDrained = stage === 1;
    const bgTop = isEldritch ? '#2a0d10' : isDrained ? '#191d22' : '#261e16';
    const bgBot = '#0f0b09';
    const accent = isEldritch ? '#d94b3d' : isDrained ? '#7e8fa3' : '#cfa666';

    return (
      <svg viewBox="0 0 260 340" className="w-full h-full">
        <defs>
          <linearGradient id={`bg_${fallbackKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={bgTop} />
            <stop offset="100%" stopColor={bgBot} />
          </linearGradient>
        </defs>
        <rect width="260" height="340" fill={`url(#bg_${fallbackKey})`} />
        {/* Folkloric ink halo */}
        <circle
          cx="130"
          cy="128"
          r={isEldritch ? 92 : 76}
          fill="none"
          stroke={accent}
          strokeWidth={isEldritch ? '1.8' : '1'}
          strokeDasharray={isEldritch ? '8 4' : '4 6'}
          opacity="0.45"
        />

        {/* Archetype-specific silhouette */}
        {fallbackKey.includes('zhao_noodle') && isEldritch ? (
          // 肉身鼎釜融合体
          <g>
            <path d="M 54 205 Q 130 180 206 205 L 195 322 L 65 322 Z" fill="#232229" stroke="#7d302a" strokeWidth="2.5" />
            <ellipse cx="130" cy="202" rx="76" ry="18" fill="#6e1d1a" stroke="#c94f42" strokeWidth="2" />
            <path d="M 85 186 Q 92 150 78 122 M 172 184 Q 186 146 168 112" stroke="#c9b6ac" strokeWidth="5" fill="none" opacity="0.45" strokeLinecap="round" />
            <ellipse cx="130" cy="136" rx="34" ry="42" fill="#b9bec4" stroke="#181214" strokeWidth="2.5" />
            <circle cx="116" cy="134" r="7" fill="#1f141b" />
            <circle cx="144" cy="134" r="7" fill="#1f141b" />
            <circle cx="116" cy="134" r="2" fill="#e8e2d8" />
            <circle cx="144" cy="134" r="2" fill="#e8e2d8" />
            <path d="M 118 158 Q 130 166 142 158" stroke="#7a1b1d" strokeWidth="4" fill="none" />
          </g>
        ) : fallbackKey.includes('geng_watchman') && isEldritch ? (
          // 鸣锣铜钟裂口怪
          <g>
            <path d="M 88 210 L 172 210 L 182 325 L 78 325 Z" fill="#222026" stroke="#5e4c38" strokeWidth="2" />
            <circle cx="130" cy="258" r="34" fill="#a8803c" stroke="#473314" strokeWidth="3" />
            <circle cx="130" cy="258" r="14" fill="#d9b264" />
            {/* Skeletal arms */}
            <path d="M 42 225 L 88 238 M 218 225 L 172 238" stroke="#d8cfc0" strokeWidth="6" strokeLinecap="round" />
            {/* Giant cracked bronze bell head */}
            <path d="M 80 185 Q 84 68 130 56 Q 176 68 180 185 Z" fill="#5e705c" stroke="#1b211a" strokeWidth="3" />
            <path d="M 88 138 L 106 128 L 122 144 L 140 126 L 158 142 L 172 134" stroke="#85181c" strokeWidth="8" fill="none" />
            <path d="M 102 136 L 106 146 M 126 135 L 130 146 M 150 135 L 154 146" stroke="#efe6d8" strokeWidth="3" />
          </g>
        ) : fallbackKey.includes('sun_doctor') && isEldritch ? (
          // 百草药屉缝合畸变态
          <g>
            <rect x="64" y="178" width="132" height="145" rx="4" fill="#3b261d" stroke="#855a3b" strokeWidth="2.5" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <g key={`${r}-${c}`}>
                  <rect x={74 + c * 39} y={188 + r * 43} width="33" height="35" fill="#543628" stroke="#24150e" strokeWidth="1.5" />
                  <circle cx={90.5 + c * 39} cy={205 + r * 43} r="3.5" fill="#d6b06a" />
                </g>
              ))
            )}
            <path d="M 118 225 Q 112 278 124 318 M 164 252 Q 176 286 168 320" stroke="#120e14" strokeWidth="5" fill="none" />
            <ellipse cx="130" cy="118" rx="34" ry="42" fill="#bfc4c9" stroke="#171214" strokeWidth="2.5" />
            <circle cx="116" cy="116" r="8" fill="#231722" />
            <circle cx="144" cy="116" r="8" fill="#231722" />
            <circle cx="116" cy="116" r="2" fill="#ede7dc" />
            <circle cx="144" cy="116" r="2" fill="#ede7dc" />
          </g>
        ) : fallbackKey.includes('sun_paper') && isEldritch ? (
          // 纸肉倒错体
          <g>
            <path d="M 78 196 L 182 196 L 194 328 L 66 328 Z" fill="#ded6ca" stroke="#523e2e" strokeWidth="2" />
            {/* Exposed bamboo splints */}
            <path d="M 88 224 L 172 224 M 84 258 L 176 258 M 80 292 L 180 292 M 130 196 L 130 326" stroke="#b8914f" strokeWidth="4" />
            {/* Blood paper shrine emerging from neck */}
            <path d="M 76 172 L 184 172 L 170 66 L 130 44 L 90 66 Z" fill="#8f1e1f" stroke="#d95848" strokeWidth="2.5" />
            <rect x="102" y="88" width="56" height="72" fill="#1c080a" stroke="#d6ad66" strokeWidth="1.5" />
            <circle cx="130" cy="116" r="12" fill="#e8cfa0" />
            <path d="M 114 156 Q 130 128 146 156 Z" fill="#c9a462" />
          </g>
        ) : fallbackKey.includes('shen_liang') && isEldritch ? (
          // 血肉连理畸变体
          <g>
            <rect x="46" y="182" width="168" height="92" fill="#1e3026" stroke="#5e4630" strokeWidth="4" />
            <path d="M 68 208 L 190 218 M 74 236 L 176 228" stroke="#b53b35" strokeWidth="3" strokeDasharray="8 5" />
            <rect x="58" y="274" width="144" height="54" fill="#543722" stroke="#291a0f" strokeWidth="2" />
            {/* Twin fused pale heads */}
            <ellipse cx="98" cy="126" rx="28" ry="36" fill="#c2c7cc" stroke="#181216" strokeWidth="2.5" />
            <ellipse cx="160" cy="140" rx="24" ry="30" fill="#c2c7cc" stroke="#181216" strokeWidth="2.5" />
            <circle cx="88" cy="124" r="6" fill="#1e131c" />
            <circle cx="108" cy="124" r="6" fill="#1e131c" />
            <circle cx="151" cy="138" r="5" fill="#1e131c" />
            <circle cx="169" cy="138" r="5" fill="#1e131c" />
          </g>
        ) : fallbackKey.includes('jiang_boatman') && isEldritch ? (
          // 水雾藤壶触手化摆渡体
          <g>
            {/* Mist tentacles */}
            <path d="M 62 330 Q 48 270 76 230 M 96 330 Q 82 280 104 240 M 164 330 Q 178 280 156 240 M 198 330 Q 214 270 184 230" stroke="#1f3138" strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M 76 176 L 184 176 L 194 275 L 66 275 Z" fill="#29393c" stroke="#141e21" strokeWidth="2.5" />
            {/* Barnacle clusters */}
            <circle cx="104" cy="206" r="10" fill="#c7d0cb" stroke="#52615d" strokeWidth="2" />
            <circle cx="156" cy="222" r="12" fill="#c7d0cb" stroke="#52615d" strokeWidth="2" />
            <circle cx="122" cy="244" r="8" fill="#a8b5b0" />
            {/* Conical bamboo hat + glowing eyes */}
            <path d="M 46 122 L 130 66 L 214 122 Z" fill="#5e4d33" stroke="#241c11" strokeWidth="2.5" />
            <ellipse cx="130" cy="144" rx="34" ry="26" fill="#121a1e" />
            <circle cx="116" cy="144" r="5" fill="#8ce0cf" />
            <circle cx="144" cy="144" r="5" fill="#8ce0cf" />
          </g>
        ) : fallbackKey.includes('zhijing_monk') && isEldritch ? (
          // 肉身骨塔佛龛（清醒悲悯）
          <g>
            {/* Halo of dozens of praying palms */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const a = (-75 + i * 25) * (Math.PI / 180);
              const x1 = 130 + Math.cos(a) * 58;
              const y1 = 195 + Math.sin(a) * 58;
              const x2 = 130 + Math.cos(a) * 102;
              const y2 = 195 + Math.sin(a) * 102;
              const lx1 = 130 - Math.cos(a) * 58;
              const lx2 = 130 - Math.cos(a) * 102;
              return (
                <g key={i} stroke="#e3d5be" strokeWidth="5" strokeLinecap="round" opacity="0.82">
                  <line x1={x1} y1={y1} x2={x2} y2={y2} />
                  <line x1={lx1} y1={y1} x2={lx2} y2={y2} />
                </g>
              );
            })}
            {/* Ochre kasaya robe */}
            <path d="M 74 196 L 186 196 L 198 330 L 62 330 Z" fill="#7d5222" stroke="#36220c" strokeWidth="2.5" />
            <path d="M 88 196 L 164 330" stroke="#c99546" strokeWidth="9" opacity="0.7" />
            {/* Layered White Bone Pagoda Head */}
            <polygon points="82,174 178,174 166,136 94,136" fill="#e8e1d5" stroke="#52463a" strokeWidth="2" />
            <polygon points="94,134 166,134 156,100 104,100" fill="#f0eae0" stroke="#52463a" strokeWidth="2" />
            <polygon points="106,98 154,98 144,68 116,68" fill="#f7f3ec" stroke="#52463a" strokeWidth="2" />
            <polygon points="130,36 142,68 118,68" fill="#e3b659" stroke="#6e4e18" strokeWidth="1.5" />
            {/* Lucid warm golden compassionate eyes */}
            <circle cx="116" cy="156" r="5" fill="#f2c45a" />
            <circle cx="144" cy="156" r="5" fill="#f2c45a" />
          </g>
        ) : (
          // Stage 0 (Normal) & Stage 1 (Pale Drained with heavy dark circles)
          <g>
            {/* Shoulders & traditional Republic-era attire */}
            <path
              d="M 56 335 C 62 246 86 210 130 210 C 174 210 198 246 204 335 Z"
              fill={
                isDrained
                  ? '#343840'
                  : fallbackKey.includes('zhijing')
                    ? '#855622'
                    : fallbackKey.includes('zhao')
                      ? '#2d4663'
                      : fallbackKey.includes('boatman')
                        ? '#5e5038'
                        : '#3d362e'
              }
              stroke="#16110e"
              strokeWidth="2.5"
            />
            <path d="M 114 212 L 130 250 L 146 212" fill="none" stroke={accent} strokeWidth="3" />
            {/* Neck & Head */}
            <rect x="116" y="176" width="28" height="36" fill={isDrained ? '#b2b8be' : '#ddb896'} />
            <ellipse
              cx="130"
              cy="132"
              rx="42"
              ry="52"
              fill={isDrained ? '#c4c9cf' : '#ebd0b3'}
              stroke="#1a1412"
              strokeWidth="2.5"
            />
            {/* Hair / Hat */}
            {fallbackKey.includes('boatman') ? (
              <path d="M 52 106 L 130 56 L 208 106 Z" fill="#6b583a" stroke="#241c11" strokeWidth="2.5" />
            ) : !fallbackKey.includes('zhijing') ? (
              <path d="M 88 122 C 88 74 172 74 172 122 C 154 102 106 102 88 122 Z" fill="#1d1a21" />
            ) : null}
            {/* Eyes */}
            {isDrained ? (
              <>
                <ellipse cx="112" cy="132" rx="11" ry="8" fill="#2c2230" opacity="0.88" />
                <ellipse cx="148" cy="132" rx="11" ry="8" fill="#2c2230" opacity="0.88" />
                <circle cx="112" cy="132" r="2.5" fill="#f0ebe4" />
                <circle cx="148" cy="132" r="2.5" fill="#f0ebe4" />
                <path d="M 118 162 Q 130 156 142 162" stroke="#662428" strokeWidth="2.5" fill="none" />
              </>
            ) : (
              <>
                <circle cx="112" cy="132" r="4" fill="#1c1618" />
                <circle cx="148" cy="132" r="4" fill="#1c1618" />
                <path d="M 116 158 Q 130 166 144 158" stroke="#9e624d" strokeWidth="2.5" fill="none" />
              </>
            )}
          </g>
        )}

        {/* Quiet corner seal */}
        <text x="130" y="328" textAnchor="middle" fill={accent} fontSize="11" letterSpacing="3" opacity="0.85">
          {isEldritch ? '禁忌畸变态' : isDrained ? '阳气虚耗态' : '表世界常态'}
        </text>
      </svg>
    );
  }

  // === 3. Scene Preview Cards for 3-in-1 Scene Encyclopedia ===
  if (fallbackKey.startsWith('scene_')) {
    const isSpirit = fallbackKey.endsWith('_spirit');
    return (
      <svg viewBox="0 0 360 200" className="w-full h-full">
        <defs>
          <linearGradient id={`sc_${fallbackKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isSpirit ? '#260b0f' : '#2f2922'} />
            <stop offset="100%" stopColor={isSpirit ? '#120709' : '#18130e'} />
          </linearGradient>
        </defs>
        <rect width="360" height="200" fill={`url(#sc_${fallbackKey})`} />
        {/* Moon / Crimson Seal Sun */}
        <circle cx="288" cy="48" r="22" fill={isSpirit ? '#a82925' : '#e0c694'} opacity="0.72" />
        {/* Layered Jiangnan Eaves & Pagoda Silhouette */}
        <path
          d="M 0 152 L 32 152 L 32 104 L 18 104 L 68 78 L 118 104 L 104 104 L 104 152 L 154 152 L 154 92 L 138 92 L 192 64 L 246 92 L 230 92 L 230 152 L 280 152 L 280 112 L 268 112 L 314 88 L 360 112 L 360 200 L 0 200 Z"
          fill={isSpirit ? '#1c0c10' : '#1e1813'}
          stroke={isSpirit ? '#8f2c2a' : '#856946'}
          strokeWidth="1.5"
        />
        {/* Hanging lantern glows */}
        <circle cx="88" cy="116" r="5" fill={isSpirit ? '#f2ece4' : '#f2a449'} />
        <circle cx="212" cy="108" r="5" fill={isSpirit ? '#d93d34' : '#f2a449'} />
        {/* Canal reflection lines */}
        <path d="M 24 176 L 146 176 M 188 184 L 324 184" stroke={isSpirit ? '#822828' : '#7a6346'} strokeWidth="1.5" opacity="0.5" />
        <text x="16" y="28" fill={isSpirit ? '#e39084' : '#d6ba8b'} fontSize="11" letterSpacing="2">
          {isSpirit ? '里世界 · 民俗真相考据' : '表世界 · 2.5D 立体古镇'}
        </text>
      </svg>
    );
  }

  // === 4. Items & Equipment Hand-Crafted Chinese Folklore Emblem ===
  const glyph = label.slice(0, 1) || '物';
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full bg-[#16100c]">
      <rect x="6" y="6" width="108" height="108" rx="6" fill="#1d1510" stroke="#997748" strokeWidth="1.5" />
      <rect x="12" y="12" width="96" height="96" rx="4" fill="none" stroke="#6e5332" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="60" cy="56" r="28" fill="#120d0a" stroke="#cfa45f" strokeWidth="1.5" />
      <text x="60" y="66" textAnchor="middle" fill="#ecd29d" fontSize="30" fontWeight="bold">
        {glyph}
      </text>
    </svg>
  );
};
