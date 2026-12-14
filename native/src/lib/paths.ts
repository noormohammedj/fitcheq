// Every page address of the app. There are two areas, each under its own first part of the address, so a member page and a staff page can never
// share an address (the member Gym tab is /member/gym; a trainer's page of the same name would be /staff/gym):
//   /member/...   the member app: today, diet, workouts, progress, gym
//   /staff/...    the trainer and owner app: the owner opens every page of the menu, a trainer only the trainer's pages (see screens/staff/nav.ts)
// `/` and any address that is not a page send the person to their own first page (screens/GoHome.tsx).
export const staffPath = (page: string): string => '/staff/' + page;
export const memberPath = (page: string): string => '/member/' + page;
