import React from 'react';
import { JewelCaseStyle } from '../../types/widgets';

interface JewelCaseArtProps {
  coverArtUrl: string | null;
  title?: string;
  artist?: string;
  variant?: JewelCaseStyle;
  className?: string;
  isActive?: boolean;
}

/**
 * Photorealistic transparent polycarbonate CD Jewel Case (Kartonet).
 * Features:
 * - Translucent ribbed acrylic left hinge spine with top/bottom hinge pins
 * - Corner/edge plastic retaining clips (tabs)
 * - Diagonal glass specular gloss reflection
 * - Realistic silver iridescent blank Compact Disc when coverArtUrl is absent
 */
export const JewelCaseArt: React.FC<JewelCaseArtProps> = ({
  coverArtUrl,
  title,
  artist,
  variant = 'classic',
  className = '',
  isActive = true,
}) => {
  const isSmoked = variant === 'smoked';

  return (
    <div
      className={`relative aspect-[1.135/1] w-full rounded-[5px] select-none overflow-hidden ${className}`}
      style={{
        background: isSmoked
          ? 'linear-gradient(145deg, rgba(32,36,44,0.88) 0%, rgba(12,14,18,0.94) 100%)'
          : 'linear-gradient(145deg, rgba(255,255,255,0.22) 0%, rgba(180,195,215,0.08) 45%, rgba(20,24,30,0.45) 100%)',
        boxShadow: isActive
          ? '0 18px 34px -8px rgba(0,0,0,0.85), 0 4px 12px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.75)'
          : '0 10px 20px -6px rgba(0,0,0,0.75), inset 0 1px 1px rgba(255,255,255,0.3), inset 0 -1px 2px rgba(0,0,0,0.7)',
        border: isSmoked
          ? '1px solid rgba(180,195,220,0.24)'
          : '1px solid rgba(255,255,255,0.34)',
      }}
    >
      {/* Outer Clear Acrylic Bevel Frame */}
      <div className="relative w-full h-full flex p-[2.5%]">
        {/* LEFT RIBBED ACRYLIC HINGE SPINE */}
        <div
          className="relative w-[10.5%] h-full shrink-0 rounded-l-[2px] overflow-hidden border-r"
          style={{
            borderColor: isSmoked ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.28)',
            background: isSmoked
              ? 'linear-gradient(90deg, rgba(16,18,22,0.92) 0%, rgba(44,48,58,0.78) 45%, rgba(12,14,18,0.95) 100%)'
              : 'linear-gradient(90deg, rgba(220,232,248,0.26) 0%, rgba(255,255,255,0.12) 38%, rgba(20,24,32,0.45) 78%, rgba(255,255,255,0.2) 100%)',
          }}
        >
          {/* Fine Horizontal Ribbed Ridges */}
          <div
            className="absolute inset-0 opacity-75"
            style={{
              backgroundImage:
                'repeating-linear-gradient(180deg, rgba(255,255,255,0.26) 0px, rgba(255,255,255,0.26) 1.5px, rgba(0,0,0,0.42) 1.5px, rgba(0,0,0,0.42) 3.5px)',
            }}
          />
          {/* Top & Bottom Acrylic Hinge Pins */}
          <div className="absolute top-[7%] left-[18%] right-[18%] h-[4.5%] rounded-[1px] bg-white/30 shadow-inner border border-white/25" />
          <div className="absolute bottom-[7%] left-[18%] right-[18%] h-[4.5%] rounded-[1px] bg-white/30 shadow-inner border border-white/25" />
          {/* Spine Vertical Specular Highlight */}
          <div
            className="absolute inset-y-0 left-[22%] w-[20%] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.28) 100%)',
            }}
          />
        </div>

        {/* MAIN SQUARE COVER BAY */}
        <div
          className="relative flex-1 h-full overflow-hidden rounded-r-[2px]"
          style={{
            background: '#0d0f13',
            boxShadow: 'inset 1px 0 3px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.12)',
          }}
        >
          {coverArtUrl ? (
            <img
              src={coverArtUrl}
              alt={title || 'Album Cover'}
              draggable={false}
              className="w-full h-full object-cover select-none"
            />
          ) : (
            /* REALISTIC BLANK SILVER COMPACT DISC INSIDE CLEAR TRAY */
            <div className="relative w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_50%,#1d2129_0%,#0c0e12_72%,#07080a_100%)]">
              {/* Molded Dark Tray Corner Rings */}
              <div className="absolute inset-[4%] rounded-full border border-white/[0.06]" />

              {/* Compact Disc Body */}
              <div
                className="relative w-[84%] h-[84%] rounded-full flex items-center justify-center"
                style={{
                  background: `
                    conic-gradient(
                      from 25deg,
                      #e2e8f0 0deg,
                      #94a3b8 32deg,
                      #f8fafc 58deg,
                      #a5f3fc 88deg,
                      #e0e7ff 115deg,
                      #cbd5e1 148deg,
                      #64748b 182deg,
                      #f1f5f9 214deg,
                      #fde68a 242deg,
                      #bae6fd 268deg,
                      #e2e8f0 300deg,
                      #94a3b8 332deg,
                      #e2e8f0 360deg
                    )
                  `,
                  boxShadow:
                    '0 4px 14px rgba(0,0,0,0.75), inset 0 0 0 1.5px rgba(255,255,255,0.65), inset 0 0 10px rgba(0,0,0,0.35)',
                }}
              >
                {/* Iridescent Rainbow Diffraction Overlay */}
                <div
                  className="absolute inset-0 rounded-full opacity-45 mix-blend-color-dodge pointer-events-none"
                  style={{
                    background:
                      'conic-gradient(from 120deg, transparent 0deg, rgba(56,189,248,0.65) 40deg, rgba(192,132,252,0.55) 75deg, transparent 120deg, rgba(250,204,21,0.5) 210deg, rgba(52,211,153,0.55) 250deg, transparent 310deg)',
                  }}
                />

                {/* Concentric Micro Data Rings */}
                <div
                  className="absolute inset-[5%] rounded-full opacity-35 pointer-events-none"
                  style={{
                    backgroundImage:
                      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 3px)',
                  }}
                />

                {/* Subtle Metallic Etched Label Arc */}
                <div className="absolute top-[14%] text-[6px] sm:text-[7px] font-mono tracking-[0.22em] text-zinc-700/75 font-bold uppercase pointer-events-none">
                  COMPACT DISC
                </div>
                <div className="absolute bottom-[14%] text-[5.5px] sm:text-[6.5px] font-mono tracking-[0.18em] text-zinc-700/65 font-semibold uppercase pointer-events-none">
                  DIGITAL AUDIO
                </div>

                {/* Inner Clamping Mirror Ring */}
                <div
                  className="relative w-[33%] h-[33%] rounded-full flex items-center justify-center"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(148,163,184,0.38) 55%, rgba(30,41,59,0.55) 100%)',
                    boxShadow:
                      'inset 0 0 0 1px rgba(255,255,255,0.55), 0 0 0 1.5px rgba(15,23,42,0.35)',
                  }}
                >
                  {/* Dark Molded Rosette Spindle Hub */}
                  <div
                    className="w-[54%] h-[54%] rounded-full flex items-center justify-center"
                    style={{
                      background:
                        'radial-gradient(circle, #090a0d 38%, #272b33 65%, #111318 100%)',
                      boxShadow:
                        'inset 0 1px 2px rgba(255,255,255,0.25), 0 0 0 1px rgba(0,0,0,0.85)',
                    }}
                  >
                    <div className="w-[46%] h-[46%] rounded-full bg-black/90 border border-white/15" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BOOKLET RETAINING CLIPS / TABS (Top & Bottom Plastic Tırnaklar) */}
          <div className="absolute top-0 left-[14%] w-[11%] h-[3.2%] rounded-b-[2px] bg-white/30 border-x border-b border-white/35 shadow-[0_1px_2px_rgba(0,0,0,0.55)] pointer-events-none" />
          <div className="absolute top-0 right-[14%] w-[11%] h-[3.2%] rounded-b-[2px] bg-white/30 border-x border-b border-white/35 shadow-[0_1px_2px_rgba(0,0,0,0.55)] pointer-events-none" />
          <div className="absolute bottom-0 left-[14%] w-[11%] h-[3.2%] rounded-t-[2px] bg-white/25 border-x border-t border-white/30 shadow-[0_-1px_2px_rgba(0,0,0,0.55)] pointer-events-none" />
          <div className="absolute bottom-0 right-[14%] w-[11%] h-[3.2%] rounded-t-[2px] bg-white/25 border-x border-t border-white/30 shadow-[0_-1px_2px_rgba(0,0,0,0.55)] pointer-events-none" />

          {/* Right Side Finger Notch */}
          <div className="absolute right-0 top-[42%] h-[16%] w-[2.4%] rounded-l-[2px] bg-white/20 border-l border-y border-white/30 pointer-events-none" />

          {/* DIAGONAL GLASS SPECULAR REFLECTION (Akrilik Kapak Parlaması) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(128deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.12) 22%, rgba(255,255,255,0.02) 38%, transparent 48%, rgba(255,255,255,0.03) 76%, rgba(255,255,255,0.15) 100%)',
            }}
          />

          {/* Subtle Inner Edge Glint */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.5)',
            }}
          />

          {/* Optional Subtle Bottom Info Overlay on Hover */}
          {(title || artist) && (
            <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
              {title && (
                <div className="text-[10px] font-bold text-white truncate leading-tight">
                  {title}
                </div>
              )}
              {artist && (
                <div className="text-[9px] text-zinc-300 truncate leading-tight">
                  {artist}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
