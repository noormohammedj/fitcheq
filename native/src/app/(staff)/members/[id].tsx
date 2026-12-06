import { useLocalSearchParams } from 'expo-router';
import { StaffPage } from '@/screens/staff/StaffPage';
import { Empty } from '@/ui/primitives';

// Ported in the next steps of Phase 2.
export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StaffPage title="Member"><Empty>Coming soon in the new app. ({id})</Empty></StaffPage>;
}
