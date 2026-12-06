// Meals had (bars) and workouts (dots) over the last N days, ported from consistencyChart() in js/core.js.
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fw } from '@/theme/tokens';
import { fmt } from '@/lib/dates';
import type { Consistency } from '@/lib/consistency';

export function ConsistencyChart({ c }: { c: Consistency }) {
  const n = c.days.length, W = 340, H = 120, L = 6, R = 6, T = 8, B = 34, bw = (W - L - R) / n;
  return (
    <View>
      <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }} accessibilityLabel={`Meals had and workouts, last ${n} days`} role="img">
        <Line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#dcdce1" strokeWidth={1} />
        {c.days.map((d, i) => {
          const x = L + i * bw, tot = d.had + d.skipped, h = tot ? (d.had / Math.max(tot, 5)) * (H - T - B) : 0;
          const cx = x + bw / 2, cy = H - B + 12;
          return (
            <Svg key={d.dk}>
              {tot ? <Rect x={x + 3} y={H - B - h} width={bw - 6} height={Math.max(h, 1.5)} fill={colors.ok} /> : <Rect x={x + 3} y={H - B - 1.5} width={bw - 6} height={1.5} fill={colors.surface2} />}
              {d.wo === 'done' ? <Circle cx={cx} cy={cy} r={4} fill={colors.fg} /> : null}
              {d.wo === 'skipped' ? <Path d={`M${cx - 3.5} ${cy - 3.5}l7 7M${cx - 3.5} ${cy + 3.5}l7 -7`} stroke={colors.no} strokeWidth={2} strokeLinecap="round" /> : null}
              {d.wo === 'assigned' ? <Circle cx={cx} cy={cy} r={3.5} fill="none" stroke={colors.faint} strokeWidth={1.5} /> : null}
              {i === 0 || i === n - 1 || i === Math.floor(n / 2) ? (
                <SvgText x={i === 0 ? L : i === n - 1 ? W - R : cx} y={H - 4} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fill="#8e8e93" fontSize={9.5} fontFamily={fw[400]}>{fmt(d.dk)}</SvgText>
              ) : null}
            </Svg>
          );
        })}
      </Svg>
      <View style={s.legend}>
        <Text style={s.lt}><Text style={{ color: colors.ok }}>■ </Text>Meals had</Text>
        <Text style={s.lt}><Text style={{ color: colors.fg }}>● </Text>Workout done</Text>
        <Text style={s.lt}><Text style={{ color: colors.no, fontFamily: fw[700] }}>× </Text>Skipped</Text>
        <Text style={s.lt}><Text style={{ color: colors.faint }}>○ </Text>Not marked</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 6 },
  lt: { fontFamily: fw[400], fontSize: 12, color: colors.muted },
});
