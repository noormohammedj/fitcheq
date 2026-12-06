// "Remind <name>": a "we missed you" message sent on WhatsApp and saved in the member's app, or saved in the app only.
// Ported from missedSheet() in js/staff.js.
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { actOf, first, trainerName } from '@/data/staff';
import type { Activity, People, Person } from '@/data/types';
import { waLink } from '@/lib/format';
import { getClient } from '@/lib/supabase';
import { q } from '@/auth/auth';
import { useStaff } from '@/screens/staff/StaffContext';
import { Field } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function MissedSheet({ member: m, people, activity, onClose }: { member: Person; people: People; activity: Activity; onClose: () => void }) {
  const { me } = useStaff();
  const { toast, fail } = useToast();
  const qc = useQueryClient();
  const c = actOf(activity, m.profile_id);
  const coach = m.trainer_id ? first(trainerName(people, m.trainer_id)) : first(me.profile.full_name);
  const since = c.lastDone == null ? 'this week' : 'for the last ' + c.daysSince + ' days';
  const [text, setText] = useState('Hi ' + first(m.p.full_name) + ', we missed you at ' + me.gym.name + ' ' + since + '. Your workout and meals for today are ready in the app. See you at the gym! – ' + coach);
  const [busy, setBusy] = useState(false);

  // save the reminder so the member sees it, and so the trainer's follow-up score counts it
  const record = async () => {
    await q(getClient().from('fq_notices').insert({ gym_id: me.profile.gym_id, member_id: m.profile_id, kind: 'attendance', title: 'We missed you', body: text.trim(), created_by: me.user.id }));
    await Promise.all([qc.invalidateQueries({ queryKey: ['activity'] }), qc.invalidateQueries({ queryKey: ['perf'] })]);
  };
  const whatsapp = () => {
    void Linking.openURL(waLink(m.p.phone, text));          // opened straight away, as the web link is
    record().then(() => { onClose(); toast('Reminder sent to ' + first(m.p.full_name)); }, fail);
  };
  const inApp = async () => {
    setBusy(true);
    try { await record(); onClose(); toast('Reminder sent in the app'); } catch (e) { fail(e); setBusy(false); }
  };

  return (
    <Sheet title={'Remind ' + m.p.full_name} onClose={onClose}>
      <T muted small>Opens WhatsApp with this message. It is also saved in their app.</T>
      <View style={{ gap: 14, marginTop: 12 }}>
        <Field label="Message" value={text} onChangeText={setText} multiline rows={5} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button kind="dark" icon="wa" label="Send on WhatsApp" onPress={whatsapp} />
          <Button label="Send in app only" busy={busy} onPress={inApp} />
        </View>
      </View>
    </Sheet>
  );
}
