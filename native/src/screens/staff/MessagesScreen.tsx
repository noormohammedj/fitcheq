// Messages (owner): what members see in their apps, and reminders sent to one member. Ported from vMessages() in js/staff.js.
import { useState } from 'react';
import { Pressable } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteNotice, loadNotices } from '@/data/settings';
import { fmt, key } from '@/lib/dates';
import { NoticeSheet } from '@/sheets/NoticeSheet';
import { colors } from '@/theme/tokens';
import { Button, Empty, Pill, type Tone } from '@/ui/primitives';
import { Icon } from '@/ui/Icon';
import { ListRow, Panel } from '@/ui/staff';
import { useToast } from '@/ui/Toast';
import { Loaded, StaffPage } from './StaffPage';
import { usePeople } from './StaffContext';

const KIND: Record<string, [string, Tone]> = { payment: ['Payment', 'wa'], event: ['Event', 'ac'], general: ['Message', 'plain'], attendance: ['Missed you', 'no'] };

export default function MessagesScreen() {
  const qc = useQueryClient(), { toast, fail } = useToast();
  const notices = useQuery({ queryKey: ['notices'], queryFn: loadNotices, staleTime: 0, refetchOnMount: 'always' }), people = usePeople();
  const [open, setOpen] = useState(false);
  const changed = () => { void qc.invalidateQueries({ queryKey: ['notices'] }); };
  async function remove(id: string) { try { await deleteNotice(id); toast('Deleted'); changed(); } catch (e) { fail(e); } }
  return (
    <Loaded title="Messages" queries={[notices, people]}>
      {() => {
        const ns = notices.data!, P = people.data!;
        return (
          <StaffPage title="Messages" sub="Messages appear in members’ apps. Reminders go only to that member." actions={<Button kind="dark" icon="plus" label="New message" onPress={() => setOpen(true)} />}>
            {ns.length ? (
              <Panel>
                {ns.map((n, i) => {
                  const [label, tone] = KIND[n.kind] ?? [n.kind, 'plain' as Tone];
                  const to = n.member_id ? 'To ' + (P.byId[n.member_id]?.full_name || 'member') : 'To everyone';
                  return (
                    <ListRow key={n.id} first={i === 0} title={n.title} sub={to + ' · ' + fmt(key(new Date(n.created_at))) + (n.body ? ' · ' + n.body : '')} lead={<Pill tone={tone}>{label}</Pill>}>
                      <Pressable accessibilityRole="button" accessibilityLabel="Delete" onPress={() => { void remove(n.id); }} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={16} color={colors.faint} /></Pressable>
                    </ListRow>
                  );
                })}
              </Panel>
            ) : <Empty>No messages sent yet.</Empty>}
            {open ? <NoticeSheet people={P} onClose={() => setOpen(false)} onChanged={changed} /> : null}
          </StaffPage>
        );
      }}
    </Loaded>
  );
}
