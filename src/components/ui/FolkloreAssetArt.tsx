import React, { useEffect, useState } from 'react';
import { picture, assetKey } from '../../data/artBook';
import { AssetEntry, LinExpression } from '../../data/assetRegistry';
import { getLinExpressionDataUrl, getLinFullBodyCutoutDataUrl } from '../../engine/chromaKey.utils';

interface FolkloreAssetArtProps { asset: AssetEntry; alt?: string; className?: string; imgStyle?: React.CSSProperties; }
const LIN_EXPRS = new Set<string>(['neutral', 'alert', 'shocked', 'sad', 'determined']);

export const FolkloreAssetArt: React.FC<FolkloreAssetArtProps> = ({ asset, alt, className = 'w-full h-full object-cover', imgStyle }) => {
  const [tier, setTier] = useState<0 | 1 | 2>(0);
  const [linUrl, setLinUrl] = useState<string | null>(null);
  const [fullBodyUrl, setFullBodyUrl] = useState<string | null>(null);
  const linExpr = asset.fallbackKey.startsWith('lin_') ? asset.fallbackKey.slice(4) : '';
  const isLinExpr = LIN_EXPRS.has(linExpr), isFullBody = asset.fallbackKey === 'lin_fullbody';
  const override = picture(assetKey(asset.externalUrl));

  useEffect(() => { setTier(0); }, [asset.externalUrl, asset.generatedUrl, asset.fallbackKey]);
  useEffect(() => {
    if (!isLinExpr) { setLinUrl(null); return; }
    let alive = true;
    getLinExpressionDataUrl(linExpr as LinExpression).then((u) => { if (alive) setLinUrl(u); }).catch(() => { if (alive) setLinUrl(null); });
    return () => { alive = false; };
  }, [isLinExpr, linExpr]);
  useEffect(() => {
    if (!isFullBody) { setFullBodyUrl(null); return; }
    let alive = true;
    getLinFullBodyCutoutDataUrl(override || asset.generatedUrl).then((u) => { if (alive) setFullBodyUrl(u); }).catch(() => { if (alive) setFullBodyUrl(null); });
    return () => { alive = false; };
  }, [isFullBody, override, asset.generatedUrl]);

  const activeUrl = (isFullBody && fullBodyUrl ? fullBodyUrl : null) || (tier === 0 && override) || (isLinExpr && linUrl ? linUrl : null) ||
    (tier === 0 && 'lingfoArt' in globalThis ? asset.generatedUrl : tier === 0 ? asset.externalUrl : tier === 1 && asset.generatedUrl ? asset.generatedUrl : null);

  if (activeUrl) {
    return (
      <div
        className={`w-full h-full overflow-hidden flex items-center justify-center ${isLinExpr ? 'bg-gradient-to-b from-[#231b15] via-[#1a1410] to-[#0f0b09]' : ''}`}
        style={isFullBody ? { background: 'radial-gradient(ellipse at 50% 48%, rgba(204,162,96,0.18) 0%, rgba(62,92,98,0.09) 42%, rgba(14,18,22,0) 74%)' } : undefined}
      >
        <img src={activeUrl} alt={alt ?? asset.label} referrerPolicy="no-referrer" style={imgStyle}
          className={isFullBody ? 'w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.82)]' : className}
          onError={() => setTier(tier === 0 && asset.generatedUrl ? 1 : 2)} />
      </div>
    );
  }
  return (
    <div className={`w-full h-full flex items-center justify-center overflow-hidden ${className}`} style={imgStyle}>
      <FolkloreSvgFallback fallbackKey={asset.fallbackKey} label={alt ?? asset.label} />
    </div>
  );
};

const FolkloreSvgFallback: React.FC<{ fallbackKey: string; label: string }> = ({ fallbackKey, label }) => {
  if (fallbackKey === 'black_cat') {
    return (
      <svg viewBox="0 0 240 300" className="w-full h-full bg-[#14100d]">
        <defs><radialGradient id="catGlow" cx="50%" cy="42%" r="55%"><stop offset="0%" stopColor="#3b2b1d" /><stop offset="100%" stopColor="#120d0a" /></radialGradient></defs>
        <rect width="240" height="300" fill="url(#catGlow)" />
        <circle cx="120" cy="115" r="78" fill="none" stroke="#8a6c44" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
        <path d="M75 110L66 56L105 84Q120 78 135 84L174 56L165 110C175 142 162 178 148 192L164 268H76L92 192C78 178 65 142 75 110Z" fill="#121116" stroke="#473c32" strokeWidth="2" />
        <ellipse cx="99" cy="126" rx="13" ry="8" fill="#8ce896" /><ellipse cx="141" cy="126" rx="13" ry="8" fill="#8ce896" />
        <rect x="97" y="119" width="4" height="14" rx="2" fill="#0d0c10" /><rect x="139" y="119" width="4" height="14" rx="2" fill="#0d0c10" />
        <path d="M88 188Q120 202 152 188" fill="none" stroke="#962c26" strokeWidth="7" strokeLinecap="round" />
        <circle cx="120" cy="204" r="11" fill="#d4a44e" stroke="#5c3e18" strokeWidth="2" />
        <path d="M113 206H127" stroke="#36220c" strokeWidth="2" />
        <text x="120" y="286" textAnchor="middle" fill="#baa078" fontSize="13" letterSpacing="4">玄猫灵伴</text>
      </svg>
    );
  }

  if (fallbackKey.startsWith('npc_')) {
    const stage = Number(fallbackKey.slice(fallbackKey.lastIndexOf('_') + 1)) as 0 | 1 | 2;
    const isEldritch = stage === 2, isDrained = stage === 1;
    const bgTop = isEldritch ? '#2a0d10' : isDrained ? '#191d22' : '#261e16';
    const accent = isEldritch ? '#d94b3d' : isDrained ? '#7e8fa3' : '#cfa666';

    const renderEldritchBody = () => {
      if (fallbackKey.includes('zhao_noodle')) {
        return (
          <g>
            <path d="M54 205Q130 180 206 205L195 322H65Z" fill="#232229" stroke="#7d302a" strokeWidth="2.5" />
            <ellipse cx="130" cy="202" rx="76" ry="18" fill="#6e1d1a" stroke="#c94f42" strokeWidth="2" />
            <path d="M85 186Q92 150 78 122M172 184Q186 146 168 112" stroke="#c9b6ac" strokeWidth="5" fill="none" opacity="0.45" strokeLinecap="round" />
            <ellipse cx="130" cy="136" rx="34" ry="42" fill="#b9bec4" stroke="#181214" strokeWidth="2.5" />
            <circle cx="116" cy="134" r="7" fill="#1f141b" /><circle cx="144" cy="134" r="7" fill="#1f141b" />
            <circle cx="116" cy="134" r="2" fill="#e8e2d8" /><circle cx="144" cy="134" r="2" fill="#e8e2d8" />
            <path d="M118 158Q130 166 142 158" stroke="#7a1b1d" strokeWidth="4" fill="none" />
          </g>
        );
      }
      if (fallbackKey.includes('geng_watchman')) {
        return (
          <g>
            <path d="M88 210H172L182 325H78Z" fill="#222026" stroke="#5e4c38" strokeWidth="2" />
            <circle cx="130" cy="258" r="34" fill="#a8803c" stroke="#473314" strokeWidth="3" /><circle cx="130" cy="258" r="14" fill="#d9b264" />
            <path d="M42 225L88 238M218 225L172 238" stroke="#d8cfc0" strokeWidth="6" strokeLinecap="round" />
            <path d="M80 185Q84 68 130 56Q176 68 180 185Z" fill="#5e705c" stroke="#1b211a" strokeWidth="3" />
            <path d="M88 138L106 128L122 144L140 126L158 142L172 134" stroke="#85181c" strokeWidth="8" fill="none" />
            <path d="M102 136L106 146M126 135L130 146M150 135L154 146" stroke="#efe6d8" strokeWidth="3" />
          </g>
        );
      }
      if (fallbackKey.includes('sun_doctor')) {
        return (
          <g>
            <rect x="64" y="178" width="132" height="145" rx="4" fill="#3b261d" stroke="#855a3b" strokeWidth="2.5" />
            {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
              <g key={`${r}-${c}`}><rect x={74 + c * 39} y={188 + r * 43} width="33" height="35" fill="#543628" stroke="#24150e" strokeWidth="1.5" /><circle cx={90.5 + c * 39} cy={205 + r * 43} r="3.5" fill="#d6b06a" /></g>
            )))}
            <path d="M118 225Q112 278 124 318M164 252Q176 286 168 320" stroke="#120e14" strokeWidth="5" fill="none" />
            <ellipse cx="130" cy="118" rx="34" ry="42" fill="#bfc4c9" stroke="#171214" strokeWidth="2.5" />
            <circle cx="116" cy="116" r="8" fill="#231722" /><circle cx="144" cy="116" r="8" fill="#231722" />
            <circle cx="116" cy="116" r="2" fill="#ede7dc" /><circle cx="144" cy="116" r="2" fill="#ede7dc" />
          </g>
        );
      }
      if (fallbackKey.includes('sun_paper')) {
        return (
          <g>
            <path d="M78 196H182L194 328H66Z" fill="#ded6ca" stroke="#523e2e" strokeWidth="2" />
            <path d="M88 224H172M84 258H176M80 292H180M130 196V326" stroke="#b8914f" strokeWidth="4" />
            <path d="M76 172H184L170 66L130 44L90 66Z" fill="#8f1e1f" stroke="#d95848" strokeWidth="2.5" />
            <rect x="102" y="88" width="56" height="72" fill="#1c080a" stroke="#d6ad66" strokeWidth="1.5" />
            <circle cx="130" cy="116" r="12" fill="#e8cfa0" /><path d="M114 156Q130 128 146 156Z" fill="#c9a462" />
          </g>
        );
      }
      if (fallbackKey.includes('shen_liang')) {
        return (
          <g>
            <rect x="46" y="182" width="168" height="92" fill="#1e3026" stroke="#5e4630" strokeWidth="4" />
            <path d="M68 208L190 218M74 236L176 228" stroke="#b53b35" strokeWidth="3" strokeDasharray="8 5" />
            <rect x="58" y="274" width="144" height="54" fill="#543722" stroke="#291a0f" strokeWidth="2" />
            <ellipse cx="98" cy="126" rx="28" ry="36" fill="#c2c7cc" stroke="#181216" strokeWidth="2.5" />
            <ellipse cx="160" cy="140" rx="24" ry="30" fill="#c2c7cc" stroke="#181216" strokeWidth="2.5" />
            <circle cx="88" cy="124" r="6" fill="#1e131c" /><circle cx="108" cy="124" r="6" fill="#1e131c" />
            <circle cx="151" cy="138" r="5" fill="#1e131c" /><circle cx="169" cy="138" r="5" fill="#1e131c" />
          </g>
        );
      }
      if (fallbackKey.includes('jiang_boatman')) {
        return (
          <g>
            <path d="M62 330Q48 270 76 230M96 330Q82 280 104 240M164 330Q178 280 156 240M198 330Q214 270 184 230" stroke="#1f3138" strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M76 176H184L194 275H66Z" fill="#29393c" stroke="#141e21" strokeWidth="2.5" />
            <circle cx="104" cy="206" r="10" fill="#c7d0cb" stroke="#52615d" strokeWidth="2" />
            <circle cx="156" cy="222" r="12" fill="#c7d0cb" stroke="#52615d" strokeWidth="2" />
            <circle cx="122" cy="244" r="8" fill="#a8b5b0" />
            <path d="M46 122L130 66L214 122Z" fill="#5e4d33" stroke="#241c11" strokeWidth="2.5" />
            <ellipse cx="130" cy="144" rx="34" ry="26" fill="#121a1e" />
            <circle cx="116" cy="144" r="5" fill="#8ce0cf" /><circle cx="144" cy="144" r="5" fill="#8ce0cf" />
          </g>
        );
      }
      return (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const a = ((-75 + i * 25) * Math.PI) / 180;
            const ca = Math.cos(a), sa = Math.sin(a);
            return (
              <g key={i} stroke="#e3d5be" strokeWidth="5" strokeLinecap="round" opacity="0.82">
                <line x1={130 + ca * 58} y1={195 + sa * 58} x2={130 + ca * 102} y2={195 + sa * 102} />
                <line x1={130 - ca * 58} y1={195 + sa * 58} x2={130 - ca * 102} y2={195 + sa * 102} />
              </g>
            );
          })}
          <path d="M74 196H186L198 330H62Z" fill="#7d5222" stroke="#36220c" strokeWidth="2.5" />
          <path d="M88 196L164 330" stroke="#c99546" strokeWidth="9" opacity="0.7" />
          <polygon points="82,174 178,174 166,136 94,136" fill="#e8e1d5" stroke="#52463a" strokeWidth="2" />
          <polygon points="94,134 166,134 156,100 104,100" fill="#f0eae0" stroke="#52463a" strokeWidth="2" />
          <polygon points="106,98 154,98 144,68 116,68" fill="#f7f3ec" stroke="#52463a" strokeWidth="2" />
          <polygon points="130,36 142,68 118,68" fill="#e3b659" stroke="#6e4e18" strokeWidth="1.5" />
          <circle cx="116" cy="156" r="5" fill="#f2c45a" /><circle cx="144" cy="156" r="5" fill="#f2c45a" />
        </g>
      );
    };

    const robeFill = isDrained ? '#343840' : fallbackKey.includes('zhijing') ? '#855622' : fallbackKey.includes('zhao') ? '#2d4663' : fallbackKey.includes('boatman') ? '#5e5038' : '#3d362e';
    return (
      <svg viewBox="0 0 260 340" className="w-full h-full">
        <defs><linearGradient id={`bg_${fallbackKey}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={bgTop} /><stop offset="100%" stopColor="#0f0b09" /></linearGradient></defs>
        <rect width="260" height="340" fill={`url(#bg_${fallbackKey})`} />
        <circle cx="130" cy="128" r={isEldritch ? 92 : 76} fill="none" stroke={accent} strokeWidth={isEldritch ? '1.8' : '1'} strokeDasharray={isEldritch ? '8 4' : '4 6'} opacity="0.45" />
        {isEldritch ? renderEldritchBody() : (
          <g>
            <path d="M56 335C62 246 86 210 130 210C174 210 198 246 204 335Z" fill={robeFill} stroke="#16110e" strokeWidth="2.5" />
            <path d="M114 212L130 250L146 212" fill="none" stroke={accent} strokeWidth="3" />
            <rect x="116" y="176" width="28" height="36" fill={isDrained ? '#b2b8be' : '#ddb896'} />
            <ellipse cx="130" cy="132" rx="42" ry="52" fill={isDrained ? '#c4c9cf' : '#ebd0b3'} stroke="#1a1412" strokeWidth="2.5" />
            {fallbackKey.includes('boatman') ? <path d="M52 106L130 56L208 106Z" fill="#6b583a" stroke="#241c11" strokeWidth="2.5" /> : !fallbackKey.includes('zhijing') && <path d="M88 122C88 74 172 74 172 122C154 102 106 102 88 122Z" fill="#1d1a21" />}
            {isDrained ? (
              <>
                <ellipse cx="112" cy="132" rx="11" ry="8" fill="#2c2230" opacity="0.88" /><ellipse cx="148" cy="132" rx="11" ry="8" fill="#2c2230" opacity="0.88" />
                <circle cx="112" cy="132" r="2.5" fill="#f0ebe4" /><circle cx="148" cy="132" r="2.5" fill="#f0ebe4" />
                <path d="M118 162Q130 156 142 162" stroke="#662428" strokeWidth="2.5" fill="none" />
              </>
            ) : (
              <>
                <circle cx="112" cy="132" r="4" fill="#1c1618" /><circle cx="148" cy="132" r="4" fill="#1c1618" />
                <path d="M116 158Q130 166 144 158" stroke="#9e624d" strokeWidth="2.5" fill="none" />
              </>
            )}
          </g>
        )}
        <text x="130" y="328" textAnchor="middle" fill={accent} fontSize="11" letterSpacing="3" opacity="0.85">
          {['表世界常态', '阳气虚耗态', '禁忌畸变态'][stage]}
        </text>
      </svg>
    );
  }

  if (fallbackKey.startsWith('scene_')) {
    const isSpirit = fallbackKey.endsWith('_spirit');
    return (
      <svg viewBox="0 0 360 200" className="w-full h-full">
        <defs><linearGradient id={`sc_${fallbackKey}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={isSpirit ? '#260b0f' : '#2f2922'} /><stop offset="100%" stopColor={isSpirit ? '#120709' : '#18130e'} /></linearGradient></defs>
        <rect width="360" height="200" fill={`url(#sc_${fallbackKey})`} />
        <circle cx="288" cy="48" r="22" fill={isSpirit ? '#a82925' : '#e0c694'} opacity="0.72" />
        <path d="M0 152H32V104H18L68 78L118 104H104V152H154V92H138L192 64L246 92H230V152H280V112H268L314 88L360 112V200H0Z" fill={isSpirit ? '#1c0c10' : '#1e1813'} stroke={isSpirit ? '#8f2c2a' : '#856946'} strokeWidth="1.5" />
        <circle cx="88" cy="116" r="5" fill={isSpirit ? '#f2ece4' : '#f2a449'} /><circle cx="212" cy="108" r="5" fill={isSpirit ? '#d93d34' : '#f2a449'} />
        <path d="M24 176H146M188 184H324" stroke={isSpirit ? '#822828' : '#7a6346'} strokeWidth="1.5" opacity="0.5" />
        <text x="16" y="28" fill={isSpirit ? '#e39084' : '#d6ba8b'} fontSize="11" letterSpacing="2">{isSpirit ? '里世界 · 民俗真相考据' : '表世界 · 2.5D 立体古镇'}</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full bg-[#16100c]">
      <rect x="6" y="6" width="108" height="108" rx="6" fill="#1d1510" stroke="#997748" strokeWidth="1.5" />
      <rect x="12" y="12" width="96" height="96" rx="4" fill="none" stroke="#6e5332" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="60" cy="56" r="28" fill="#120d0a" stroke="#cfa45f" strokeWidth="1.5" />
      <text x="60" y="66" textAnchor="middle" fill="#ecd29d" fontSize="30" fontWeight="bold">{label.slice(0, 1) || '物'}</text>
    </svg>
  );
};
