
-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'officer', 'viewer')),
  department text NOT NULL,
  badge_number text UNIQUE NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create firs table
CREATE TABLE IF NOT EXISTS firs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fir_number text UNIQUE NOT NULL,
  complainant_name text NOT NULL,
  complainant_contact text NOT NULL,
  complainant_address text,
  incident_date timestamptz NOT NULL,
  incident_location text NOT NULL,
  incident_description text NOT NULL,
  assigned_officer_id uuid REFERENCES user_profiles(id),
  status text DEFAULT 'registered' CHECK (status IN ('registered', 'under_investigation', 'closed')),
  created_by uuid REFERENCES user_profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create criminal_records table
CREATE TABLE IF NOT EXISTS criminal_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criminal_number text UNIQUE NOT NULL,
  full_name text NOT NULL,
  aliases text[],
  date_of_birth date,
  gender text CHECK (gender IN ('male', 'female', 'other')),
  address text,
  identification_marks text,
  photo_url text,
  fingerprint_data text,
  criminal_history jsonb DEFAULT '[]'::jsonb,
  version integer DEFAULT 1,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES user_profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create criminal_record_updates table
CREATE TABLE IF NOT EXISTS criminal_record_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  criminal_record_id uuid REFERENCES criminal_records(id) ON DELETE CASCADE NOT NULL,
  requested_by uuid REFERENCES user_profiles(id) NOT NULL,
  requested_changes jsonb NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES user_profiles(id),
  review_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create cases table
CREATE TABLE IF NOT EXISTS cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_number text UNIQUE NOT NULL,
  fir_id uuid REFERENCES firs(id),
  title text NOT NULL,
  description text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'under_investigation', 'closed')),
  assigned_officer_id uuid REFERENCES user_profiles(id),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  created_by uuid REFERENCES user_profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  closed_at timestamptz
);

-- Create case_notes table
CREATE TABLE IF NOT EXISTS case_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  note text NOT NULL,
  created_by uuid REFERENCES user_profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES user_profiles(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  details jsonb,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_firs_fir_number ON firs(fir_number);
CREATE INDEX IF NOT EXISTS idx_firs_status ON firs(status);
CREATE INDEX IF NOT EXISTS idx_firs_assigned_officer ON firs(assigned_officer_id);
CREATE INDEX IF NOT EXISTS idx_firs_created_at ON firs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_criminal_records_criminal_number ON criminal_records(criminal_number);
CREATE INDEX IF NOT EXISTS idx_criminal_records_full_name ON criminal_records(full_name);

CREATE INDEX IF NOT EXISTS idx_cases_case_number ON cases(case_number);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_assigned_officer ON cases(assigned_officer_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE firs ENABLE ROW LEVEL SECURITY;
ALTER TABLE criminal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE criminal_record_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_profiles
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert profiles"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update profiles"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS Policies for firs
CREATE POLICY "Authenticated users can view FIRs"
  ON firs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Officers and admins can create FIRs"
  ON firs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() 
      AND role IN ('officer', 'admin')
      AND is_active = true
    )
  );

CREATE POLICY "Officers can update own or assigned FIRs"
  ON firs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid()
      AND up.is_active = true
      AND (
        up.role = 'admin'
        OR firs.created_by = auth.uid()
        OR firs.assigned_officer_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid()
      AND up.is_active = true
      AND (
        up.role = 'admin'
        OR firs.created_by = auth.uid()
        OR firs.assigned_officer_id = auth.uid()
      )
    )
  );

-- RLS Policies for criminal_records
CREATE POLICY "Authenticated users can view criminal records"
  ON criminal_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Officers and admins can create criminal records"
  ON criminal_records FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() 
      AND role IN ('officer', 'admin')
      AND is_active = true
    )
  );

CREATE POLICY "Admins can update criminal records"
  ON criminal_records FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    )
  );

-- RLS Policies for criminal_record_updates
CREATE POLICY "Authenticated users can view update requests"
  ON criminal_record_updates FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Officers can create update requests"
  ON criminal_record_updates FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() 
      AND role IN ('officer', 'admin')
      AND is_active = true
    )
  );

CREATE POLICY "Admins can update request status"
  ON criminal_record_updates FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    )
  );

-- RLS Policies for cases
CREATE POLICY "Authenticated users can view cases"
  ON cases FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Officers and admins can create cases"
  ON cases FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() 
      AND role IN ('officer', 'admin')
      AND is_active = true
    )
  );

CREATE POLICY "Officers can update own or assigned cases"
  ON cases FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid()
      AND up.is_active = true
      AND (
        up.role = 'admin'
        OR cases.created_by = auth.uid()
        OR cases.assigned_officer_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid()
      AND up.is_active = true
      AND (
        up.role = 'admin'
        OR cases.created_by = auth.uid()
        OR cases.assigned_officer_id = auth.uid()
      )
    )
  );

-- RLS Policies for case_notes
CREATE POLICY "Authenticated users can view case notes"
  ON case_notes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND is_active = true
    )
  );

CREATE POLICY "Officers can create case notes"
  ON case_notes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() 
      AND role IN ('officer', 'admin')
      AND is_active = true
    )
  );

-- RLS Policies for audit_logs
CREATE POLICY "Admins can view all audit logs"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    )
  );

CREATE POLICY "System can insert audit logs"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Function to generate FIR number
CREATE OR REPLACE FUNCTION generate_fir_number()
RETURNS text AS $$
DECLARE
  year_part text;
  seq_part text;
BEGIN
  year_part := to_char(now(), 'YYYY');
  seq_part := LPAD((SELECT COUNT(*) + 1 FROM firs WHERE fir_number LIKE 'FIR/' || year_part || '/%')::text, 6, '0');
  RETURN 'FIR/' || year_part || '/' || seq_part;
END;
$$ LANGUAGE plpgsql;

-- Function to generate criminal number
CREATE OR REPLACE FUNCTION generate_criminal_number()
RETURNS text AS $$
DECLARE
  year_part text;
  seq_part text;
BEGIN
  year_part := to_char(now(), 'YYYY');
  seq_part := LPAD((SELECT COUNT(*) + 1 FROM criminal_records WHERE criminal_number LIKE 'CR/' || year_part || '/%')::text, 6, '0');
  RETURN 'CR/' || year_part || '/' || seq_part;
END;
$$ LANGUAGE plpgsql;

-- Function to generate case number
CREATE OR REPLACE FUNCTION generate_case_number()
RETURNS text AS $$
DECLARE
  year_part text;
  seq_part text;
BEGIN
  year_part := to_char(now(), 'YYYY');
  seq_part := LPAD((SELECT COUNT(*) + 1 FROM cases WHERE case_number LIKE 'CASE/' || year_part || '/%')::text, 6, '0');
  RETURN 'CASE/' || year_part || '/' || seq_part;
END;
$$ LANGUAGE plpgsql;

-- Triggers to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_firs_updated_at
  BEFORE UPDATE ON firs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_criminal_records_updated_at
  BEFORE UPDATE ON criminal_records
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_criminal_record_updates_updated_at
  BEFORE UPDATE ON criminal_record_updates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_cases_updated_at
  BEFORE UPDATE ON cases
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();