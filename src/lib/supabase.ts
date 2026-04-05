import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'admin' | 'officer' | 'viewer';

export interface UserProfile {
  id: string;
  full_name: string;
  role: UserRole;
  department: string;
  badge_number: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FIR {
  id: string;
  fir_number: string;
  complainant_name: string;
  complainant_contact: string;
  complainant_address: string | null;
  incident_date: string;
  incident_location: string;
  incident_description: string;
  assigned_officer_id: string | null;
  status: 'registered' | 'under_investigation' | 'closed';
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CriminalRecord {
  id: string;
  criminal_number: string;
  full_name: string;
  aliases: string[] | null;
  date_of_birth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  address: string | null;
  identification_marks: string | null;
  photo_url: string | null;
  fingerprint_data: string | null;
  criminal_history: any;
  version: number;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Case {
  id: string;
  case_number: string;
  fir_id: string | null;
  title: string;
  description: string;
  status: 'open' | 'under_investigation' | 'closed';
  assigned_officer_id: string | null;
  priority: 'low' | 'medium' | 'high' | 'critical';
  created_by: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

export interface CaseNote {
  id: string;
  case_id: string;
  note: string;
  created_by: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: any;
  ip_address: string | null;
  created_at: string;
}
