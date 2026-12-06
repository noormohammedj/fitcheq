// "New message": to everyone or to one member. Ported from noticeSheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { createNotice } from '@/data/settings';
import type { People } from '@/data/types';
import { useStaff } from '@/screens/staff/StaffContext';
import { Field, SelectField } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function NoticeSheet({ people: P, onClose, onChanged }: { people: People; onClose: () => void; onChanged: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast();
  const [to, setTo] = useState(''), [title, setTitle] = useState(''), [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  const options: (readonly [string, string])[] = [['', 'Everyone'], ...P.members.map((m) => [m.profile_id, m.p.full_name] as const)];

  async function send() {
    if (!title.trim()) return toast('Enter the title', true);
    setBusy(true);
    try { await createNotice(me.profile.gym_id, me.user.id, { member_id: to || null, title, body: body || null }); onClose(); toast('Sent'); onChanged(); } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title="New message" onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <SelectField label="Send to" value={to} options={options} onChange={setTo} />
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Gym closed on Sunday" required />
        <Field label="Message" value={body} onChangeText={setBody} multiline rows={3} />
        <Button kind="dark" label="Send" busy={busy} onPress={send} />
      </View>
    </Sheet>
  );
}
