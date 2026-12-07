// "Add fee plan" and "Edit <name>": ported from feeSheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { deleteFeePlan, saveFeePlan } from '@/data/settings';
import type { FeePlan } from '@/data/types';
import { num, numberProblem } from '@/lib/format';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { CheckLine, Field, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function FeeSheet({ plan, onClose }: { plan?: FeePlan; onClose: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast(), refresh = useRefresh();
  const [name, setName] = useState(plan?.name || ''), [months, setMonths] = useState(String(plan?.months || 1)), [fee, setFee] = useState(plan ? String(plan.fee_paise / 100) : '');
  const [details, setDetails] = useState(plan?.details || ''), [active, setActive] = useState(plan ? plan.active !== false : true), [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim()) return toast('Enter the name', true);
    const m = num(months), f = num(fee);
    if (m == null || numberProblem(months, 1, 36) === 'range') return toast('Months must be between 1 and 36', true);
    if (numberProblem(months, 1, 36)) return toast('Months must be a whole number', true);
    if (f == null || numberProblem(fee, 0) === 'range') return toast('Enter the fee', true);
    if (numberProblem(fee, 0)) return toast('Enter the fee in whole rupees', true);
    setBusy(true);
    try { await saveFeePlan(me.profile.gym_id, { name, months: m, fee_paise: Math.round(f * 100), details: details || null, active }, plan?.id); onClose(); toast('Fee plan saved'); await refresh(); } catch (e) { fail(e); setBusy(false); }
  }
  async function remove() {
    try { await deleteFeePlan(plan!.id); onClose(); toast('Deleted. Members on it keep their current fee.'); await refresh(); } catch (e) { fail(e); }
  }
  return (
    <Sheet title={plan ? 'Edit ' + plan.name : 'Add fee plan'} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Quarterly" required />
        <Two><Field numeric label="Months" value={months} onChangeText={setMonths} keyboardType="number-pad" required /><Field numeric label="Fee (₹)" value={fee} onChangeText={setFee} keyboardType="numeric" required /></Two>
        <Field label="What’s included" value={details} onChangeText={setDetails} placeholder="e.g. Gym floor + 1 diet consult" />
        <CheckLine label="Offer this plan to members" value={active} onChange={setActive} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button kind="dark" label="Save" busy={busy} onPress={save} />
          {plan ? <Button kind="danger" label="Delete" onPress={remove} /> : null}
        </View>
      </View>
    </Sheet>
  );
}
