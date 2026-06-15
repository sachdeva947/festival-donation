-- =============================================
-- FESTIVAL DONATION TRACKER - SUPABASE SCHEMA
-- The Delhi Ramlila Club
-- =============================================

-- 1. FESTIVALS TABLE
CREATE TABLE festivals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  year INT NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. VOLUNTEERS TABLE (linked to Supabase Auth)
CREATE TABLE volunteers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'volunteer' CHECK (role IN ('admin', 'volunteer')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. DONATIONS TABLE
CREATE TABLE donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  festival_id UUID REFERENCES festivals(id) ON DELETE CASCADE,
  volunteer_id UUID REFERENCES volunteers(id) ON DELETE SET NULL,
  receipt_no TEXT UNIQUE NOT NULL,
  donor_name TEXT NOT NULL,
  donor_phone TEXT,
  donor_address TEXT,
  amount NUMERIC(10,2) NOT NULL,
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('Cash', 'UPI', 'Cheque', 'Online Transfer')),
  cheque_no TEXT,
  upi_ref TEXT,
  notes TEXT,
  donated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. RECEIPT NUMBER SEQUENCE (per festival)
CREATE SEQUENCE IF NOT EXISTS receipt_seq START 1001;

-- Function to generate receipt number
CREATE OR REPLACE FUNCTION generate_receipt_no(festival_id UUID)
RETURNS TEXT AS $$
DECLARE
  fest_name TEXT;
  seq_val INT;
BEGIN
  SELECT UPPER(LEFT(name, 3)) INTO fest_name FROM festivals WHERE id = festival_id;
  seq_val := nextval('receipt_seq');
  RETURN fest_name || '-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(seq_val::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE festivals ENABLE ROW LEVEL SECURITY;
ALTER TABLE volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations ENABLE ROW LEVEL SECURITY;

-- Festivals: all logged-in users can read; only admin can write
CREATE POLICY "festivals_read" ON festivals FOR SELECT TO authenticated USING (true);
CREATE POLICY "festivals_admin_write" ON festivals FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM volunteers WHERE auth_user_id = auth.uid() AND role = 'admin'));

-- Volunteers: all can read; only admin can write
CREATE POLICY "volunteers_read" ON volunteers FOR SELECT TO authenticated USING (true);
CREATE POLICY "volunteers_admin_write" ON volunteers FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM volunteers WHERE auth_user_id = auth.uid() AND role = 'admin'));

-- Donations: volunteers see own; admin sees all
CREATE POLICY "donations_volunteer_read" ON donations FOR SELECT TO authenticated
  USING (
    volunteer_id = (SELECT id FROM volunteers WHERE auth_user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM volunteers WHERE auth_user_id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "donations_insert" ON donations FOR INSERT TO authenticated
  WITH CHECK (
    volunteer_id = (SELECT id FROM volunteers WHERE auth_user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM volunteers WHERE auth_user_id = auth.uid() AND role = 'admin')
  );
CREATE POLICY "donations_admin_update" ON donations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM volunteers WHERE auth_user_id = auth.uid() AND role = 'admin'));

-- =============================================
-- SEED DATA - First Festival
-- =============================================

INSERT INTO festivals (name, year, description, start_date, end_date, is_active)
VALUES ('Ramlila 2026', 2026, 'Annual Ramlila Festival by The Delhi Ramlila Club', '2026-10-01', '2026-10-12', true);
