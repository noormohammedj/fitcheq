// "Add facility" and "Edit facility": ported from facilitySheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { deleteFacility, saveFacility } from '@/data/settings';
import type { Facility } from '@/data/types';
import { num, numberProblem } from '@/lib/format';
import { useStaff } from '@/screens/staff/StaffContext';
import { Field, SelectField, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export const FACILITY_STATUS = [['ok', 'In service'], ['new', 'New'], ['maintenance', 'Under repair']] as const;

export function FacilitySheet({ facility: f, onClose, onChanged }: { facility?: Facility; onClose: () => void; onChanged: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast();
  const [name, setName] = useState(f?.name || ''), [category, setCategory] = useState(f?.category || ''), [quantity, setQuantity] = useState(String(f?.quantity ?? 1));
  const [status, setStatus] = useState(f?.status || 'ok'), [note, setNote] = useState(f?.note || ''), [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim()) return toast('Enter the name', true);
    const problem = numberProblem(quantity, 0); if (problem) return toast(problem === 'range' ? 'Quantity can’t be below 0' : 'Quantity must be a whole number', true);
    const q = num(quantity) ?? 1;
    setBusy(true);
    try { await saveFacility(me.profile.gym_id, { name, category: category || null, quantity: q, status, note: note || null }, f?.id); onClose(); toast('Saved'); onChanged(); } catch (e) { fail(e); setBusy(false); }
  }
  async function remove() {
    try { await deleteFacility(f!.id); onClose(); toast('Deleted'); onChanged(); } catch (e) { fail(e); }
  }
  return (
    <Sheet title={(f ? 'Edit' : 'Add') + ' facility'} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Treadmill" required />
        <Two><Field label="Category" value={category} onChangeText={setCategory} placeholder="Cardio, Strength…" /><Field numeric label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" /></Two>
        <SelectField label="Status" value={status} options={FACILITY_STATUS} onChange={setStatus} />
        <Field label="Note for members" value={note} onChangeText={setNote} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button kind="dark" label="Save" busy={busy} onPress={save} />
          {f ? <Button kind="danger" label="Delete" onPress={remove} /> : null}
        </View>
      </View>
    </Sheet>
  );
}
