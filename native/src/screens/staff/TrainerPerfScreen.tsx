// Trainer performance (owner): who follows up with their clients. Ported from vTrainerPerf() in js/staff.js.
import { Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ago, pctTxt, SCORE_HELP, trainerStats } from '@/lib/perf';
import { breakpoints, colors, fonts } from '@/theme/tokens';
import { Banner, Button, Empty, Pill, T } from '@/ui/primitives';
import { ScoreBar, WindowSwitch } from '@/ui/staff';
import { Loaded, StaffPage } from './StaffPage';
import { usePeople, usePerf, useStaff } from './StaffContext';
import { staffPath } from '@/lib/paths';

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 6 }}><T size={13.5} muted>{label}</T><View>{typeof children === 'string' ? <T size={13.5}>{children}</T> : children}</View></View>;
}

export default function TrainerPerfScreen() {
  const { win, setWin, setCtrainer } = useStaff();
  const router = useRouter(), narrow = useWindowDimensions().width <= breakpoints.stack;
  const people = usePeople(true), perf = usePerf(win);
  return (
    <Loaded title="Trainer performance" queries={[people, perf]}>
      {() => {
        const P = people.data!, D = perf.data!;
        const rows = P.trainers.filter((x) => x.p.role === 'trainer').map((x) => ({ x, s: trainerStats(x.p.id, P.members, D) })).sort((a, b) => (b.s.score ?? -1) - (a.s.score ?? -1));
        const unassigned = P.members.filter((m) => m.p.active && !m.trainer_id).length;
        return (
          <StaffPage title="Trainer performance" sub={'Who is doing well and who follows up with their clients. Last ' + win + ' days.'} actions={<WindowSwitch days={win} onChange={setWin} />}>
            {unassigned ? (
              <View style={{ marginBottom: 16 }}>
                <Banner tone="wa" icon="users"><T size={14}><Text style={{ fontFamily: fonts.bold }}>{unassigned + ' member' + (unassigned > 1 ? 's have' : ' has') + ' no trainer.'}</Text>{' Assign them from Members → Edit.'}</T></Banner>
              </View>
            ) : null}
            {rows.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {rows.map(({ x, s }, i) => (
                  <View key={x.p.id} style={{ flexBasis: narrow ? '100%' : 330, flexGrow: 1, flexShrink: 1, minWidth: 0, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 16, gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.fg, alignItems: 'center', justifyContent: 'center' }}><T size={14} weight={700} color="#fff">{String(i + 1)}</T></View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <T weight={700}>{x.p.full_name}</T>
                        <T size={12.5} muted>{s.mine.length + ' active client' + (s.mine.length === 1 ? '' : 's') + ' · last planned ' + ago(s.lastPlan)}</T>
                      </View>
                    </View>
                    <View style={{ marginVertical: 4 }}><ScoreBar value={s.score} /></View>
                    <View>
                      <Line label="Plans ready, next 3 days">{pctTxt(s.planCov)}</Line>
                      <Line label="Away clients reminded">{s.away ? s.followed + ' of ' + s.away : 'none away'}</Line>
                      <Line label="Reminders sent">{String(s.reminders)}</Line>
                      <Line label="Client workouts done">{pctTxt(s.avgAtt)}</Line>
                      <Line label="Client meals had">{pctTxt(s.avgMeals)}</Line>
                      <Line label="Average progress to target">{pctTxt(s.avgGoal)}</Line>
                      <Line label="On track · at risk"><View style={{ flexDirection: 'row', gap: 6 }}><Pill tone="ok">{String(s.onTrack)}</Pill><Pill tone="no">{String(s.atRisk)}</Pill></View></Line>
                    </View>
                    <View style={{ flexDirection: 'row' }}><Button small label="See their clients" onPress={() => { setCtrainer(x.p.id); router.navigate(staffPath('client-performance') as never); }} /></View>
                  </View>
                ))}
              </View>
            ) : <Empty>No trainers yet.</Empty>}
            <T size={12.5} muted style={{ marginTop: 12 }}>{SCORE_HELP}</T>
          </StaffPage>
        );
      }}
    </Loaded>
  );
}
