// "Body and goal · <name>": height, goal, weights and diet. Ported from bodySheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { saveBody } from '@/data/memberDetail';
import type { Person } from '@/data/types';
import { idealOf } from '@/lib/body';
import { num } from '@/lib/format';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { Field, SelectField, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';
import { DIETS, GOALS, outOfRange } from './MemberSheet';

export function BodySheet({ member: m, onClose }: { member: Person; onClose: () => void }) {
  const { toast, fail } = useToast(), refresh = useRefresh();
  const { isAdmin, me } = useStaff();
  const id = idealOf({ height_cm: m.height_cm });
  const [height, setHeight] = useState(String(m.height_cm ?? '')), [goal, setGoal] = useState<string>(m.goal), [start, setStart] = useState(String(m.start_weight ?? ''));
  const [target, setTarget] = useState(String(m.target_weight ?? '')), [ideal, setIdeal] = useState(String(m.ideal_weight ?? '')), [diet, setDiet] = useState<string>(m.diet_type), [busy, setBusy] = useState(false);

  async function save() {
    const bad = outOfRange({ height, start, target, ideal }); if (bad) return toast(bad, true);
    setBusy(true);
    try {
      await saveBody(m.profile_id, { height_cm: num(height), goal: goal as 'lose' | 'gain' | 'fit', start_weight: num(start), target_weight: num(target), ideal_weight: num(ideal), diet_type: diet as 'veg' | 'nonveg' }, isAdmin, me.user.id);
      onClose(); toast('Saved'); await refresh();
    } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={'Body and goal · ' + m.p.full_name} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Two><Field numeric label="Height (cm)" value={height} onChangeText={setHeight} keyboardType="number-pad" /><SelectField label="Goal" value={goal} options={GOALS} onChange={setGoal} /></Two>
        <Two><Field numeric label="Starting weight (kg)" value={start} onChangeText={setStart} keyboardType="decimal-pad" /><Field numeric label="Target weight (kg)" value={target} onChangeText={setTarget} keyboardType="decimal-pad" /></Two>
        <Two><Field numeric label="Ideal weight (kg)" value={ideal} onChangeText={setIdeal} keyboardType="decimal-pad" placeholder={id ? 'Auto: ' + id.w : 'Auto from height'} /><SelectField label="Diet" value={diet} options={DIETS} onChange={setDiet} /></Two>
        <T muted small>Leave ideal weight empty to use the healthy range for the member’s height.</T>
        <Button kind="dark" label="Save" busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
