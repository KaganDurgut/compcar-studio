import React, { useEffect, useState } from 'react';
import { CalendarStyle } from '../../types/widgets';

interface CalendarWidgetProps {
  styleVariant: CalendarStyle;
}

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const TURKISH_WEEKDAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const TURKISH_WEEKDAYS_FULL = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ styleVariant }) => {
  const [today, setToday] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();
  const weekdayName = TURKISH_WEEKDAYS_FULL[today.getDay()];
  const monthName = TURKISH_MONTHS[month];

  if (styleVariant === 'card') {
    return (
      <div className="w-full h-full rounded-xl bg-zinc-950/85 border border-zinc-700/75 shadow-[0_14px_34px_rgba(0,0,0,0.85)] backdrop-blur-md p-3.5 flex flex-col items-center justify-center text-center">
        <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-400">
          {weekdayName}
        </div>
        <div
          className="text-4xl sm:text-5xl font-black text-white leading-none my-1.5 font-mono"
          style={{ textShadow: '0 0 18px rgba(56,189,248,0.28)' }}
        >
          {day}
        </div>
        <div className="text-xs font-semibold text-zinc-300 tracking-wide">
          {monthName} {year}
        </div>
      </div>
    );
  }

  // Compact Monthly Grid (Monday-first, Turkish)
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // JS getDay(): 0=Sun..6=Sat -> Monday-first offset: (getDay() + 6) % 7
  const startOffset = (firstOfMonth.getDay() + 6) % 7;

  const cells: Array<number | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="w-full h-full rounded-xl bg-zinc-950/88 border border-zinc-700/75 shadow-[0_14px_34px_rgba(0,0,0,0.85)] backdrop-blur-md p-3 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5 border-b border-zinc-800 pb-1">
        <span className="text-xs font-bold text-white tracking-wide">
          {monthName} <span className="text-zinc-400 font-medium">{year}</span>
        </span>
        <span className="text-[10px] font-mono text-cyan-400 font-semibold">{weekdayName}</span>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
        {TURKISH_WEEKDAYS_SHORT.map((wd) => (
          <div key={wd} className="text-[9px] font-mono font-bold text-zinc-500 uppercase">
            {wd}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-0.5 flex-1 items-center">
        {cells.map((d, idx) => {
          const isToday = d === day;
          return (
            <div
              key={idx}
              className={`flex items-center justify-center text-[10px] font-mono rounded-md h-5 ${
                d === null
                  ? ''
                  : isToday
                    ? 'bg-cyan-500 text-zinc-950 font-black shadow-[0_0_10px_rgba(6,182,212,0.75)]'
                    : 'text-zinc-300'
              }`}
            >
              {d ?? ''}
            </div>
          );
        })}
      </div>
    </div>
  );
};
