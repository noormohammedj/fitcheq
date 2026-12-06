// "Change password", ported from changePasswordSheet() in js/core.js. Used by the member Gym tab and the staff menu.
import { useState } from 'react';
import { View } from 'react-native';
import { getClient } from '@/lib/supabase';
import { Field } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function ChangePasswordSheet({ onClose }: { onClose: () => void }) {
  const { toast, fail } = useToast();
  const [p1, setP1] = useState(''), [p2, setP2] = useState(''), [busy, setBusy] = useState(false);

  async function save() {
    if (p1.length < 8) return toast('Use at least 8 characters', true);
    if (p1 !== p2) return toast('The two passwords don’t match', true);
    setBusy(true);
    const { error } = await getClient().auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) return fail(error);
    onClose(); toast('Password changed');
  }

  return (
    <Sheet title="Change password" onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Field label="New password" value={p1} onChangeText={setP1} secure autoComplete="new-password" required />
        <Field label="Type it again" value={p2} onChangeText={setP2} secure autoComplete="new-password" required />
        <Button kind="dark" label="Save password" busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
