// Events (owner): what members see on their Today screen. Ported from vEvents() in js/staff.js.
import { useState } from 'react';
import { View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadEvents } from '@/data/settings';
import type { GymEvent } from '@/data/types';
import { key, MO, parse, today } from '@/lib/dates';
import { EventSheet } from '@/sheets/EventSheet';
import { Button, Empty, T } from '@/ui/primitives';
import { ListRow, Panel } from '@/ui/staff';
import { Loaded, StaffPage } from './StaffPage';

type Open = { event?: GymEvent } | null;

export default function EventsScreen() {
  const qc = useQueryClient(), q = useQuery({ queryKey: ['events'], queryFn: loadEvents, staleTime: 0, refetchOnMount: 'always' });
  const [open, setOpen] = useState<Open>(null);
  return (
    <Loaded title="Events" queries={[q]}>
      {() => {
        const es = q.data!, now = key(today());
        return (
          <StaffPage title="Events" sub="Members see upcoming events on their Today screen." actions={<Button kind="dark" icon="plus" label="New event" onPress={() => setOpen({})} />}>
            {es.length ? (
              <Panel>
                {es.map((e, i) => {
                  const d = parse(e.starts_on);
                  return (
                    <ListRow key={e.id} first={i === 0} off={e.starts_on < now} title={e.title} sub={(e.starts_at ? e.starts_at.slice(0, 5) + ' · ' : '') + (e.details || '')}
                      lead={<View style={{ width: 42, alignItems: 'center' }}><T size={18} weight={700} style={{ lineHeight: 18 }}>{String(d.getDate())}</T><T size={11} muted style={{ textTransform: 'uppercase' }}>{MO[d.getMonth()]}</T></View>}>
                      <Button small label="Edit" onPress={() => setOpen({ event: e })} />
                    </ListRow>
                  );
                })}
              </Panel>
            ) : <Empty>No events yet.</Empty>}
            {open ? <EventSheet event={open.event} onClose={() => setOpen(null)} onChanged={() => { void qc.invalidateQueries({ queryKey: ['events'] }); }} /> : null}
          </StaffPage>
        );
      }}
    </Loaded>
  );
}
