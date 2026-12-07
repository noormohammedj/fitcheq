// "Log weight · <name>": a weigh-in for a member, ported from weighSheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { logWeight } from '@/data/memberDetail';
import type { Person } from '@/data/types';
import { key, today } from '@/lib/dates';
import { num, numberProblem } from '@/lib/format';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { DateField } from '@/ui/DateField';
import { Field, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function WeighSheet({ member: m, onClose }: { member: Person; onClose: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast(), refresh = useRefresh();
  const [w, setW] = useState(String(m.current_weight || '')), [on, setOn] = useState(key(today())), [busy, setBusy] = useState(false);
  async function save() {
    const v = num(w);
    if (v == null || numberProblem(w, 20, 350, 0.1) === 'range') return toast('Enter the weight in kg', true);
    if (numberProblem(w, 20, 350, 0.1)) return toast('Weight can have one decimal place', true);
    if (!on) return toast('Pick the date', true);
    setBusy(true);
    try { await logWeight(me.profile.gym_id, m.profile_id, me.user.id, on, v); onClose(); toast('Weight saved'); await refresh(); } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={'Log weight · ' + m.p.full_name} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Two>
          <Field numeric label="Weight (kg)" value={w} onChangeText={setW} keyboardType="decimal-pad" required />
          <DateField label="Date" value={on} onChange={setOn} max={key(today())} required />
        </Two>
        <Button kind="dark" label="Save" busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
