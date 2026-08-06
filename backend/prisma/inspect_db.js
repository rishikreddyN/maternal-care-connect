const supabase = require('../config/supabase');

async function inspectDb() {
  console.log('=== INSPECTING SUPABASE DATABASE ===\n');

  // 1. Fetch all hospital_users
  const { data: staff, error: staffErr } = await supabase.from('hospital_users').select('*');
  console.log('1. HOSPITAL USERS (Nurses & Doctors):');
  if (staffErr) console.error('Error fetching staff:', staffErr);
  else console.table(staff.map(s => ({ id: s.id, name: s.full_name, email: s.email, role: s.role })));

  // 2. Fetch all customers
  const { data: customers, error: custErr } = await supabase.from('customers').select('*');
  console.log('\n2. CUSTOMERS:');
  if (custErr) console.error('Error fetching customers:', custErr);
  else console.table(customers.map(c => ({ id: c.id, name: c.full_name, email: c.email })));

  // 3. Fetch all patient_assignments
  const { data: assignments, error: assErr } = await supabase.from('patient_assignments').select('*');
  console.log('\n3. PATIENT ASSIGNMENTS:');
  if (assErr) console.error('Error fetching assignments:', assErr);
  else console.table(assignments);
}

inspectDb();
