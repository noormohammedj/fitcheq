// Loads the member's data once and shares it with all five tabs. Writes go through `update`, so every tab sees the change straight away.
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadMemberData } from '@/data/member';
import type { MemberData } from '@/data/types';
import { errorText } from '@/auth/auth';
import { useSession } from '@/session/Session';
import { T , Button } from '@/ui/primitives';
import { View } from 'react-native';

interface Api { S: MemberData; update: (next: MemberData) => void; reload: () => void }
const Ctx = createContext<Api | null>(null);
export const useMember = (): Api => { const c = useContext(Ctx); if (!c) throw new Error('useMember needs a MemberProvider'); return c; };

export function MemberProvider({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const qc = useQueryClient();
  const key = useMemo(() => ['member', me?.user.id], [me?.user.id]);
  const { data, error, refetch } = useQuery({ queryKey: key, queryFn: () => loadMemberData(me!), enabled: !!me, staleTime: Infinity });
  const update = useCallback((next: MemberData) => qc.setQueryData(key, next), [qc, key]);
  if (error) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}><T muted center>{errorText(error)}</T><Button label="Try again" onPress={() => refetch()} /></View>;
  if (!data) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}><T muted>Loading your plan…</T></View>;
  return <Ctx.Provider value={{ S: data, update, reload: () => refetch() }}>{children}</Ctx.Provider>;
}
