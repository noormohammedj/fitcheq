// "Fill from a template": ported from fillSheet() in js/staff.js. Either fills the day on screen (to edit, then save) or saves a week of meals at once.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fillWeek } from '@/data/memberPlan';
import type { Person } from '@/data/types';
import { dayIdx, parse } from '@/lib/dates';
import { pickPlan, type DietPlan } from '@/lib/plan';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { SelectField } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';
import { colors, fonts } from '@/theme/tokens';

export type MealFill = Record<string, { items: string; kcal: string; protein: string }>;

function Choice({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} aria-checked={on} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
      <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: on ? colors.fg : '#c7c7cc', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>{on ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.fg }} /> : null}</View>
      <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.fg }}>{label}</Text>
    </Pressable>
  );
}

export function FillSheet({ member: m, day, plans, onFillScreen, onClose }: { member: Person; day: string; plans: DietPlan[]; onFillScreen: (fill: MealFill) => void; onClose: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast(), refresh = useRefresh();
  const [type, setType] = useState<string>(m.diet_type), [span, setSpan] = useState<'1' | '7'>('1'), [busy, setBusy] = useState(false);

  async function fill() {
    if (span === '1') {
      const d = parse(day), p = pickPlan(plans, type, d);
      if (!p) return toast('No ' + (type === 'veg' ? 'veg' : 'non-veg') + ' template yet', true);
      const fill: MealFill = {};
      p.fq_diet_items.filter((x) => x.day === dayIdx(d)).forEach((x) => { fill[x.meal] = { items: x.items, kcal: x.kcal == null ? '' : String(x.kcal), protein: x.protein_g == null ? '' : String(x.protein_g) }; });
      onFillScreen(fill); onClose(); return toast('Filled. Edit if needed, then press Save.');
    }
    setBusy(true);
    try {
      const days = await fillWeek({ gymId: me.profile.gym_id, memberId: m.profile_id, by: me.user.id }, plans, type, day);
      onClose(); toast(days ? 'Meals saved for ' + days + ' days' : 'Every day already had meals'); await refresh();
    } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title="Fill from a template" onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <T muted small>Templates are starting points. Change anything after filling.</T>
        <SelectField label="Template" value={type} options={[['veg', 'Vegetarian'], ['nonveg', 'Non-veg']]} onChange={setType} />
        <Choice label="Fill this day on screen (then edit and save)" on={span === '1'} onPress={() => setSpan('1')} />
        <Choice label="Save 7 days from this day straight away (days with meals are left alone)" on={span === '7'} onPress={() => setSpan('7')} />
        <Button kind="dark" label="Fill" busy={busy} onPress={fill} />
      </View>
    </Sheet>
  );
}
