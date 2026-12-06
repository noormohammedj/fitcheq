// Fees collected by month: six bars, the latest in green. Ported from the `chart` built in vOverview() in js/staff.js (same 340 x 140 canvas and maths).
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { colors, fw } from '@/theme/tokens';

// paise per bar; 1e5 paise is ₹1,000, so a bar of ₹13,000 reads "13k" and ₹1,00,000 and over reads in lakh ("1.0L")
export const barLabel = (v: number): string => (v >= 1e7 ? (v / 1e7).toFixed(1) + 'L' : Math.round(v / 1e5) + 'k');

export function RevenueChart({ values, months }: { values: number[]; months: string[] }) {
  const W = 340, H = 140, bw = (W - 20) / 6, max = Math.max(...values, 1);
  return (
    <Svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ aspectRatio: W / H }} accessibilityLabel="Fees collected by month" role="img">
      {values.map((v, i) => {
        const h = (v / max) * (H - 44), x = 10 + i * bw;
        return (
          <Svg key={i}>
            <Rect x={x + 8} y={H - 22 - h} width={bw - 16} height={Math.max(h, 1.5)} fill={i === values.length - 1 ? colors.ok : colors.surface2} />
            <SvgText x={x + bw / 2} y={H - 6} textAnchor="middle" fill="#8e8e93" fontSize={10} fontFamily={fw[400]}>{months[i]}</SvgText>
            {v ? <SvgText x={x + bw / 2} y={H - 27 - h} textAnchor="middle" fill={colors.fg} fontSize={10} fontWeight="600" fontFamily={fw[600]}>{barLabel(v)}</SvgText> : null}
          </Svg>
        );
      })}
    </Svg>
  );
}
