const supabase = require('../config/supabase');
const { hashPassword, comparePassword } = require('../utils/hashPassword');
const { generateToken } = require('../utils/jwtUtils');

class HospitalService {
  async registerHospitalUser({ hospital_name, full_name, email, password, role }) {
    const normalizedEmail = email.toLowerCase().trim();

    const { data: existingUsers, error: checkError } = await supabase
      .from('hospital_users')
      .select('id')
      .eq('email', normalizedEmail);

    if (checkError) {
      console.error('Supabase query hospital_users error:', checkError);
    }

    if (existingUsers && existingUsers.length > 0) {
      const error = new Error('Hospital staff account with this email already exists');
      error.statusCode = 400;
      throw error;
    }

    let hospitalId;
    let hospitalName = hospital_name.trim();

    const { data: existingHospitals } = await supabase
      .from('hospitals')
      .select('id, hospital_name')
      .ilike('hospital_name', hospitalName);

    if (existingHospitals && existingHospitals.length > 0) {
      hospitalId = existingHospitals[0].id;
      hospitalName = existingHospitals[0].hospital_name;
    } else {
      const { data: newHospitals, error: createHospitalErr } = await supabase
        .from('hospitals')
        .insert([{ hospital_name: hospitalName }])
        .select('id, hospital_name');

      if (createHospitalErr || !newHospitals || newHospitals.length === 0) {
        console.error('Supabase create hospital error:', createHospitalErr);
        const error = new Error(createHospitalErr?.message || 'Failed to create hospital record');
        error.statusCode = 500;
        throw error;
      }
      hospitalId = newHospitals[0].id;
      hospitalName = newHospitals[0].hospital_name;
    }

    const password_hash = await hashPassword(password);

    const { data: insertedUsers, error: insertUserErr } = await supabase
      .from('hospital_users')
      .insert([
        {
          hospital_id: hospitalId,
          full_name: full_name.trim(),
          email: normalizedEmail,
          password_hash,
          role: role.toLowerCase(),
        },
      ])
      .select('id, hospital_id, full_name, email, role, created_at');

    if (insertUserErr || !insertedUsers || insertedUsers.length === 0) {
      console.error('Supabase insert hospital user error:', insertUserErr);
      const error = new Error(insertUserErr?.message || 'Failed to create staff user');
      error.statusCode = 500;
      throw error;
    }

    const user = insertedUsers[0];

    if (role.toLowerCase() === 'nurse') {
      this.sweepAndAssignUnassignedPatients();
    }

    const token = generateToken({
      id: user.id,
      hospital_id: hospitalId,
      email: user.email,
      role: user.role,
      userType: 'hospital',
    });

    const userData = {
      id: user.id,
      hospital_id: hospitalId,
      hospital_name: hospitalName,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    };

    return { user: userData, token };
  }

  async sweepAndAssignUnassignedPatients() {
    try {
      const customerService = require('./customerService');
      const { data: unassigned } = await supabase
        .from('patient_assignments')
        .select('customer_id')
        .is('nurse_id', null);

      if (unassigned && unassigned.length > 0) {
        for (const item of unassigned) {
          await customerService.assignNurseToPatient(item.customer_id);
        }
      }
    } catch (err) {
      console.error('Error sweeping unassigned patients:', err);
    }
  }

  async loginHospitalUser({ email, password }) {
    const normalizedEmail = email.toLowerCase().trim();

    const { data: users, error: fetchError } = await supabase
      .from('hospital_users')
      .select('id, hospital_id, full_name, email, password_hash, role, created_at, hospitals(hospital_name)')
      .eq('email', normalizedEmail);

    if (fetchError || !users || users.length === 0) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const user = users[0];

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const hospitalName = user.hospitals?.hospital_name || 'Hospital';

    const token = generateToken({
      id: user.id,
      hospital_id: user.hospital_id,
      email: user.email,
      role: user.role,
      userType: 'hospital',
    });

    const userData = {
      id: user.id,
      hospital_id: user.hospital_id,
      hospital_name: hospitalName,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    };

    return { user: userData, token };
  }

  async getNursePatients(nurseId) {
    const { data: assignments } = await supabase
      .from('patient_assignments')
      .select('customer_id, assigned_at')
      .eq('nurse_id', nurseId);

    if (!assignments || assignments.length === 0) {
      return { totalAssigned: 0, maxCapacity: 20, patients: [] };
    }

    const customerIds = assignments.map((a) => a.customer_id);

    const { data: customers } = await supabase
      .from('customers')
      .select('id, full_name, phone, email')
      .in('id', customerIds);

    const { data: profiles } = await supabase
      .from('customer_profiles')
      .select('*')
      .in('customer_id', customerIds);

    const customerMap = {};
    if (customers) {
      customers.forEach((c) => {
        customerMap[c.id] = c;
      });
    }

    const profileMap = {};
    if (profiles) {
      profiles.forEach((p) => {
        profileMap[p.customer_id] = p;
      });
    }

    const patientList = assignments.map((a) => {
      const cust = customerMap[a.customer_id] || {};
      const prof = profileMap[a.customer_id] || {};

      return {
        id: a.customer_id,
        full_name: cust.full_name || 'Patient',
        phone: cust.phone || 'N/A',
        email: cust.email || 'N/A',
        age: prof.age || 'N/A',
        blood_group: prof.blood_group || 'Not specified',
        pregnancy_week: prof.pregnancy_week || 0,
        trimester: prof.trimester || 1,
        edd_date: prof.edd_date || null,
        is_first_pregnancy: prof.is_first_pregnancy ?? true,
        is_high_risk: prof.is_high_risk ?? false,
        high_risk_conditions: prof.high_risk_conditions || [],
        assigned_at: a.assigned_at,
      };
    });

    return {
      totalAssigned: patientList.length,
      maxCapacity: 20,
      patients: patientList,
    };
  }

  /**
   * Get Full Detailed Patient Record for Nurse Drawer
   */
  async getPatientDetailForNurse(nurseId, patientId) {
    // 1. Fetch Customer
    const { data: customers } = await supabase
      .from('customers')
      .select('id, full_name, phone, email, created_at')
      .eq('id', patientId);

    if (!customers || customers.length === 0) {
      throw new Error('Patient record not found');
    }
    const customer = customers[0];

    // 2. Fetch Profile
    const { data: profiles } = await supabase
      .from('customer_profiles')
      .select('*')
      .eq('customer_id', patientId);

    const profile = profiles && profiles.length > 0 ? profiles[0] : null;

    // 3. Fetch Assignment
    const { data: assignments } = await supabase
      .from('patient_assignments')
      .select('assigned_at')
      .eq('customer_id', patientId);

    const assigned_at = assignments && assignments.length > 0 ? assignments[0].assigned_at : customer.created_at;

    // 4. Fetch All Daily Check-ins (Newest First)
    let checkins = [];
    try {
      const { data: checkinData } = await supabase
        .from('daily_checkins')
        .select('*')
        .eq('customer_id', patientId)
        .order('checkin_date', { ascending: false });

      if (checkinData) checkins = checkinData;
    } catch (err) {
      console.warn('Checkins query notice:', err.message);
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const todayRecord = checkins.find((c) => c.checkin_date === todayStr) || null;

    return {
      customer,
      profile,
      assigned_at,
      checkins,
      todayRecord,
    };
  }

  async getDoctorOverview(hospitalId) {
    const { data: nurses } = await supabase
      .from('hospital_users')
      .select('id')
      .eq('hospital_id', hospitalId)
      .eq('role', 'nurse');

    const totalNurses = nurses ? nurses.length : 0;

    const { data: profiles } = await supabase
      .from('customer_profiles')
      .select('id');

    const totalPatients = profiles ? profiles.length : 0;

    const { data: highRiskProfiles } = await supabase
      .from('customer_profiles')
      .select('id')
      .eq('is_high_risk', true);

    const totalHighRisk = highRiskProfiles ? highRiskProfiles.length : 0;

    return {
      totalNurses,
      totalPatients,
      totalHighRisk,
    };
  }
}

module.exports = new HospitalService();
