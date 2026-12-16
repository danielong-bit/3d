import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';

/**
 * Purely non-interactive (pointer-events-none) cinematic 2.5D screen atmosphere layer:
 * 1. Subtle edge vignette + whisper-light film grain (never blurs WebGL canvas).
 * 2. 0.35s cyan-crimson ink ripple burst expanding outward whenever [Q] Spirit Vision toggles.
 * 3. Slow breathing dark-crimson heartbeat edge warning whenever Yang Fire drops below 30%.
 */
export const AtmosphereOverlay: React.FC = () => {
  const { state } = useGameStore();
  const prevSpiritRef = useRef(state.isSpiritVision);
  const [rippleBurst, setRippleBurst] = useState<{ id: number; toSpirit: boolean } | null>(null);

  useEffect(() => {
    if (prevSpiritRef.current === state.isSpiritVision) return;
    const toSpirit = state.isSpiritVision;
    prevSpiritRef.current = toSpirit;
    const id = Date.now();
    setRippleBurst({ id, toSpirit });
    const t = window.setTimeout(() => {
      setRippleBurst((cur) => (cur && cur.id === id ? null : cur));
    }, 390);
    return () => window.clearTimeout(t);
  }, [state.isSpiritVision]);

  const yangRatio = state.maxYang > 0 ? state.yang / state.maxYang : 1;
  const isLowYang = yangRatio < 0.3;

  return (
    <div className="fixed inset-0 pointer-events-none z-[12] overflow-hidden" aria-hidden="true">
      {/* 1. Subtle cinematic dark-corner vignette framing midground protagonist & lanterns */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: state.isSpiritVision
            ? 'radial-gradient(ellipse at 50% 48%, transparent 44%, rgba(28, 6, 10, 0.42) 78%, rgba(10, 2, 4, 0.78) 100%)'
            : state.weather === 'rain' || state.weather === 'ash'
              ? 'radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(12, 14, 18, 0.36) 82%, rgba(6, 7, 10, 0.68) 100%)'
              : 'radial-gradient(ellipse at 50% 50%, transparent 56%, rgba(20, 14, 10, 0.24) 84%, rgba(10, 7, 5, 0.52) 100%)',
        }}
      />

      {/* Fine subtle film grain (composited statically at low opacity, zero canvas blur) */}
      <div className="absolute inset-0 film-grain-overlay opacity-[0.055] mix-blend-overlay" />

      {/* 2. Low-Yang (<30%) slow crimson heartbeat edge pressure */}
      {isLowYang && (
        <div
          className="absolute inset-0 anim-low-yang-heartbeat"
          style={{
            boxShadow:
              'inset 0 0 115px rgba(156, 20, 24, 0.68), inset 0 0 36px rgba(84, 8, 12, 0.85)',
          }}
        />
      )}

      {/* 3. [Q] Spirit Vision 0.35s Cyan-Crimson Ink Ripple expanding from Black Cat's position */}
      {rippleBurst && (
        <div key={rippleBurst.id} className="absolute inset-0">
          {/* Subtle chromatic tint flash */}
          <div
            className="absolute inset-0 anim-spirit-flash"
            style={{
              background: rippleBurst.toSpirit
                ? 'radial-gradient(circle at 46% 62%, rgba(84, 212, 198, 0.24), rgba(168, 28, 34, 0.32) 60%, rgba(16, 4, 6, 0.55) 100%)'
                : 'radial-gradient(circle at 46% 62%, rgba(242, 206, 134, 0.22), rgba(112, 152, 168, 0.16) 65%, transparent 100%)',
            }}
          />

          {/* Primary expanding ink ring */}
          <div
            className="absolute anim-spirit-ripple rounded-full"
            style={{
              left: '46%',
              top: '63%',
              width: '58vmax',
              height: '58vmax',
              border: rippleBurst.toSpirit
                ? '5px solid rgba(196, 44, 52, 0.85)'
                : '4px solid rgba(226, 194, 126, 0.72)',
              boxShadow: rippleBurst.toSpirit
                ? '0 0 42px rgba(96, 224, 200, 0.65), inset 0 0 36px rgba(168, 24, 34, 0.65)'
                : '0 0 36px rgba(240, 210, 146, 0.45), inset 0 0 28px rgba(120, 180, 190, 0.35)',
            }}
          />

          {/* Secondary inner cyan cat-eye ring */}
          <div
            className="absolute anim-spirit-ripple rounded-full"
            style={{
              left: '46%',
              top: '63%',
              width: '36vmax',
              height: '36vmax',
              animationDelay: '0.04s',
              border: rippleBurst.toSpirit
                ? '2px solid rgba(112, 232, 210, 0.82)'
                : '2px solid rgba(248, 234, 196, 0.65)',
            }}
          />
        </div>
      )}
    </div>
  );
};
