import { useLocalSearchParams } from 'expo-router';
import MemberPage from '@/screens/staff/member/MemberPage';

export default function MemberRoute() {
  const { id, day } = useLocalSearchParams<{ id: string; day?: string }>();
  return <MemberPage key={id} id={id} day={day} />;
}
export { StaffRouteError as ErrorBoundary } from '@/screens/staff/RouteError';
