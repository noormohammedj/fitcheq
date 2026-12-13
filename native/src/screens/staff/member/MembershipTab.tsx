// A member's Membership tab (owner only): the fee plan, payments and the login controls. Ported from membershipTab() in js/staff.js.
import { View } from 'react-native';
import type { Payment, Person } from '@/data/types';
import { paidState } from '@/lib/consistency';
import { fmt } from '@/lib/dates';
import { inr } from '@/lib/format';
import { Button, Empty, Pill, T } from '@/ui/primitives';
import { Cols2, ListRow, Panel } from '@/ui/staff';

export function MembershipTab({ m, pays, busy, onPay, onRemind, onReset, onToggle, onRemove }: {
  m: Person; pays: Payment[]; busy: boolean; onPay: () => void; onRemind: () => void; onReset: () => void; onToggle: () => void; onRemove: () => void;
}) {
  const p = paidState(m);
  return (
    <Cols2>
      <Panel title="Membership" right={<Pill tone={p.cls}>{p.label}</Pill>}>
        {/* the top padding and the gap are the paragraph's own 1em margins in the web page */}
        <View style={{ paddingTop: 29, paddingBottom: 14, paddingHorizontal: 16, gap: 15 }}>
          <T>{(m.plan_name || 'No plan') + (m.fee_paise ? ' · ' + inr(m.fee_paise) : '') + (m.paid_until ? ' · paid till ' + fmt(m.paid_until, true) : '')}</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Button kind="dark" label="Record payment" onPress={onPay} /><Button label="Payment reminder" onPress={onRemind} /></View>
        </View>
        {pays.length ? pays.map((x) => <ListRow key={x.id} title={inr(x.amount_paise)} sub={fmt(x.paid_on, true) + ' · till ' + fmt(x.period_until, true) + (x.method ? ' · ' + x.method : '')} />) : <Empty>No payments recorded yet.</Empty>}
      </Panel>
      <Panel title="Login">
        <View style={{ padding: 14, paddingHorizontal: 16, flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label="Reset password" onPress={onReset} />
          <Button label={m.p.active ? 'Switch off login' : 'Switch on login'} busy={busy} onPress={onToggle} />
          <Button kind="danger" label="Remove member" onPress={onRemove} />
        </View>
        <T muted small style={{ paddingHorizontal: 16, paddingBottom: 14 }}>Switch off login stops them signing in and keeps all their history; you can switch it back on. Remove member deletes them and their history for good.</T>
      </Panel>
    </Cols2>
  );
}
