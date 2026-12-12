// Member tab 2: the week strip, a day's meals with kcal and protein, and tick / skip for the last 7 days.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WD, WDL, addDays, dayIdx, fmt, key, monday, today } from '@/lib/dates';
import { coachOf, logOf, mealsFor, setMeal, goalOf } from '@/data/member';
import { colors, fw } from '@/theme/tokens';
import { Segmented } from '@/ui/Field';
import { T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';
import { useMember } from './MemberContext';
import { Cols, Page } from './Page';
import { MealRows } from './parts';

export function DietScreen() {
  const { S, update } = useMember();
  const { toast, fail } = useToast();
  const [week, setWeek] = useState(0);
  const [day, setDay] = useState(dayIdx(today()));
  const [busy, setBusy] = useState<string | null>(null);

  const t = today(), base = addDays(monday(t), week * 7), d = addDays(base, day);
  const editable = d <= t && d >= addDays(t, -6);
  const ms = mealsFor(S, d), kc = ms.reduce((s, x) => s + (x.kcal || 0), 0), pr = ms.reduce((s, x) => s + (x.protein_g || 0), 0);

  async function onMeal(dk: string, meal: string, v: 'done' | 'skipped') {
    setBusy(dk + meal);
    try {
      const had = S.logs.find((l) => l.on_date === dk && l.meal === meal)?.status;
      const next = await setMeal(S, dk, meal, v);
      update(next);
      if (had !== v) { if (v === 'done') { const g = goalOf(next); toast(g ? 'Logged. ' + Math.round(g.pct) + '% to your goal, ' + g.toGo.toFixed(1) + ' kg to go' : 'Logged'); } else toast('Marked as skipped'); }
    } catch (e) { fail(e); } finally { setBusy(null); }
  }

  const strip = Array.from({ length: 7 }, (_, i) => {
    const di = addDays(base, i), dm = mealsFor(S, di), dn = dm.filter((x) => logOf(S, di, x.id) === 'done').length, any = dm.some((x) => logOf(S, di, x.id));
    const dot = di > t || !any ? '' : dn >= dm.length - 1 ? 'ok' : dn >= dm.length / 2 ? 'mid' : key(di) === key(t) ? '' : 'no';
    return { i, di, dot, isToday: key(di) === key(t) };
  });
  const dotColor = { ok: colors.ok, mid: colors.wa, no: colors.no, '': 'transparent' } as const;

  return (
    <Page eyebrow={'Your own plan from ' + (coachOf(S)?.full_name || 'your trainer') + ' · ' + (S.m.diet_type === 'veg' ? 'vegetarian' : 'non-veg')} title="Diet">
      <Cols left={<>
      <Segmented value={String(week)} onChange={(v) => { setWeek(+v); setDay(+v ? 0 : dayIdx(today())); }} options={[['0', 'This week'], ['1', 'Next week']]} label="Week" />
      <View style={s.days}>
        {strip.map(({ i, di, dot, isToday }) => (
          <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === day }} accessibilityLabel={WDL[i] + ' ' + fmt(di)} onPress={() => setDay(i)} style={s.day}>
            <Text style={s.dow}>{WD[i][0]}</Text>
            <View style={[s.dn, i === day && { backgroundColor: isToday ? colors.no : colors.fg }]}>
              <Text style={[s.dnt, { color: i === day ? '#fff' : isToday ? colors.no : colors.fg }]}>{di.getDate()}</Text>
            </View>
            <View style={[s.dot, { backgroundColor: dotColor[dot as keyof typeof dotColor] }]} />
          </Pressable>
        ))}
      </View>
      </>} pullRight right={<>
      <View style={s.head}>
        <T size={18} weight={700}>{key(d) === key(t) ? 'Today' : WDL[day] + ' ' + fmt(d)}</T>
        <T muted small>{[kc ? kc + ' kcal' : '', pr ? pr + ' g protein' : ''].filter(Boolean).join(' · ')}</T>
      </View>
      <MealRows S={S} d={d} editable={editable} onSet={onMeal} busyKey={busy} />
      {d > t ? <T muted small center style={{ marginTop: 8 }}>You can tick meals on the day.</T> : !editable ? <T muted small center style={{ marginTop: 8 }}>Days older than a week can’t be changed.</T> : null}
      </>} />
    </Page>
  );
}

const s = StyleSheet.create({
  days: { flexDirection: 'row', marginTop: 12, marginBottom: 4 },
  day: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 },
  dow: { fontFamily: fw[400], fontSize: 12, color: colors.muted },
  dn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dnt: { fontFamily: fw[600], fontSize: 16 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 14, marginBottom: 8, marginHorizontal: 4 },
});
