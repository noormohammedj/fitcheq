import { useLocalSearchParams } from 'expo-router';
import MemberPage from '@/screens/staff/member/MemberPage';

export default function MemberRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MemberPage key={id} id={id} />;
}
