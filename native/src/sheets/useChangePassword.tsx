// "Change password" with the checks the web app makes first: sample-data mode and the shared trial logins can't change it.
import { useState, type ReactElement } from 'react';
import { isTrialPhone } from '@/lib/format';
import { useSession } from '@/session/Session';
import { useToast } from '@/ui/Toast';
import { ChangePasswordSheet } from './ChangePasswordSheet';

export function useChangePassword(): { start: () => void; sheet: ReactElement | null } {
  const { me, preview } = useSession();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const start = () => {
    if (preview) return toast('This is a preview with sample data');
    if (isTrialPhone(me?.profile.phone)) return toast('Trial logins keep their password so everyone can use them');
    setOpen(true);
  };
  return { start, sheet: open ? <ChangePasswordSheet onClose={() => setOpen(false)} /> : null };
}
