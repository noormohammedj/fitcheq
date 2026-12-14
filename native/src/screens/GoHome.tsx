// Where an address that is not a page of this app, or not a page for this person, ends up: their own first page. Used for the unknown-address
// route and for the router's built-in site map, which would otherwise list every page of the app to anyone who types the address (FIT-146).
import { Redirect } from 'expo-router';
import { useSession } from '@/session/Session';
import { homeFor } from '@/screens/staff/nav';
import { memberPath } from '@/lib/paths';

export function GoHome() {
  const { status, me } = useSession();
  if (status === 'loading') return null;
  if (status !== 'in' || !me) return <Redirect href="/login" />;
  return <Redirect href={(me.profile.role === 'member' ? memberPath('today') : homeFor(me.profile.role === 'admin')) as never} />;
}
