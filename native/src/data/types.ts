// Row types written from supabase/migrations/*.sql (core + v2). Money is in paise. Numeric columns arrive as numbers.
export type Role = 'admin' | 'trainer' | 'member';

export interface Gym {
  id: string; name: string; address: string | null; phone: string | null; about: string | null; hours: string | null;
  schedule: { closed: boolean; slots: [string, string][] }[]; created_at: string;
}

export interface Profile { id: string; gym_id: string; role: Role; full_name: string; phone: string; active: boolean; created_at: string }

export interface Me { user: { id: string }; profile: Profile; gym: Gym }
