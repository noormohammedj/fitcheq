// Member tab 5: opening hours, membership, fee plans, trainer, events, messages, facilities, change password and sign out.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { WDL, dayIdx, fmt, key, MO, parse, today } from '@/lib/dates';
import { dayHours, openState, schedOf } from '@/lib/hours';
import { inr, initials, isTrialPhone } from '@/lib/format';
import { paidState } from '@/lib/consistency';
import { coachOf } from '@/data/member';
import { colors, fw } from '@/theme/tokens';
import { ChangePasswordSheet } from '@/sheets/ChangePasswordSheet';
import { Avatar, Button, Group, Pill, Row, Section, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';
import { useSession } from '@/session/Session';
import { useMember } from './MemberContext';
import { Page } from './Page';

export function GymScreen() {
  const { S } = useMember();
  const { me, preview, signOut } = useSession();
  const { toast } = useToast();
  const [pw, setPw] = useState(false);
  const g = S.me.gym, c = coachOf(S), p = paidState(S.m), sc = schedOf(g), st = openState(sc), td = dayIdx(today());
  const cats = [...new Set(S.fac.map((f) => f.category || 'Other'))];
  const k = (label: string, value: string, first?: boolean) => (
    <Row first={first}><T muted style={{ flex: 1 }}>{label}</T><T muted style={{ fontSize: 14, textAlign: 'right', flexShrink: 1 }} selectable>{value}</T></Row>
  );

  function changePassword() {
    if (preview) return toast('This is a preview with sample data');
    if (isTrialPhone(me?.profile.phone)) return toast('Trial logins keep their password so everyone can use them');
    setPw(true);
  }

  return (
    <Page eyebrow={st ? st.text : g.hours || ''} eyebrowColor={st?.open ? colors.ok : undefined} title={g.name} sectionFirst={!!sc}>
      {sc ? (
        <>
          <Section title="Opening hours" />
          <Group>
            {sc.map((d, i) => (
              <Row key={i} first={i === 0} style={i === td ? { backgroundColor: '#fff' } : undefined}>
                <T style={{ flex: 1 }} weight={i === td ? 600 : 400} muted={i !== td}>{WDL[i] + (i === td ? ' · today' : '')}</T>
                <T style={{ fontSize: 14, textAlign: 'right' }} weight={i === td ? 600 : 400} muted={i !== td}>{dayHours(d)}</T>
              </Row>
            ))}
          </Group>
        </>
      ) : null}
      <Group style={{ marginTop: sc ? 2 : 0 }}>
        {g.address ? k('Address', g.address, true) : null}
        {g.phone ? k('Phone', g.phone, !g.address) : null}
        <Row first={!g.address && !g.phone}><T muted style={{ flex: 1 }}>Membership</T><Pill tone={p.cls}>{p.label}</Pill></Row>
        {S.m.plan_name ? k('Plan', S.m.plan_name + (S.m.fee_paise ? ' · ' + inr(S.m.fee_paise) : '')) : null}
      </Group>
      {S.fees.length ? (
        <>
          <Section title="Fee plans" />
          <Group>
            {S.fees.map((f, i) => (
              <Row key={f.id} first={i === 0}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><T weight={600}>{f.name}</T>{f.id === S.m.fee_plan_id ? <Pill tone="ok">Your plan</Pill> : null}</View>
                  <T muted style={{ fontSize: 13.5, lineHeight: 19 }}>{f.months} month{f.months > 1 ? 's' : ''}{f.details ? ' · ' + f.details : ''}</T>
                </View>
                <T weight={700} muted>{inr(f.fee_paise)}</T>
              </Row>
            ))}
          </Group>
        </>
      ) : null}
      {c ? (
        <>
          <Section title="My trainer" />
          <Group>
            <Row first>
              <Avatar text={initials(c.full_name)} />
              <View style={{ flex: 1 }}>
                <T weight={600}>{c.full_name}</T>
                <T muted style={{ fontSize: 13.5, lineHeight: 19 }}>{c.fq_trainers?.speciality || 'Trainer'}{c.fq_trainers?.experience_years ? ' · ' + c.fq_trainers.experience_years + ' yrs' : ''}</T>
              </View>
            </Row>
            {c.fq_trainers?.slots ? k('On the floor', c.fq_trainers.slots) : null}
            {c.fq_trainers?.certifications ? k('Certified', c.fq_trainers.certifications) : null}
            {k('Phone', c.phone)}
          </Group>
        </>
      ) : null}
      {S.events.length ? (
        <>
          <Section title="Events" />
          <Group>
            {S.events.map((e, i) => (
              <Row key={e.id} first={i === 0}>
                <View style={{ width: 42, alignItems: 'center' }}>
                  <Text style={{ fontFamily: fw[700], fontSize: 18, lineHeight: 18, color: colors.fg }}>{parse(e.starts_on).getDate()}</Text>
                  <Text style={{ fontFamily: fw[400], fontSize: 11, color: colors.muted, textTransform: 'uppercase' }}>{MO[parse(e.starts_on).getMonth()]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <T weight={600}>{e.title}</T>
                  <T muted style={{ fontSize: 13.5, lineHeight: 19 }}>{(e.starts_at ? e.starts_at.slice(0, 5) + ' · ' : '') + (e.details || '')}</T>
                </View>
              </Row>
            ))}
          </Group>
        </>
      ) : null}
      {S.notices.length ? (
        <>
          <Section title="Messages" />
          <Group>
            {S.notices.map((n, i) => (
              <Row key={n.id} first={i === 0}>
                <View style={{ flex: 1 }}>
                  <T weight={600}>{n.title}</T>
                  {n.body ? <T muted style={{ fontSize: 13.5, lineHeight: 19 }}>{n.body}</T> : null}
                </View>
                <T muted small>{fmt(key(new Date(n.created_at)))}</T>
              </Row>
            ))}
          </Group>
        </>
      ) : null}
      {S.fac.length ? (
        <>
          <Section title="Facilities" />
          {cats.map((cat) => (
            <Group key={cat} style={{ marginTop: cats.indexOf(cat) ? 2 : 0 }}>
              {S.fac.filter((f) => (f.category || 'Other') === cat).map((f, i) => (
                <Row key={f.id} first={i === 0}>
                  <View style={{ flex: 1 }}>
                    <T weight={600}>{f.name}</T>
                    <T muted style={{ fontSize: 13.5, lineHeight: 19 }}>{cat}{f.quantity > 1 ? ' · ' + f.quantity : ''}{f.note ? ' · ' + f.note : ''}</T>
                  </View>
                  {f.status === 'maintenance' ? <Pill tone="wa">Under repair</Pill> : f.status === 'new' ? <Pill tone="ok">New</Pill> : null}
                </Row>
              ))}
            </Group>
          ))}
        </>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <Button flex={1} label="Change password" onPress={changePassword} />
        <Button flex={1} label="Sign out" onPress={() => { void signOut(); }} />
      </View>
      {pw ? <ChangePasswordSheet onClose={() => setPw(false)} /> : null}
    </Page>
  );
}
