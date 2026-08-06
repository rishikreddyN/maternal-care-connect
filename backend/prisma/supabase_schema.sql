-- AmmaCare Supabase Schema Migration (Phase 1 + Phase 2 + Daily Check-ins)

CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    onboarding_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customer_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
    age INTEGER,
    blood_group TEXT,
    lmp_date DATE,
    edd_date DATE,
    is_first_pregnancy BOOLEAN DEFAULT true,
    is_high_risk BOOLEAN DEFAULT false,
    high_risk_conditions TEXT[],
    pregnancy_week INTEGER,
    trimester INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hospitals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hospital_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('doctor', 'nurse')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.patient_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
    nurse_id UUID REFERENCES public.hospital_users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.daily_checkins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
    checkin_time TIMESTAMPTZ DEFAULT NOW(),
    took_iron BOOLEAN DEFAULT false,
    took_calcium BOOLEAN DEFAULT false,
    drank_water BOOLEAN DEFAULT false,
    completed_exercise BOOLEAN DEFAULT false,
    ate_healthy BOOLEAN DEFAULT false,
    mood_chips TEXT[],
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_customer_checkin_per_day UNIQUE (customer_id, checkin_date)
);

-- Enable RLS & Public Access Policies for API
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospital_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public full access customers" ON public.customers FOR ALL USING (true);
CREATE POLICY "Public full access customer_profiles" ON public.customer_profiles FOR ALL USING (true);
CREATE POLICY "Public full access hospitals" ON public.hospitals FOR ALL USING (true);
CREATE POLICY "Public full access hospital_users" ON public.hospital_users FOR ALL USING (true);
CREATE POLICY "Public full access patient_assignments" ON public.patient_assignments FOR ALL USING (true);
CREATE POLICY "Public full access daily_checkins" ON public.daily_checkins FOR ALL USING (true);
