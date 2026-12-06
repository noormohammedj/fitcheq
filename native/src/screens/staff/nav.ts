// The staff menu, ported from NAV_T and NAV_A in js/staff.js. Each entry is [route name, label, icon].
import type { IconName } from '@/ui/Icon';

export type NavItem = readonly [name: string, label: string, icon: IconName];

export const NAV_TRAINER: readonly NavItem[] = [['today', 'Today', 'home'], ['members', 'Members', 'users'], ['cperf', 'Client performance', 'progress'], ['templates', 'Diet templates', 'diet'], ['workouts', 'Workouts', 'workout']];
export const NAV_OWNER: readonly NavItem[] = [
  ['overview', 'Business', 'home'], ['members', 'Members', 'users'], ['cperf', 'Client performance', 'progress'], ['tperf', 'Trainer performance', 'chart'], ['trainers', 'Trainers', 'star'], ['fees', 'Fee plans', 'bill'],
  ['gymprofile', 'Gym and hours', 'clock'], ['facilities', 'Facilities', 'gym'], ['templates', 'Diet templates', 'diet'], ['workouts', 'Workouts', 'workout'], ['events', 'Events', 'calendar'], ['messages', 'Messages', 'bell'],
];
export const navFor = (isAdmin: boolean): readonly NavItem[] => (isAdmin ? NAV_OWNER : NAV_TRAINER);
// where each person lands after signing in: the owner on Business, a trainer on Today
export const homeFor = (isAdmin: boolean): string => '/' + navFor(isAdmin)[0][0];
