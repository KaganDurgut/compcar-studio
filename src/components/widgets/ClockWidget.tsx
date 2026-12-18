import React, { useEffect, useState } from 'react';
import { ClockStyle } from '../../types/widgets';

interface ClockWidgetProps {
  styleVariant: ClockStyle;
  showSeconds: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const ClockWidget: React.FC<ClockWidgetProps> = ({
  styleVariant,
  showSeconds,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  if (styleVariant === 'analog') {
    const secAngle = seconds * 6;
    const minAngle = minutes * 6 + seconds * 0.1;
    const hourAngle = (hours % 12) * 30 + minutes * 0.5;

    return (
      <div className="w-full h-full flex items-center justify-center p-2">
        <div
          className="relative aspect-square h-full max-w-full rounded-full p-1.5 flex items-center justify-center"
          style={{
            background:
              'linear-gradient(145deg, #3f3f46 0%, #18181b 45%, #09090b 100%)',
            boxShadow:
              '0 14px 30px rgba(0,0,0,0.85), inset 0 1px 2px rgba(255,255,255,0.35)',
          }}
        >
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full rounded-full bg-[#090a0d] shadow-inner"
          >
            {/* Outer subtle bezel ring */}
            <circle cx="50" cy="50" r="46" fill="#090a0d" stroke="#27272a" strokeWidth="1.5" />

            {/* 12 Hour Markers */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const isQuarter = i % 3 === 0;
              const r1 = isQuarter ? 36 : 39;
              const r2 = 43;
              return (
                <line
                  key={i}
                  x1={50 + Math.sin(angle) * r1}
                  y1={50 - Math.cos(angle) * r1}
                  x2={50 + Math.sin(angle) * r2}
                  y2={50 - Math.cos(angle) * r2}
                  stroke={isQuarter ? '#f4f4f5' : '#71717a'}
                  strokeWidth={isQuarter ? '2.2' : '1.2'}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Subtle Brand Wordmark */}
            <text
              x="50"
              y="33"
              textAnchor="middle"
              fontSize="5"
              fontWeight="700"
              fill="#71717a"
              fontFamily="monospace"
              letterSpacing="1.2"
            >
              COMPCAR
            </text>

            {/* Hour Hand */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="27"
              stroke="#fafafa"
              strokeWidth="3.2"
              strokeLinecap="round"
              transform={`rotate(${hourAngle} 50 50)`}
            />

            {/* Minute Hand */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="18"
              stroke="#e4e4e7"
              strokeWidth="2.1"
              strokeLinecap="round"
              transform={`rotate(${minAngle} 50 50)`}
            />

            {/* Second Hand */}
            {showSeconds && (
              <line
                x1="50"
                y1="58"
                x2="50"
                y2="15"
                stroke="#f59e0b"
                strokeWidth="1.1"
                strokeLinecap="round"
                transform={`rotate(${secAngle} 50 50)`}
              />
            )}

            {/* Center Pin */}
            <circle cx="50" cy="50" r="3" fill="#f59e0b" stroke="#09090b" strokeWidth="1" />
          </svg>
        </div>
      </div>
    );
  }

  if (styleVariant === 'retro') {
    const timeStr = showSeconds
      ? `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
      : `${pad2(hours)}:${pad2(minutes)}`;
    const ghostStr = showSeconds ? '88:88:88' : '88:88';

    return (
      <div
        className="w-full h-full rounded-xl px-4 py-2.5 flex flex-col items-center justify-center relative overflow-hidden border border-amber-900/60"
        style={{
          background: 'linear-gradient(180deg, #120904 0%, #090502 100%)',
          boxShadow:
            '0 14px 32px rgba(0,0,0,0.88), inset 0 2px 12px rgba(0,0,0,0.9), inset 0 0 18px rgba(255,149,0,0.12)',
        }}
      >
        <div className="text-[9px] font-mono tracking-[0.26em] text-amber-500/60 uppercase mb-0.5">
          COCKPIT QUARTZ
        </div>
        <div className="relative font-mono font-bold tracking-[0.12em] text-3xl sm:text-4xl leading-none">
          {/* Ghost Unlit 7-Segment Backdrop */}
          <span className="text-amber-950/55 select-none">{ghostStr}</span>
          {/* Glowing Active Amber Digits */}
          <span
            className="absolute inset-0 text-[#ff9500]"
            style={{
              textShadow: '0 0 10px rgba(255,149,0,0.85), 0 0 22px rgba(255,120,0,0.45)',
            }}
          >
            {timeStr}
          </span>
        </div>
      </div>
    );
  }

  // Digital LED / OLED
  return (
    <div className="w-full h-full rounded-xl bg-zinc-950/85 border border-zinc-700/75 shadow-[0_14px_34px_rgba(0,0,0,0.85)] backdrop-blur-md px-4 py-2.5 flex flex-col items-center justify-center">
      <div className="flex items-baseline gap-1 font-mono font-bold tracking-wider text-zinc-50">
        <span
          className="text-3xl sm:text-4xl"
          style={{ textShadow: '0 0 16px rgba(56,189,248,0.45)' }}
        >
          {pad2(hours)}
          <span className="text-cyan-400 animate-pulse">:</span>
          {pad2(minutes)}
        </span>
        {showSeconds && (
          <span className="text-lg sm:text-xl text-cyan-300/85 font-semibold">
            :{pad2(seconds)}
          </span>
        )}
      </div>
      <div className="text-[10px] font-mono text-zinc-400 tracking-[0.2em] uppercase mt-1">
        {now.toLocaleDateString('tr-TR', { weekday: 'long' })}
      </div>
    </div>
  );
};
