export type Resource = {
  id: string;
  name: string;
  verified?: boolean;
  claimed_by?: string | null;
  edits_frozen?: boolean | null;
  hours?: string | null;
  rating?: number | null;
  review_count?: number;
  experience_years?: number | null;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  phone?: string;
  email?: string;
  website?: string;
  tags?: string[];
  lat?: number;
  lng?: number;
  radius_m?: number | null;
};

export type Review = {
  id: string;
  user_id: string;
  reviewer_name: string;
  rating: number;
  review_text: string;
  created_at: string;
  provider_reply?: string | null;
  replied_at?: string | null;
};

export type AddressForm = Record<"address" | "city" | "state" | "zip_code" | "country", string>;
