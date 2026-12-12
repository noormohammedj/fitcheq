// Member tab 3: today and the next 7 days of workouts set by the coach, with a two-week summary.
import { Fragment, useState } from 'react';
import { WDL, addDays, dayIdx, fmt, key, today } from '@/lib/dates';
import { coachOf, markWorkout } from '@/data/member';
import { Bar, Card, Empty, Section, T } from '@/ui/primitives';
import { useToast } from '@/ui/Toast';
import { useMember } from './MemberContext';
import { Cols, Page } from './Page';
import { WorkoutCard } from './parts';

export function WorkoutsScreen() {
  const { S, update } = useMember();
  const { toast, fail } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const t = today();
  const past = S.wa.filter((w) => w.on_date < key(t) && w.on_date >= key(addDays(t, -14))), done = past.filter((w) => w.status === 'done').length;

  async function onSet(id: string, v: 'assigned' | 'done' | 'skipped') {
    setBusy(id);
    try { update(await markWorkout(S, id, v)); toast(v === 'done' ? 'Workout done. Well played.' : v === 'skipped' ? 'Marked as skipped' : 'Cleared'); } catch (e) { fail(e); } finally { setBusy(null); }
  }

  return (
    <Page eyebrow={'Set by ' + (coachOf(S)?.full_name || 'your coach')} title="Workouts">
      {past.length ? (
        <Card><T><T weight={700}>{done} of {past.length}</T> workouts done in the last 2 weeks</T><Bar pct={(done / past.length) * 100} green /></Card>
      ) : null}
      {(() => { const days = Array.from({ length: 8 }, (_, i) => {
        const d = addDays(t, i), ws = S.wa.filter((w) => w.on_date === key(d));
        return (
          <Fragment key={i}>
            <Section title={i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WDL[dayIdx(d)]} aside={fmt(d)} />
            {ws.length ? ws.map((w) => <WorkoutCard key={w.id} w={w} editable={i === 0} busy={busy === w.id} onSet={onSet} />) : <Empty slim>Rest day</Empty>}
          </Fragment>
        );
      });
      return <Cols pullLeft pullRight left={days.slice(0, 4)} right={days.slice(4)} />; })()}
    </Page>
  );
}
