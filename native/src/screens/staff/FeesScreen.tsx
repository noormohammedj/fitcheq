// Fee plans (owner): what members pay. Ported from vFees() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import type { FeePlan } from '@/data/types';
import { inr } from '@/lib/format';
import { FeeSheet } from '@/sheets/FeeSheet';
import { Button, Pill, T } from '@/ui/primitives';
import { DataTable, type Col } from '@/ui/staff';
import { Loaded, StaffPage } from './StaffPage';
import { usePeople } from './StaffContext';

type Open = { plan?: FeePlan } | null;

export default function FeesScreen() {
  const people = usePeople(true);
  const [open, setOpen] = useState<Open>(null);
  return (
    <Loaded title="Fee plans" queries={[people]}>
      {() => {
        const P = people.data!;
        const count = (f: FeePlan) => P.members.filter((m) => m.fee_plan_id === f.id).length;
        const cols: Col<FeePlan>[] = [
          { head: 'Plan', flex: 1, render: (f) => <View><T weight={700}>{f.name}</T>{f.details ? <T size={12.5} muted>{f.details}</T> : null}</View> },
          { head: 'Duration', width: 130, render: (f) => <T size={14}>{f.months + ' month' + (f.months > 1 ? 's' : '')}</T> },
          { head: 'Fee', width: 108, right: true, render: (f) => <T size={14}>{inr(f.fee_paise)}</T> },
          { head: 'Per month', width: 114, right: true, render: (f) => <T size={14}>{inr(f.fee_paise / f.months)}</T> },
          { head: 'Members', width: 107, render: (f) => <T size={14}>{String(count(f))}</T> },
          { head: 'Status', width: 126, render: (f) => <Pill tone={f.active ? 'ok' : 'plain'}>{f.active ? 'Offered' : 'Hidden'}</Pill> },
          { head: '', bare: true, width: 80, right: true, render: (f) => <Button small label="Edit" onPress={() => setOpen({ plan: f })} /> },
        ];
        return (
          <StaffPage title="Fee plans" sub="What members pay. Members see the active plans in their app." actions={<Button kind="dark" icon="plus" label="Add plan" onPress={() => setOpen({})} />}>
            <DataTable cols={cols} rows={P.plans} rowKey={(f) => f.id} empty="No fee plans yet. Add Monthly, Quarterly and so on." />
            {open ? <FeeSheet plan={open.plan} onClose={() => setOpen(null)} /> : null}
          </StaffPage>
        );
      }}
    </Loaded>
  );
}
