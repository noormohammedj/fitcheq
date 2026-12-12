// The line icons from js/core.js, drawn with react-native-svg. The path data is copied as-is so every icon looks the same as on the web app.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type Shape = { d: string } | { circle: [number, number, number] } | { rect: [number, number, number, number, number] };
const P = (d: string): Shape => ({ d });

export const ICONS: Record<string, Shape[]> = {
  today: [P('M4 7h16v12H4zM4 7l1.5-3h13L20 7M8 3v3M16 3v3'), P('M8 12h3v3H8z')],
  diet: [P('M12 21c-4.5 0-8-3.6-8-8.5C4 8 7 5 10.5 6c.9.3 1.6.3 3 0C17 5 20 8 20 12.5 20 17.4 16.5 21 12 21z'), P('M12 6c0-2 1-3.2 3-3.5')],
  workout: [P('M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12')],
  progress: [P('M4 19V5M4 19h16'), P('M7 15l4-4 3 3 5-6')],
  gym: [P('M3 11l9-7 9 7v9H3z'), P('M9 20v-6h6v6')],
  users: [{ circle: [9, 8, 3.5] }, P('M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 010 7M18 15c2 .7 3 2.3 3.5 5')],
  me: [{ circle: [12, 8, 4] }, P('M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6')],
  check: [P('M5 12.5l4.2 4.2L19 7')],
  x: [P('M6 6l12 12M18 6L6 18')],
  plus: [P('M12 5v14M5 12h14')],
  chev: [P('M9 6l6 6-6 6')],
  back: [P('M15 6l-6 6 6 6')],
  bill: [P('M6 3h12v18l-3-2-3 2-3-2-3 2V3z'), P('M9 8h6M9 12h6')],
  star: [P('M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z')],
  calendar: [{ rect: [3, 5, 18, 16, 2] }, P('M3 10h18M8 3v4M16 3v4')],
  bell: [P('M6 16V11a6 6 0 1112 0v5l2 2H4l2-2zM10 21h4')],
  settings: [{ circle: [12, 12, 3] }, P('M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1')],
  home: [P('M3 11l9-7 9 7v9H3z')],
  menu: [P('M4 7h16M4 12h16M4 17h16')],
  wa: [P('M4 20l1.3-4A8 8 0 1 1 8 18.7z')],
  clock: [{ circle: [12, 12, 9] }, P('M12 7v5l3 2')],
  chart: [P('M4 20V10M10 20V4M16 20v-7M22 20H2')],
  copy: [{ rect: [8, 8, 12, 12, 2] }, P('M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3')],
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = '#161616', strokeWidth = 1.8 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...({ 'aria-hidden': true } as object)}>
      {(ICONS[name] || []).map((s, i) =>
        'd' in s ? <Path key={i} d={s.d} /> : 'circle' in s ? <Circle key={i} cx={s.circle[0]} cy={s.circle[1]} r={s.circle[2]} /> : <Rect key={i} x={s.rect[0]} y={s.rect[1]} width={s.rect[2]} height={s.rect[3]} rx={s.rect[4]} />,
      )}
    </Svg>
  );
}
