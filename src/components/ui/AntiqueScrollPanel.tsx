import React from 'react';

interface AntiqueScrollPanelProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'bronze' | 'crimson';
  sealText?: string;
  sealPosition?: 'top-right' | 'bottom-right';
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

const CORNER_POSITIONS = [
  'top-1.5 left-1.5',
  'top-1.5 right-1.5 -scale-x-100',
  'bottom-1.5 left-1.5 -scale-y-100',
  'bottom-1.5 right-1.5 -scale-x-100 -scale-y-100',
];

const RICE_PAPER_BG =
  'radial-gradient(ellipse at 18% 12%, rgba(212,175,112,0.065), transparent 55%), radial-gradient(ellipse at 85% 88%, rgba(164,52,44,0.055), transparent 52%), repeating-linear-gradient(0deg, rgba(235,214,176,0.018) 0px, rgba(235,214,176,0.018) 1px, transparent 1px, transparent 4px)';

export const AntiqueScrollPanel: React.FC<AntiqueScrollPanelProps> = ({
  children,
  className = '',
  variant = 'bronze',
  sealText,
  sealPosition = 'bottom-right',
  onClick,
}) => {
  const isCrimson = variant === 'crimson';
  const stroke = isCrimson ? '#c96256' : '#c9a366';
  const outerBorder = isCrimson ? 'border-[#9e3e36]/85' : 'border-[#9f7d4d]/80';
  const innerBorder = isCrimson ? 'border-[#c86155]/30' : 'border-[#d6b174]/26';
  const baseBg = isCrimson ? 'bg-[#170c0c]/96' : 'bg-[#13100d]/96';

  return (
    <div
      onClick={onClick}
      className={`relative rounded-[4px] border ${outerBorder} ${baseBg} shadow-[0_22px_68px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(242,213,156,0.16)] ${className}`}
      style={{ backgroundImage: RICE_PAPER_BG }}
    >
      {/* Inner gilded hairline frame */}
      <div
        className={`pointer-events-none absolute inset-[5px] rounded-[2px] border ${innerBorder}`}
        aria-hidden="true"
      />
      {/* Four ornate SVG Chinese bronze fretwork corners (四角青铜回纹雕花) */}
      {CORNER_POSITIONS.map((pos) => (
        <svg
          key={pos}
          width="22"
          height="22"
          viewBox="0 0 22 22"
          fill="none"
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 opacity-85 ${pos}`}
        >
          <path d="M1 21V1H21" stroke={stroke} strokeWidth="1.5" />
          <path d="M4.5 16V4.5H16" stroke={stroke} strokeWidth="1" strokeOpacity="0.68" />
          <path d="M4.5 9.5H9.5V4.5" stroke={stroke} strokeWidth="1" strokeOpacity="0.85" />
          <rect x="6.5" y="6.5" width="2" height="2" fill={stroke} fillOpacity="0.72" />
        </svg>
      ))}
      {/* Subtle vermilion cinnabar seal watermark */}
      {sealText && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-10 select-none flex items-center justify-center w-8 h-8 rounded-[2px] border border-[#b83b32]/55 bg-[#6e1a16]/25 text-[#d15247]/70 text-[13px] font-bold leading-none shadow-[inset_0_0_6px_rgba(184,59,50,0.3)] ${
            sealPosition === 'top-right' ? 'top-3 right-14 rotate-[-4deg]' : 'bottom-3 right-4 rotate-[5deg]'
          }`}
        >
          {sealText}
        </div>
      )}
      {children}
    </div>
  );
};
