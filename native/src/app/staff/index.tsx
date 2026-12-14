import { Redirect } from 'expo-router';
import { homeFor } from '@/screens/staff/nav';
import { useStaff } from '@/screens/staff/StaffContext';

// the owner lands on Business, a trainer on Today
export default function StaffHome() {
  const { isAdmin } = useStaff();
  return <Redirect href={homeFor(isAdmin) as never} />;
}
