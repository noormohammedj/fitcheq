// The staff menu, ported from NAV_T and NAV_A in js/staff.js. Each entry is [route name, label, icon].
// The member app already uses the URLs /today and /workouts, so the staff pages with those labels are /daily and /library. That way a
// reload or a shared link on a staff page opens the staff page and not the member one.
import type { IconName } from '@/ui/Icon';

export type NavItem = readonly [name: string, label: string, icon: IconName];

export const NAV_TRAINER: readonly NavItem[] = [['daily', 'Today', 'home'], ['members', 'Members', 'users'], ['cperf', 'Client performance', 'progress'], ['templates', 'Diet templates', 'diet'], ['library', 'Workouts', 'workout']];
export const NAV_OWNER: readonly NavItem[] = [
  ['overview', 'Business', 'home'], ['members', 'Members', 'users'], ['cperf', 'Client performance', 'progress'], ['tperf', 'Trainer performance', 'chart'], ['trainers', 'Trainers', 'star'], ['fees', 'Fee plans', 'bill'],
  ['gymprofile', 'Gym and hours', 'clock'], ['facilities', 'Facilities', 'gym'], ['templates', 'Diet templates', 'diet'], ['library', 'Workouts', 'workout'], ['events', 'Events', 'calendar'], ['messages', 'Messages', 'bell'],
];
export const navFor = (isAdmin: boolean): readonly NavItem[] => (isAdmin ? NAV_OWNER : NAV_TRAINER);
// where each person lands after signing in: the owner on Business, a trainer on Today
export const homeFor = (isAdmin: boolean): string => '/' + navFor(isAdmin)[0][0];
