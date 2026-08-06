process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { Client } = require('pg');

async function createCheckinTable() {
  const connectionStrings = [
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-us-east-1.pooler.supabase.com:6543/postgres',
  ];

  const sql = `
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

    ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;

    DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public full access daily_checkins') THEN
            CREATE POLICY "Public full access daily_checkins" ON public.daily_checkins FOR ALL USING (true);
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
      console.log('✅ Created daily_checkins table in Supabase!');
      await client.end();
      return;
    } catch (err) {
      console.error('Failed:', err.message);
      try { await client.end(); } catch (e) {}
    }
  }
}

createCheckinTable();
