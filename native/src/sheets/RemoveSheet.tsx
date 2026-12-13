// "Remove <name>?": asks first, then deletes the login. Ported from removeSheet() in js/staff.js; it serves members and trainers alike.
import { useState } from 'react';
import { View } from 'react-native';
import { removeUser } from '@/data/memberDetail';
import type { People, Profile } from '@/data/types';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function RemoveSheet({ person: p, people: P, onClose, onRemoved }: { person: Profile; people: People; onClose: () => void; onRemoved: () => void }) {
  const { toast, fail } = useToast();
  const [busy, setBusy] = useState(false);
  const n = P.members.filter((m) => m.trainer_id === p.id).length, isTrainer = p.role === 'trainer';
  const text = isTrainer
    ? 'Their login is deleted for good. ' + (n ? 'Their ' + n + ' client' + (n > 1 ? 's' : '') + ' stay in the gym with no trainer, so assign them to someone else.' : 'They have no clients.') + ' Workouts they wrote stay.'
    : 'Their login, plan, ticks, weights and payment history are deleted for good. This can’t be undone.';
  // the gentler choice, for someone who may come back or whose payment history you want to keep
  const hint = 'If they may come back' + (isTrainer ? '' : ' or you need their payment history') + ', use Switch off login instead: it stops them signing in and keeps everything.';
  async function go() {
    setBusy(true);
    try { await removeUser(p.id); onClose(); toast(p.full_name + ' removed'); onRemoved(); } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={'Remove ' + p.full_name + '?'} onClose={onClose}>
      <T>{text}</T>
      <T muted small>{hint}</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <Button kind="danger" label="Remove" busy={busy} onPress={go} />
        <Button label="Cancel" onPress={onClose} />
      </View>
    </Sheet>
  );
}
