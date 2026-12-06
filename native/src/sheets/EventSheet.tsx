// "New event" and "Edit event": ported from eventSheet() in js/staff.js. A new event can also be sent to every member as a message.
import { useState } from 'react';
import { View } from 'react-native';
import { deleteEvent, saveEvent } from '@/data/settings';
import type { GymEvent } from '@/data/types';
import { addDays, key, today } from '@/lib/dates';
import { useStaff } from '@/screens/staff/StaffContext';
import { DateField } from '@/ui/DateField';
import { CheckLine, Field, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { TimeField } from '@/ui/TimeField';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function EventSheet({ event: ev, onClose, onChanged }: { event?: GymEvent; onClose: () => void; onChanged: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast();
  const [title, setTitle] = useState(ev?.title || ''), [date, setDate] = useState(ev?.starts_on || key(addDays(today(), 7))), [time, setTime] = useState(ev?.starts_at ? ev.starts_at.slice(0, 5) : '');
  const [details, setDetails] = useState(ev?.details || ''), [notify, setNotify] = useState(true), [busy, setBusy] = useState(false);

  async function save() {
    if (!title.trim()) return toast('Enter the title', true);
    if (!date) return toast('Pick the date', true);
    setBusy(true);
    try { await saveEvent(me.profile.gym_id, me.user.id, { title, starts_on: date, starts_at: time || null, details: details || null }, ev?.id, notify); onClose(); toast('Event saved'); onChanged(); } catch (e) { fail(e); setBusy(false); }
  }
  async function remove() {
    try { await deleteEvent(ev!.id); onClose(); toast('Deleted'); onChanged(); } catch (e) { fail(e); }
  }
  return (
    <Sheet title={ev ? 'Edit event' : 'New event'} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Sunday bootcamp" required />
        <Two><DateField label="Date" value={date} onChange={setDate} required /><TimeField label="Time" value={time} onChange={setTime} clearable /></Two>
        <Field label="Details" value={details} onChangeText={setDetails} multiline rows={3} />
        {ev ? null : <CheckLine label="Also send it to every member as a message" value={notify} onChange={setNotify} />}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button kind="dark" label="Save" busy={busy} onPress={save} />
          {ev ? <Button kind="danger" label="Delete" onPress={remove} /> : null}
        </View>
      </View>
    </Sheet>
  );
}
