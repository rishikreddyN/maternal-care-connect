process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { Client } = require('pg');

async function createTable() {
  const connectionStrings = [
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-us-east-1.pooler.supabase.com:6543/postgres',
  ];

  const sql = `
    CREATE TABLE IF NOT EXISTS public.patient_assignments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id UUID UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
        nurse_id UUID REFERENCES public.hospital_users(id) ON DELETE SET NULL,
        assigned_at TIMESTAMPTZ DEFAULT NOW()
    );

    ALTER TABLE public.patient_assignments ENABLE ROW LEVEL SECURITY;

    DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public full access patient_assignments') THEN
            CREATE POLICY "Public full access patient_assignments" ON public.patient_assignments FOR ALL USING (true);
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
      console.log('Connected to Supabase PostgreSQL!');
      await client.query(sql);
      console.log('✅ Created patient_assignments table in Supabase!');
      await client.end();
      return;
    } catch (err) {
      console.error('Failed:', err.message);
      try { await client.end(); } catch (e) {}
    }
  }
}

createTable();
