// "Reset password for <name>": a new temporary password, then the login message to send. Ported from resetSheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { resetPassword } from '@/data/memberDetail';
import { genPass } from '@/lib/password';
import { Field } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function ResetPasswordSheet({ userId, name, onClose, onDone }: { userId: string; name: string; onClose: () => void; onDone: (password: string) => void }) {
  const { toast, fail } = useToast();
  const [pw, setPw] = useState(() => genPass()), [busy, setBusy] = useState(false);
  async function save() {
    if (pw.length < 8) return toast('Use at least 8 characters', true);
    setBusy(true);
    try { await resetPassword(userId, pw); onClose(); onDone(pw); } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={'Reset password for ' + name} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Field label="New password" value={pw} onChangeText={setPw} required />
        <T muted small>Not saved yet. {name}’s password changes only when you tap Set password, and then you get a message to copy or send.</T>
        <View style={{ flexDirection: 'row' }}><Button small label="Generate another" onPress={() => setPw(genPass())} /></View>
        <Button kind="dark" label="Set password" busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
