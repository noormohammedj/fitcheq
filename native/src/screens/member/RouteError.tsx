// What a member tab shows if it crashes while drawing: the tab bar stays, and this page takes the tab's place.
// expo-router uses it as the route's `ErrorBoundary` (it hands over the error and a retry function).
import { useEffect } from 'react';
import { log } from '@/lib/log';
import { Button, T } from '@/ui/primitives';
import { Page } from './Page';

export function RouteError({ error, retry }: { error: Error; retry: () => Promise<void> | void }) {
  useEffect(() => { log.error('ui.screen_crashed', error, { area: 'member' }); }, [error]);
  return (
    <Page title="Something went wrong">
      <T muted style={{ marginBottom: 14 }}>Please refresh the page.</T>
      <Button kind="dark" label="Try again" onPress={() => { void retry(); }} />
    </Page>
  );
}
