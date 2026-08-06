const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://fhccabgpmlhjvggpfugm.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZoY2NhYmdwbWxoanZnZ3BmdWdtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYwMTg1ODAsImV4cCI6MjEwMTU5NDU4MH0.a-eaU-TcAFQ_buDvIAoH3bGOr5L5yGNyhFp9YYXywU8';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

module.exports = supabase;
