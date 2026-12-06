import { Page } from '@/screens/member/Page';
import { Button, Empty } from '@/ui/primitives';
import { useSession } from '@/session/Session';

// The trainer and owner screens are ported in Phase 2.
export default function StaffHome() {
  const { me, signOut } = useSession();
  return (
    <Page eyebrow={me?.profile.role === 'admin' ? 'Owner' : 'Trainer'} title={me?.profile.full_name ?? ''}>
      <Empty>The staff screens are coming soon in the new app.</Empty>
      <Button label="Sign out" onPress={signOut} style={{ marginTop: 16 }} />
    </Page>
  );
}
