// "Add trainer" and "Edit <name>": ported from trainerSheet() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { createTrainer, saveTrainer, type TrainerDetails } from '@/data/settings';
import type { TrainerPerson } from '@/data/types';
import { num, phone10, numberProblem } from '@/lib/format';
import { genPass } from '@/lib/password';
import { useRefresh, useStaff } from '@/screens/staff/StaffContext';
import { Field, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function TrainerSheet({ trainer, onClose }: { trainer?: TrainerPerson; onClose: () => void }) {
  const { me, showCredentials } = useStaff(), { toast, fail } = useToast(), refresh = useRefresh();
  const x = trainer, t = x?.t || {};
  const [name, setName] = useState(x ? x.p.full_name : ''), [phone, setPhone] = useState(x ? x.p.phone : ''), [password, setPassword] = useState(() => genPass());
  const [speciality, setSpeciality] = useState(t.speciality || ''), [exp, setExp] = useState(t.experience_years == null ? '' : String(t.experience_years)), [certs, setCerts] = useState(t.certifications || '');
  const [slots, setSlots] = useState(t.slots || ''), [bio, setBio] = useState(t.bio || ''), [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim()) return toast('Enter the name', true);
    if (phone10(phone).length !== 10) return toast('Enter a 10-digit mobile number', true);
    if (!x && password.length < 8) return toast('Use at least 8 characters', true);
    const years = num(exp);
    const problem = numberProblem(exp, 0, 60); if (problem) return toast(problem === 'range' ? 'Experience looks wrong' : 'Experience must be a whole number', true);
    const details: TrainerDetails = { speciality: speciality || null, experience_years: years, certifications: certs || null, slots: slots || null, bio: bio || null };
    setBusy(true);
    try {
      if (x) {
        const renamed = name !== x.p.full_name || phone10(phone) !== x.p.phone;
        await saveTrainer(me.profile.gym_id, x.p.id, details, renamed ? { full_name: name, phone } : undefined);
        onClose(); toast('Saved');
      } else {
        await createTrainer({ full_name: name, phone, password, details });
        onClose(); showCredentials({ name, phone, pass: password });
      }
      await refresh();
    } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={x ? 'Edit ' + x.p.full_name : 'Add trainer'} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Two><Field label="Full name" value={name} onChangeText={setName} required /><Field label="Mobile number (login)" value={phone} onChangeText={setPhone} keyboardType="number-pad" placeholder="10 digits" required /></Two>
        {x ? null : (
          <View style={{ gap: 4 }}>
            <Field label="Temporary password" value={password} onChangeText={setPassword} required />
            <T muted small>Give this to the trainer. They can change it in the app.</T>
            <View style={{ flexDirection: 'row' }}><Button small label="Generate another" onPress={() => setPassword(genPass())} /></View>
          </View>
        )}
        <Two><Field label="Speciality" value={speciality} onChangeText={setSpeciality} placeholder="Strength, fat loss…" /><Field numeric label="Experience (years)" value={exp} onChangeText={setExp} keyboardType="number-pad" /></Two>
        <Field label="Certifications" value={certs} onChangeText={setCerts} />
        <Field label="Floor hours" value={slots} onChangeText={setSlots} placeholder="6–10 am, 5–9 pm" />
        <Field label="Short bio" value={bio} onChangeText={setBio} multiline rows={2} />
        <Button kind="dark" label={x ? 'Save' : 'Create login'} busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
