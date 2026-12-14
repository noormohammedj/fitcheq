import { Redirect } from 'expo-router';
import { memberPath } from '@/lib/paths';

// the member area's own address ("/member") opens on Today
export default function MemberHome() {
  return <Redirect href={memberPath('today') as never} />;
}
