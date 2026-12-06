// What every staff screen shares: who is signed in, whether they are the owner, and the "my clients / all members" choice.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadActivity, loadPeople, loadPerf, loadWorkouts } from '@/data/staff';
import type { Me, People, Activity, WorkoutTemplate, Person } from '@/data/types';
import type { PerfData } from '@/lib/perf';
import { useSession } from '@/session/Session';

interface Api {
  me: Me; isAdmin: boolean;
  filter: 'mine' | 'all'; toggleFilter: () => void;
  // the members this person works with: everyone for the owner or when "all" is chosen, otherwise their own clients
  myList: (P: People) => Person[];
}
const Ctx = createContext<Api | null>(null);
export const useStaff = (): Api => { const c = useContext(Ctx); if (!c) throw new Error('useStaff needs a StaffProvider'); return c; };

export function StaffProvider({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'mine' | 'all'>('mine');
  const isAdmin = me?.profile.role === 'admin';
  // the workout library is wanted by several screens; start loading it straight away
  useEffect(() => { if (me) void qc.prefetchQuery({ queryKey: ['workouts'], queryFn: loadWorkouts }); }, [me, qc]);
  const api = useMemo<Api | null>(() => (me ? {
    me, isAdmin, filter, toggleFilter: () => setFilter((f) => (f === 'all' ? 'mine' : 'all')),
    myList: (P) => (isAdmin || filter === 'all' ? P.members : P.members.filter((m) => m.trainer_id === me.user.id)),
  } : null), [me, isAdmin, filter]);
  if (!api) return null;
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

// everyone in the gym; `fresh` makes it reload each time the screen opens (like loadPeople(true) in the web app)
export const usePeople = (fresh?: boolean) => useQuery<People>({ queryKey: ['people'], queryFn: loadPeople, staleTime: fresh ? 0 : Infinity, refetchOnMount: fresh ? 'always' : true });
export const useActivity = (fresh?: boolean) => useQuery<Activity>({ queryKey: ['activity'], queryFn: loadActivity, staleTime: fresh ? 0 : Infinity, refetchOnMount: fresh ? 'always' : true });
export const useWorkouts = () => useQuery<WorkoutTemplate[]>({ queryKey: ['workouts'], queryFn: loadWorkouts, staleTime: Infinity });
export const usePerf = (days: number) => useQuery<PerfData>({ queryKey: ['perf', days], queryFn: () => loadPerf(days), staleTime: 0, refetchOnMount: 'always' });
