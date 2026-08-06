process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config();

async function runMigration() {
  const sql = fs.readFileSync(path.join(__dirname, 'supabase_schema.sql'), 'utf-8');

  const connectionStrings = [
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-us-east-1.pooler.supabase.com:6543/postgres',
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-eu-central-1.pooler.supabase.com:6543/postgres',
    'postgresql://postgres.fhccabgpmlhjvggpfugm:ammacare2026password@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres'
  ];

  let success = false;

  for (const connStr of connectionStrings) {
    console.log(`Attempting migration on: ${connStr.replace(/:[^:@]+@/, ':****@')}`);
    const client = new Client({
      connectionString: connStr,
      ssl: { rejectUnauthorized: false },
    });

    try {
      await client.connect();
      console.log('✅ Connected to Supabase PostgreSQL database successfully!');
      await client.query(sql);
      console.log('🎉 Supabase Schema Migration Executed Successfully!');
      await client.end();
      success = true;
      break;
    } catch (err) {
      console.error('Migration failed:', err.message);
      try { await client.end(); } catch (e) {}
    }
  }

  if (!success) {
    console.log('\nPlease run the SQL file in Supabase SQL Editor: backend/prisma/supabase_schema.sql');
  }
}

runMigration();
