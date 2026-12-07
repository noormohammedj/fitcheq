// "Copy <day> to other days": ported from copySheet() in js/staff.js. Meals on the chosen days are replaced; workouts already marked are kept.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { copyDay } from '@/data/memberPlan';
import type { DetailWorkout, MemberMeal, Person } from '@/data/types';
import { WD, WDL, addDays, dayIdx, key, parse, today } from '@/lib/dates';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { colors } from '@/theme/tokens';
import { CheckLine } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function CopyDaySheet({ member: m, day, meals, workouts, onClose }: { member: Person; day: string; meals: MemberMeal[]; workouts: DetailWorkout[]; onClose: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast(), refresh = useRefresh();
  const t = today(), src = parse(day);
  const startD = src < t ? t : addDays(src, 1), days = Array.from({ length: 14 }, (_, i) => addDays(startD, i)).filter((x) => key(x) !== day);
  const [cm, setCm] = useState(meals.length > 0), [cw, setCw] = useState(workouts.length > 0), [picked, setPicked] = useState<string[]>(() => days.slice(0, 3).map(key)), [busy, setBusy] = useState(false);
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  async function copy() {
    const doM = cm && meals.length > 0, doW = cw && workouts.length > 0, dates = days.map(key).filter((k) => picked.includes(k));
    if (!dates.length) return toast('Pick at least one day', true);
    if (!doM && !doW) return toast('Choose meals or workout to copy', true);
    setBusy(true);
    try {
      await copyDay({ gymId: me.profile.gym_id, memberId: m.profile_id, by: me.user.id }, dates, doM ? meals : [], doW ? workouts : []);
      onClose(); toast('Copied to ' + dates.length + ' day' + (dates.length > 1 ? 's' : '')); await refresh();
    } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={'Copy ' + (day === key(t) ? 'today' : WDL[dayIdx(src)] + ' ' + src.getDate()) + ' to other days'} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <T muted small>Replaces what is planned on the days you pick. Ticks and marks already made are kept.</T>
        <CheckLine label={'Meals (' + meals.length + ')'} value={cm} onChange={setCm} disabled={!meals.length} />
        <CheckLine label={'Workout' + (workouts.length ? ' (' + workouts[0].title + ')' : ' (rest day)')} value={cw} onChange={setCw} disabled={!workouts.length} />
        <View style={{ gap: 6 }}>
          <T muted small weight={600}>Days</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {days.map((x) => {
              const k = key(x), on = picked.includes(k);
              return (
                <Pressable key={k} accessibilityRole="checkbox" accessibilityLabel={WD[dayIdx(x)] + ' ' + x.getDate()} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => toggle(k)}
                  style={{ width: '13%', minWidth: 44, flexGrow: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 9, borderWidth: 1, borderColor: on ? colors.fg : colors.line, backgroundColor: on ? colors.fg : '#fff' }}>
                  <T size={11.5} weight={500} color={on ? '#fff' : colors.muted}>{WD[dayIdx(x)]}</T>
                  <T size={15} weight={700} color={on ? '#fff' : colors.fg}>{String(x.getDate())}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Button kind="dark" label="Copy" busy={busy} onPress={copy} />
      </View>
    </Sheet>
  );
}
