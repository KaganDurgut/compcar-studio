import React, { useEffect, useRef, useState } from 'react';
import { audioEngine, AudioEngineState } from '../../audio/audioEngine';
import { VuMeterStyle } from '../../types/widgets';

interface VuMeterWidgetProps {
  audioState: AudioEngineState;
  styleVariant: VuMeterStyle;
}

const LED_SEGMENTS = 18;
const SPECTRUM_BINS = 16;

export const VuMeterWidget: React.FC<VuMeterWidgetProps> = ({
  audioState,
  styleVariant,
}) => {
  const [levels, setLevels] = useState<{
    left: number;
    right: number;
    peakLeft: number;
    peakRight: number;
    bins: number[];
    binPeaks: number[];
  }>({
    left: 0,
    right: 0,
    peakLeft: 0,
    peakRight: 0,
    bins: new Array(SPECTRUM_BINS).fill(0),
    binPeaks: new Array(SPECTRUM_BINS).fill(0),
  });

  const smoothRef = useRef({
    left: 0,
    right: 0,
    peakLeft: 0,
    peakRight: 0,
    bins: new Array(SPECTRUM_BINS).fill(0),
    binPeaks: new Array(SPECTRUM_BINS).fill(0),
  });

  const balanceRef = useRef(audioState.balance);
  balanceRef.current = audioState.balance;

  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const rawBins = audioEngine.getVisualizerData(SPECTRUM_BINS);

      // Derive stereo-nuanced L/R energy from FFT bins + stereo balance pan
      let lowMid = 0;
      let midHigh = 0;
      for (let i = 0; i < rawBins.length; i++) {
        if (i < 8) lowMid += rawBins[i];
        else midHigh += rawBins[i];
      }
      const avgLowMid = lowMid / 8;
      const avgMidHigh = midHigh / 8;

      const pan = balanceRef.current; // -1 (L) .. +1 (R)
      const leftGain = pan > 0 ? 1 - pan * 0.65 : 1;
      const rightGain = pan < 0 ? 1 + pan * 0.65 : 1;

      const targetLeft = Math.min(1, (avgLowMid * 0.68 + avgMidHigh * 0.32) * 1.18 * leftGain);
      const targetRight = Math.min(1, (avgLowMid * 0.56 + avgMidHigh * 0.44) * 1.18 * rightGain);

      const s = smoothRef.current;
      // Fast attack, smooth ballistic decay
      s.left = targetLeft > s.left ? s.left + (targetLeft - s.left) * 0.45 : s.left * 0.86;
      s.right = targetRight > s.right ? s.right + (targetRight - s.right) * 0.45 : s.right * 0.86;

      s.peakLeft = Math.max(s.left, s.peakLeft - 0.012);
      s.peakRight = Math.max(s.right, s.peakRight - 0.012);

      const nextBins = new Array(SPECTRUM_BINS);
      const nextPeaks = new Array(SPECTRUM_BINS);
      for (let i = 0; i < SPECTRUM_BINS; i++) {
        const t = rawBins[i] || 0;
        const prev = s.bins[i] || 0;
        const cur = t > prev ? prev + (t - prev) * 0.55 : prev * 0.84;
        nextBins[i] = cur;
        nextPeaks[i] = Math.max(cur, (s.binPeaks[i] || 0) - 0.015);
      }
      s.bins = nextBins;
      s.binPeaks = nextPeaks;

      setLevels({
        left: s.left,
        right: s.right,
        peakLeft: s.peakLeft,
        peakRight: s.peakRight,
        bins: nextBins,
        binPeaks: nextPeaks,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (styleVariant === 'analog') {
    const renderDial = (label: 'L' | 'R', value: number, peak: number) => {
      // Map 0..1 to -46deg .. +46deg
      const clamped = Math.max(0, Math.min(1, value));
      const angle = -46 + clamped * 92;
      const isPeakRed = peak > 0.82;

      return (
        <div
          className="relative flex-1 h-full rounded-lg overflow-hidden border border-amber-900/60 flex flex-col justify-between p-1.5"
          style={{
            background:
              'radial-gradient(ellipse at 50% 88%, #ffd27d 0%, #e59a38 42%, #7c4712 85%, #2b1606 100%)',
            boxShadow:
              'inset 0 2px 10px rgba(0,0,0,0.75), inset 0 0 16px rgba(255,176,59,0.35)',
          }}
        >
          {/* SVG Scale & Needle */}
          <svg viewBox="0 0 120 72" className="w-full h-full overflow-visible">
            {/* Scale Arc */}
            <path
              d="M 14 54 A 52 52 0 0 1 82 20"
              fill="none"
              stroke="#2a1606"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Red Overload Zone Arc (0dB to +3dB) */}
            <path
              d="M 84 20.5 A 52 52 0 0 1 106 54"
              fill="none"
              stroke="#dc2626"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Scale Tick Marks */}
            {[-44, -32, -20, -8, 4, 16, 28, 40].map((deg, idx) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const x1 = 60 + Math.cos(rad) * 44;
              const y1 = 68 + Math.sin(rad) * 44;
              const x2 = 60 + Math.cos(rad) * 51;
              const y2 = 68 + Math.sin(rad) * 51;
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={idx >= 5 ? '#b91c1c' : '#2a1606'}
                  strokeWidth={idx % 2 === 0 ? '1.6' : '1'}
                />
              );
            })}

            {/* dB Labels */}
            <text x="16" y="42" fontSize="6.5" fontWeight="700" fill="#2a1606" fontFamily="monospace">
              -20
            </text>
            <text x="41" y="29" fontSize="6.5" fontWeight="700" fill="#2a1606" fontFamily="monospace">
              -7
            </text>
            <text x="68" y="28" fontSize="6.5" fontWeight="700" fill="#2a1606" fontFamily="monospace">
              0
            </text>
            <text x="92" y="41" fontSize="6.5" fontWeight="800" fill="#b91c1c" fontFamily="monospace">
              +3
            </text>

            {/* Channel & VU Label */}
            <text
              x="60"
              y="48"
              textAnchor="middle"
              fontSize="9"
              fontWeight="800"
              fill="#3b1f09"
              fontFamily="serif"
              letterSpacing="1.5"
            >
              VU
            </text>
            <text
              x="14"
              y="66"
              fontSize="7.5"
              fontWeight="800"
              fill="#2a1606"
              fontFamily="monospace"
            >
              CH-{label}
            </text>

            {/* Peak LED Dot */}
            <circle
              cx="104"
              cy="14"
              r="3"
              fill={isPeakRed ? '#ef4444' : '#451a03'}
              style={{
                filter: isPeakRed ? 'drop-shadow(0 0 4px #ef4444)' : 'none',
              }}
            />

            {/* Pivoting Needle */}
            <g transform={`rotate(${angle} 60 68)`}>
              <line
                x1="60"
                y1="68"
                x2="60"
                y2="16"
                stroke="#18181b"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <line
                x1="60"
                y1="26"
                x2="60"
                y2="16"
                stroke="#dc2626"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>

            {/* Pivot Cap */}
            <circle cx="60" cy="68" r="6" fill="#18181b" stroke="#52525b" strokeWidth="1" />
          </svg>

          {/* Glass Specular Sheen */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 40%, transparent 55%)',
            }}
          />
        </div>
      );
    };

    return (
      <div className="w-full h-full p-2.5 rounded-xl bg-zinc-950/90 border border-zinc-700/80 shadow-[0_14px_34px_rgba(0,0,0,0.85)] flex items-center gap-2">
        {renderDial('L', levels.left, levels.peakLeft)}
        {renderDial('R', levels.right, levels.peakRight)}
      </div>
    );
  }

  if (styleVariant === 'led') {
    const renderLedRow = (label: 'L' | 'R', value: number, peak: number) => {
      const litCount = Math.round(value * LED_SEGMENTS);
      const peakIndex = Math.min(LED_SEGMENTS - 1, Math.floor(peak * LED_SEGMENTS));

      return (
        <div className="flex items-center gap-2 w-full">
          <span className="w-4 text-[10px] font-mono font-bold text-zinc-400 text-center">
            {label}
          </span>
          <div className="flex-1 flex items-center gap-[3px] h-5">
            {Array.from({ length: LED_SEGMENTS }).map((_, idx) => {
              const isLit = idx < litCount;
              const isPeak = peak > 0.04 && idx === peakIndex;
              const isRed = idx >= Math.floor(LED_SEGMENTS * 0.8);
              const isYellow = idx >= Math.floor(LED_SEGMENTS * 0.58) && !isRed;

              const activeColor = isRed
                ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                : isYellow
                  ? 'bg-amber-400 shadow-[0_0_7px_rgba(251,191,36,0.8)]'
                  : 'bg-emerald-400 shadow-[0_0_7px_rgba(52,211,153,0.75)]';

              return (
                <div
                  key={idx}
                  className={`flex-1 h-full rounded-[2px] transition-colors duration-75 ${
                    isLit || isPeak ? activeColor : 'bg-zinc-800/85 border border-zinc-700/40'
                  }`}
                />
              );
            })}
          </div>
        </div>
      );
    };

    return (
      <div className="w-full h-full px-3 py-2.5 rounded-xl bg-zinc-950/90 border border-zinc-700/80 shadow-[0_14px_34px_rgba(0,0,0,0.85)] flex flex-col justify-center gap-2">
        <div className="flex items-center justify-between px-6 text-[9px] font-mono text-zinc-500">
          <span>-24</span>
          <span>-12</span>
          <span>-6</span>
          <span className="text-amber-400/80">0 dB</span>
          <span className="text-rose-400/90">+3</span>
        </div>
        {renderLedRow('L', levels.left, levels.peakLeft)}
        {renderLedRow('R', levels.right, levels.peakRight)}
      </div>
    );
  }

  // Minimal Digital Spectrum
  return (
    <div className="w-full h-full px-3 py-2.5 rounded-xl bg-zinc-950/85 border border-zinc-700/75 shadow-[0_14px_34px_rgba(0,0,0,0.85)] backdrop-blur-md flex flex-col justify-between">
      <div className="flex items-center justify-between text-[9px] font-mono tracking-wider text-zinc-400 mb-1">
        <span>SPECTRUM RTA</span>
        <span className="text-cyan-400">DSP LIVE</span>
      </div>
      <div className="flex-1 flex items-end gap-1 min-h-0">
        {levels.bins.map((val, idx) => {
          const heightPct = Math.max(4, Math.round(val * 100));
          const peakPct = Math.max(6, Math.round((levels.binPeaks[idx] || 0) * 100));
          return (
            <div key={idx} className="relative flex-1 h-full flex items-end">
              {/* Peak Cap */}
              <div
                className="absolute inset-x-0 h-[2px] rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(103,232,249,0.9)]"
                style={{ bottom: `${Math.min(97, peakPct)}%` }}
              />
              {/* Bar */}
              <div
                className="w-full rounded-t-[2px]"
                style={{
                  height: `${heightPct}%`,
                  background:
                    'linear-gradient(180deg, rgba(56,189,248,0.95) 0%, rgba(14,165,233,0.7) 55%, rgba(6,78,119,0.5) 100%)',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
