// Gym and hours (owner): name, address, phone, about and the opening hours every member sees in their Gym tab.
// Ported from vGymProfile(), readHours() and saveGym() in js/staff.js.
import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { saveGym } from '@/data/settings';
import { WDL } from '@/lib/dates';
import { hoursSummary, openState, schedOf } from '@/lib/hours';
import { copyMonday, defaultSchedule, readHours, rowsOf, type HourRow } from '@/lib/hoursForm';
import { useSession } from '@/session/Session';
import { breakpoints } from '@/theme/tokens';
import { CheckLine, Field } from '@/ui/Field';
import { TimeField } from '@/ui/TimeField';
import { Button, T } from '@/ui/primitives';
import { Panel } from '@/ui/staff';
import { useToast } from '@/ui/Toast';
import { StaffPage } from './StaffPage';
import { useStaff } from './StaffContext';

// one day: its name, a Closed box, and the morning and evening sessions (.hrow)
function HoursRow({ i, row, onChange }: { i: number; row: HourRow; onChange: (r: HourRow) => void }) {
  const phone = useWindowDimensions().width <= breakpoints.stack, d = WDL[i];
  const slots = (
    <>
      <View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }, row.closed && { opacity: 0.35 }]} pointerEvents={row.closed ? 'none' : 'auto'}>
        <TimeField compact clearable hideLabel label={d + ' opens'} value={row.a1} onChange={(v) => onChange({ ...row, a1: v })} /><T size={12} color="#a1a1a6">to</T>
        <TimeField compact clearable hideLabel label={d + ' closes'} value={row.b1} onChange={(v) => onChange({ ...row, b1: v })} />
      </View>
      <View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }, row.closed && { opacity: 0.35 }]} pointerEvents={row.closed ? 'none' : 'auto'}>
        <TimeField compact clearable hideLabel label={d + ' reopens'} value={row.a2} onChange={(v) => onChange({ ...row, a2: v })} /><T size={12} color="#a1a1a6">to</T>
        <TimeField compact clearable hideLabel label={d + ' closes again'} value={row.b2} onChange={(v) => onChange({ ...row, b2: v })} />
      </View>
    </>
  );
  const day = <T size={14} weight={700} style={{ width: phone ? undefined : 92 }}>{d}</T>;
  const closed = <View style={{ width: phone ? undefined : 86 }}><CheckLine label="Closed" value={row.closed} onChange={(v) => onChange({ ...row, closed: v })} /></View>;
  return phone ? (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>{day}{closed}</View>
      {slots}
    </View>
  ) : (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{day}{closed}{slots}</View>
  );
}

export default function GymProfileScreen() {
  const { me } = useStaff(), { updateGym } = useSession(), { toast, fail } = useToast(), g = me.gym;
  const [name, setName] = useState(g.name), [address, setAddress] = useState(g.address || ''), [phone, setPhone] = useState(g.phone || ''), [about, setAbout] = useState(g.about || '');
  const [rows, setRows] = useState<HourRow[]>(() => rowsOf(schedOf(g) || defaultSchedule()));
  const [busy, setBusy] = useState(false);
  const st = openState(schedOf(g));

  async function save() {
    if (!name.trim()) return toast('Enter the gym name', true);
    let schedule;
    try { schedule = readHours(rows); } catch (e) { return toast((e as Error).message, true); }
    setBusy(true);
    const row = { name, address: address || null, phone: phone || null, about: about || null, schedule, hours: hoursSummary(schedule) };
    try { await saveGym(g.id, row); updateGym(row); toast('Gym details saved'); } catch (e) { fail(e); }
    setBusy(false);
  }
  return (
    <StaffPage title="Gym and hours" sub={'Shown in every member’s Gym tab.' + (st ? ' Right now: ' + st.text + '.' : '')}>
      <View style={{ maxWidth: 760 }}>
        <Panel pad>
          <View style={{ gap: 14 }}>
            <Field label="Gym name" value={name} onChangeText={setName} required />
            <Field label="Address" value={address} onChangeText={setAddress} />
            <Field label="Phone" value={phone} onChangeText={setPhone} />
            <Field label="About" value={about} onChangeText={setAbout} multiline rows={3} />
            <View accessible accessibilityRole="header" accessibilityLabel="Opening hours" style={{ marginTop: 6 }}><T size={14} weight={700}>Opening hours</T></View>
            <T size={13} muted>Morning and evening sessions. Leave the second session empty if the gym stays open all day.</T>
            <View style={{ gap: 6 }}>{rows.map((r, i) => <HoursRow key={i} i={i} row={r} onChange={(nr) => setRows((all) => all.map((x, k) => (k === i ? nr : x)))} />)}</View>
            <View style={{ flexDirection: 'row' }}><Button small label="Copy Monday to Tuesday–Saturday" onPress={() => { setRows(copyMonday); toast('Copied. Press Save to keep it.'); }} /></View>
            <View style={{ flexDirection: 'row' }}><Button kind="dark" label="Save gym details" busy={busy} onPress={save} /></View>
          </View>
        </Panel>
      </View>
    </StaffPage>
  );
}
