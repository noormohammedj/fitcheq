// "New workout" and "Edit workout": ported from workoutSheet() in js/staff.js. Exercises are one per line, "name | sets".
import { useState } from 'react';
import { View } from 'react-native';
import { saveWorkout } from '@/data/settings';
import type { WorkoutTemplate } from '@/data/types';
import { num, numberProblem } from '@/lib/format';
import { exParse, exText } from '@/lib/plan';
import { useStaff } from '@/screens/staff/StaffContext';
import { Field, Two } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';

export function WorkoutSheet({ workout: w, onClose, onChanged }: { workout?: WorkoutTemplate; onClose: () => void; onChanged: () => void }) {
  const { me } = useStaff(), { toast, fail } = useToast();
  const [name, setName] = useState(w?.name || ''), [focus, setFocus] = useState(w?.focus || ''), [minutes, setMinutes] = useState(w?.duration_min == null ? '' : String(w.duration_min));
  const [ex, setEx] = useState(exText(w?.exercises)), [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim()) return toast('Enter the name', true);
    const mins = num(minutes);
    const problem = numberProblem(minutes, 0); if (problem) return toast(problem === 'range' ? 'Minutes can’t be below 0' : 'Minutes must be a whole number', true);
    setBusy(true);
    try { await saveWorkout(me.profile.gym_id, me.user.id, { name, focus: focus || null, duration_min: mins, exercises: exParse(ex) }, w?.id); onClose(); toast('Workout saved'); onChanged(); } catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet title={w ? 'Edit workout' : 'New workout'} onClose={onClose}>
      <View style={{ gap: 14, marginTop: 6 }}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Legs day" required />
        <Two><Field label="Focus" value={focus} onChangeText={setFocus} placeholder="Strength, fat loss…" /><Field numeric label="Minutes" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" /></Two>
        <Field label="Exercises: one per line, “name | sets”" value={ex} onChangeText={setEx} multiline rows={7} placeholder={'Squat | 4 x 10\nLeg press | 3 x 12'} />
        <Button kind="dark" label="Save workout" busy={busy} onPress={save} />
      </View>
    </Sheet>
  );
}
