// The pieces of the member screens that more than one tab uses, ported from js/member.js (goalCard, weekLine, mealRows, workoutCard).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fmt, key } from '@/lib/dates';
import { inr } from '@/lib/format';
import { adherence, consistencyOf, goalOf, logOf, mealsFor, weekPeriod } from '@/data/member';
import type { MemberData, WorkoutAssignment } from '@/data/types';
import { colors, fw } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';
import { Bar, Button, Card, Empty, Group, Pill, Row, T } from '@/ui/primitives';

export function GoalCard({ S, compact, onSetGoal }: { S: MemberData; compact?: boolean; onSetGoal?: () => void }) {
  const g = goalOf(S);
  if (!g) {
    return (
      <Card>
        <T weight={700}>Set your goal</T>
        <T muted small style={{ marginVertical: 6 }}>Add your target weight in Progress to see how close you are.</T>
        <Button small label="Set my goal" onPress={onSetGoal} />
      </Card>
    );
  }
  const a = Math.round(g.adherence * 100);
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}><T muted small>Your goal</T><T size={26} weight={700} style={s.tab}>{Math.round(g.pct)}% there</T></View>
        <View style={{ alignItems: 'flex-end' }}><T muted small>{g.gain ? 'Gained' : 'Lost'}</T><T size={17} weight={700} style={s.tab}>{g.moved.toFixed(1)} kg</T></View>
        <View style={{ alignItems: 'flex-end' }}><T muted small>To go</T><T size={17} weight={700} style={s.tab}>{g.toGo.toFixed(1)} kg</T></View>
      </View>
      <Bar pct={g.pct} green />
      {compact ? null : (
        <T small style={{ marginTop: 10 }}>
          {g.toGo === 0 ? 'You’ve reached your target. Talk to your coach about the next goal.' : (
            <>
              You followed <T small weight={700}>{a}%</T> of your meals in the last 2 weeks.{' '}
              {g.eta ? <>At this pace you reach <T small weight={700}>{S.m.target_weight} kg</T> around <T small weight={700}>{fmt(g.eta, true)}</T>.</> : 'At this pace you won’t reach your target yet.'}
              {a < 95 && g.etaFull ? <> Follow every meal and it’s <T small weight={700}>{fmt(g.etaFull, true)}</T>.</> : null}
            </>
          )}
        </T>
      )}
    </Card>
  );
}

export function WeekCard({ S }: { S: MemberData }) {
  const w = weekPeriod(S), c = consistencyOf(S, 30);
  const cell = (big: React.ReactNode, label: string, first?: boolean) => (
    <View style={[{ flex: 1, alignItems: 'center' }, !first && { borderLeftWidth: 1, borderLeftColor: colors.surface2 }]}>
      <T size={20} weight={700} style={s.tab}>{big}</T><Text style={s.cap}>{label}</Text>
    </View>
  );
  return (
    <Card>
      <T muted small>This week</T>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>
        {cell(<>{w.done}<T muted small weight={500}>/{w.planned}</T></>, 'workouts', true)}
        {cell(w.meals == null ? '—' : Math.round(w.meals * 100) + '%', 'meals had')}
        {cell(c.streak, 'in a row')}
      </View>
    </Card>
  );
}

export function MealRows({ S, d, editable, onSet, busyKey }: { S: MemberData; d: Date; editable: boolean; onSet: (dk: string, meal: string, v: 'done' | 'skipped') => void; busyKey?: string | null }) {
  const ms = mealsFor(S, d);
  if (!ms.length) return <Empty>Your trainer hasn’t set your meals for this day yet.</Empty>;
  return (
    <Group>
      {ms.map((x, i) => {
        const st = logOf(S, d, x.id), dk = key(d), busy = busyKey === dk + x.id;
        return (
          <Row key={x.id} first={i === 0}>
            {editable ? (
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: st === 'done', disabled: busy }} aria-checked={st === 'done'} accessibilityLabel={'I had ' + x.name} disabled={busy} onPress={() => onSet(dk, x.id, 'done')} style={[s.chk, st === 'done' && s.chkOn]}>
                {st === 'done' ? <Icon name="check" size={16} color="#fff" strokeWidth={3} /> : null}
              </Pressable>
            ) : <View style={[s.chk, s.chkGhost]} />}
            <View style={{ flex: 1 }}>
              <T weight={600} style={st === 'skipped' ? s.struck : undefined}>{x.name} <T muted small weight={600}>{x.time}{x.kcal ? ' · ' + x.kcal + ' kcal' : ''}</T></T>
              <T muted style={[{ fontSize: 13.5, lineHeight: 19 }, st === 'skipped' && s.struck]}>{x.items}</T>
            </View>
            {editable ? (
              <Pressable accessibilityRole="button" accessibilityLabel={(st === 'skipped' ? 'Skipped ' : 'Skip ') + x.name} disabled={busy} onPress={() => onSet(dk, x.id, 'skipped')} style={[s.skip, st === 'skipped' && { backgroundColor: colors.noSoft }]}>
                <Text style={{ fontFamily: fw[600], fontSize: 13, color: st === 'skipped' ? colors.no : colors.muted }}>{st === 'skipped' ? 'Skipped' : 'Skip'}</Text>
              </Pressable>
            ) : null}
          </Row>
        );
      })}
    </Group>
  );
}

export function WorkoutCard({ w, editable, onSet, busy }: { w: WorkoutAssignment; editable: boolean; onSet: (id: string, v: 'assigned' | 'done' | 'skipped') => void; busy?: boolean }) {
  const ex = Array.isArray(w.exercises) ? w.exercises : [];
  return (
    <Card tint={w.status === 'done' ? 'ok' : w.status === 'skipped' ? 'no' : undefined}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <T weight={700}>{w.title}</T>
          <T muted small>{ex.length ? ex.length + ' exercises' : ''}{w.note ? ' · ' + w.note : ''}</T>
        </View>
        {w.status === 'done' ? <Pill tone="ok">Done</Pill> : w.status === 'skipped' ? <Pill tone="no">Skipped</Pill> : null}
      </View>
      {ex.length ? (
        <View style={{ marginTop: 8 }}>
          {ex.map((e, i) => (
            <View key={i} style={s.ex}><T style={{ fontSize: 14, flex: 1 }}>{e.name}</T><T muted style={[{ fontSize: 14 }, s.tab]}>{e.sets || ''}</T></View>
          ))}
        </View>
      ) : null}
      {editable ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Button flex={1} busy={busy} kind={w.status === 'done' ? 'ok' : 'green'} icon={w.status === 'done' ? 'check' : undefined} label={w.status === 'done' ? 'Done' : 'Mark as done'} onPress={() => onSet(w.id, w.status === 'done' ? 'assigned' : 'done')} />
          <Button busy={busy} kind={w.status === 'skipped' ? 'no' : 'plain'} label={w.status === 'skipped' ? 'Skipped' : 'Skip'} style={{ width: 100 }} onPress={() => onSet(w.id, w.status === 'skipped' ? 'assigned' : 'skipped')} />
        </View>
      ) : null}
    </Card>
  );
}

export { adherence, inr };

const s = StyleSheet.create({
  tab: { fontVariant: ['tabular-nums'] },
  cap: { fontFamily: fw[400], fontSize: 11.5, lineHeight: 16, color: colors.muted },
  chk: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.faint, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  chkOn: { backgroundColor: colors.ok, borderColor: colors.ok },
  chkGhost: { borderStyle: 'dashed', borderColor: colors.surface2 },
  skip: { backgroundColor: '#fff', paddingVertical: 6, paddingHorizontal: 11, borderRadius: 99 },
  struck: { textDecorationLine: 'line-through', textDecorationColor: colors.faint, color: colors.muted },
  ex: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 7, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.07)' },
});
