// the one table shape the app types by hand, the client is untyped otherwise
export type Profile = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  date_of_birth: string | null;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  neurodiversity_profile: string[] | null;
  expertise: string[] | null;
  hourly_rate: number | null;
  years_experience: number | null;
  age: number | null;
  other_needs: string | null;
  grade_level: string | null;
  interests: string[] | null;
  full_name: string | null;
};
