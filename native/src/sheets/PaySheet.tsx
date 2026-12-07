// "Record payment · <name>": ported from paySheet() in js/staff.js. The amount, end date and plan length start from the member's fee plan.
import { numberProblem } from '@/lib/format';
import { useState } from 'react';
import { View } from 'react-native';
import { recordPayment } from '@/data/memberDetail';
import type { People, Person } from '@/data/types';
import { key, parse, today } from '@/lib/dates';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { DateField } from '@/ui/DateField';
import { Field, SelectField, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

const PLAN_MONTHS: Record<string, number> = { Monthly: 1, Quarterly: 3, 'Half-yearly': 6, Annual: 12 };
const METHODS = [['UPI', 'UPI'], ['Cash', 'Cash'], ['Card', 'Card'], ['Bank transfer', 'Bank transfer']] as const;

export function PaySheet({ member: m, people: P, onClose }: { member: Person; people: People; onClose: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast(), refresh = useRefresh();
  const fp = P.plans.find((x) => x.id === m.fee_plan_id);
  const from = m.paid_until && parse(m.paid_until) > today() ? parse(m.paid_until) : today();
  const months = fp ? fp.months : PLAN_MONTHS[m.plan_name ?? ''] || 1;
  const until = new Date(from); until.setMonth(until.getMonth() + months);
  const [amount, setAmount] = useState(String(m.fee_paise ? m.fee_paise / 100 : fp ? fp.fee_paise / 100 : ''));
  const [on, setOn] = useState(key(today())), [to, setTo] = useState(key(until)), [method, setMethod] = useState('UPI'), [note, setNote] = useState(''), [busy, setBusy] = useState(false);

  async function save() {
    if (!amount || numberProblem(amount, 1) === 'range') return toast('Enter the amount', true);
    if (numberProblem(amount, 1)) return toast('Enter the amount in whole rupees', true);
    if (!on || !to) return toast('Pick the dates', true);
    setBusy(true);
    try { await recordPayment(me.profile.gym_id, m.profile_id, me.user.id, { amount: +amount, on, until: to, method, note }); onClose(); toast('Payment saved'); await refresh(); } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={'Record payment · ' + m.p.full_name} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Two><Field numeric label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" required /><DateField label="Paid on" value={on} onChange={setOn} required /></Two>
        <Two><DateField label="Covers until" value={to} onChange={setTo} required /><SelectField label="Method" value={method} options={METHODS} onChange={setMethod} /></Two>
        <Field label="Note" value={note} onChangeText={setNote} />
        <Button kind="dark" label="Save payment" busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
