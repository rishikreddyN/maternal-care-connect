process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { Client } = require('pg');

async function addColumn() {
  const connectionStrings = [
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-us-east-1.pooler.supabase.com:6543/postgres',
  ];

  const alterSql = `
    ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false;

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

    ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
    DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public full access customer_profiles') THEN
            CREATE POLICY "Public full access customer_profiles" ON public.customer_profiles FOR ALL USING (true);
        END IF;
    END $$;
  `;

  for (const connStr of connectionStrings) {
    const client = new Client({
      connectionString: connStr,
      ssl: { rejectUnauthorized: false },
    });

    try {
      await client.connect();
      console.log('Connected to Supabase PostgreSQL database!');
      await client.query(alterSql);
      console.log('✅ Added onboarding_completed column & customer_profiles table!');
      await client.end();
      return;
    } catch (err) {
      console.error('Failed:', err.message);
      try { await client.end(); } catch (e) {}
    }
  }
}

addColumn();
