// Facilities (owner): equipment and amenities members see in their app. Ported from vFacilities() in js/staff.js.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadFacilities } from '@/data/settings';
import type { Facility } from '@/data/types';
import { FacilitySheet } from '@/sheets/FacilitySheet';
import { Button, Pill, T, type Tone } from '@/ui/primitives';
import { DataTable, type Col } from '@/ui/staff';
import { Loaded, StaffPage } from './StaffPage';

const STATUS: Record<string, [string, Tone]> = { ok: ['In service', 'ok'], new: ['New', 'ac'], maintenance: ['Under repair', 'wa'] };
type Open = { facility?: Facility } | null;

export default function FacilitiesScreen() {
  const qc = useQueryClient(), q = useQuery({ queryKey: ['facilities'], queryFn: loadFacilities, staleTime: 0, refetchOnMount: 'always' });
  const [open, setOpen] = useState<Open>(null);
  return (
    <Loaded title="Facilities" queries={[q]}>
      {() => {
        const cols: Col<Facility>[] = [
          { head: 'Name', flex: 1.2, render: (f) => <T weight={700}>{f.name}</T> },
          { head: 'Category', width: 130, render: (f) => <T size={14}>{f.category || ''}</T> },
          { head: 'Qty', width: 70, right: true, render: (f) => <T size={14}>{String(f.quantity)}</T> },
          { head: 'Status', width: 130, render: (f) => { const [label, tone] = STATUS[f.status] ?? [f.status, 'plain' as Tone]; return <Pill tone={tone}>{label}</Pill>; } },
          { head: 'Note', flex: 1.4, render: (f) => <T size={14}>{f.note || ''}</T> },
          { head: '', bare: true, width: 80, right: true, render: (f) => <Button small label="Edit" onPress={() => setOpen({ facility: f })} /> },
        ];
        return (
          <StaffPage title="Facilities" sub="Equipment and amenities members see in their app." actions={<Button kind="dark" icon="plus" label="Add" onPress={() => setOpen({})} />}>
            <DataTable cols={cols} rows={q.data!} rowKey={(f) => f.id} empty="Nothing added yet." />
            {open ? <FacilitySheet facility={open.facility} onClose={() => setOpen(null)} onChanged={() => { void qc.invalidateQueries({ queryKey: ['facilities'] }); }} /> : null}
          </StaffPage>
        );
      }}
    </Loaded>
  );
}
