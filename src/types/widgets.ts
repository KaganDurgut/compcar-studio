export type WidgetId = 'jewelCase' | 'cdShelf' | 'vuMeter' | 'clock' | 'calendar';

export type JewelCaseStyle = 'classic' | 'smoked';
export type CdShelfStyle = 'wood' | 'aluminum' | 'glass';
export type VuMeterStyle = 'analog' | 'led' | 'spectrum';
export type ClockStyle = 'digital' | 'analog' | 'retro';
export type CalendarStyle = 'grid' | 'card';

export type WidgetStyleMap = {
  jewelCase: JewelCaseStyle;
  cdShelf: CdShelfStyle;
  vuMeter: VuMeterStyle;
  clock: ClockStyle;
  calendar: CalendarStyle;
};

export interface WidgetInstanceConfig<T extends WidgetId = WidgetId> {
  id: T;
  enabled: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number; // 0.35 to 1.0
  style: WidgetStyleMap[T];
  zIndex: number;
  showSeconds?: boolean; // Used by clock widget
}

export interface ShowcaseWidgetsState {
  jewelCase: WidgetInstanceConfig<'jewelCase'>;
  cdShelf: WidgetInstanceConfig<'cdShelf'>;
  vuMeter: WidgetInstanceConfig<'vuMeter'>;
  clock: WidgetInstanceConfig<'clock'>;
  calendar: WidgetInstanceConfig<'calendar'>;
}
