// The staff app (trainer and owner): the menu frame around whichever screen is open.
import { Slot } from 'expo-router';
import { StaffProvider } from '@/screens/staff/StaffContext';
import { StaffShell } from '@/screens/staff/StaffShell';

export default function StaffLayout() {
  return (
    <StaffProvider>
      <StaffShell><Slot /></StaffShell>
    </StaffProvider>
  );
}
