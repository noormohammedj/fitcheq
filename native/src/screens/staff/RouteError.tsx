// What a staff page shows if it crashes while drawing. The old web app kept its menu and showed "Something went wrong"; so does this.
// expo-router uses it as each route's `ErrorBoundary`, drawn inside the route, so the menu around it stays and opening another page recovers.
// Phones have no refresh button, so unlike the old page this one also offers Try again.
import { useEffect } from 'react';
import { log } from '@/lib/log';
import { Button } from '@/ui/primitives';
import { StaffPage } from './StaffPage';

export function StaffRouteError({ error, retry }: { error: Error; retry: () => Promise<void> | void }) {
  useEffect(() => { log.error('ui.screen_crashed', error, { area: 'staff' }); }, [error]);
  return <StaffPage title="Something went wrong" sub="Please refresh the page." actions={<Button kind="dark" label="Try again" onPress={() => { void retry(); }} />} />;
}
