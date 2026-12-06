// Weight over time with a dashed target line, ported from weightChart() in js/core.js (same 340 x 150 canvas and maths).
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { colors, fw } from '@/theme/tokens';
import { fmt, parse } from '@/lib/dates';
import { T } from '../primitives';

export function WeightChart({ logs, target }: { logs: { on_date: string; weight: number | string | null }[]; target?: number | null }) {
  const pts = logs.filter((l) => l.weight != null).sort((a, b) => a.on_date.localeCompare(b.on_date)).map((l) => ({ d: parse(l.on_date).getTime(), w: Number(l.weight) }));
  if (pts.length < 2) return <T muted small>Log your weight a few times to see the chart.</T>;
  const W = 340, H = 150, L = 34, R = 10, Tp = 10, B = 22;
  let lo = Math.min(...pts.map((p) => p.w), target ?? Infinity), hi = Math.max(...pts.map((p) => p.w), target ?? -Infinity);
  lo = Math.floor(lo - 1); hi = Math.ceil(hi + 1);
  const t0 = pts[0].d, t1 = pts[pts.length - 1].d || t0 + 1;
  const x = (t: number) => L + ((t - t0) / (t1 - t0 || 1)) * (W - L - R), y = (w: number) => Tp + ((hi - w) / (hi - lo)) * (H - Tp - B);
  const step = hi - lo > 12 ? 4 : 2, grid: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) grid.push(v);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + x(p.d).toFixed(1) + ' ' + y(p.w).toFixed(1)).join(' ');
  const last = pts[pts.length - 1];
  return (
    <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }} accessibilityLabel="Weight history" role="img">
      {grid.map((v) => (
        <Svg key={v}>
          <Line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#dcdce1" strokeWidth={1} />
          <SvgText x={L - 6} y={y(v) + 3.5} textAnchor="end" fill="#8e8e93" fontSize={9.5} fontFamily={fw[400]}>{v}</SvgText>
        </Svg>
      ))}
      {target != null ? (
        <>
          <Line x1={L} x2={W - R} y1={y(target)} y2={y(target)} stroke={colors.ok} strokeWidth={1} strokeDasharray="3 3" />
          <SvgText x={L + 4} y={y(target) - 4} fill={colors.ok} fontSize={9.5} fontWeight="600" fontFamily={fw[600]}>{'Target ' + target}</SvgText>
        </>
      ) : null}
      <Path d={path} fill="none" stroke={colors.fg} strokeWidth={2.2} strokeLinejoin="round" />
      <Circle cx={x(last.d)} cy={y(last.w)} r={4} fill={colors.fg} stroke="#fff" strokeWidth={2} />
      <SvgText x={L} y={H - 6} fill="#8e8e93" fontSize={9.5} fontFamily={fw[400]}>{fmt(new Date(t0))}</SvgText>
      <SvgText x={W - R} y={H - 6} textAnchor="end" fill="#8e8e93" fontSize={9.5} fontFamily={fw[400]}>{fmt(new Date(t1))}</SvgText>
    </Svg>
  );
}
