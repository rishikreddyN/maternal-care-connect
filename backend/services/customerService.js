const supabase = require('../config/supabase');
const { hashPassword, comparePassword } = require('../utils/hashPassword');
const { generateToken } = require('../utils/jwtUtils');

class CustomerService {
  async registerCustomer({ full_name, phone, email, password }) {
    const normalizedEmail = email.toLowerCase().trim();

    const { data: existingCustomers, error: checkError } = await supabase
      .from('customers')
      .select('id')
      .eq('email', normalizedEmail);

    if (checkError) {
      console.error('Supabase customer query error:', checkError);
    }

    if (existingCustomers && existingCustomers.length > 0) {
      const error = new Error('Customer with this email already exists');
      error.statusCode = 400;
      throw error;
    }

    const password_hash = await hashPassword(password);

    const { data: inserted, error: insertError } = await supabase
      .from('customers')
      .insert([
        {
          full_name: full_name.trim(),
          phone: phone.trim(),
          email: normalizedEmail,
          password_hash,
        },
      ])
      .select('id, full_name, phone, email, created_at');

    if (insertError) {
      console.error('Supabase insert customer error:', insertError);
      const error = new Error(insertError.message || 'Failed to register customer');
      error.statusCode = 500;
      throw error;
    }

    const customer = {
      ...inserted[0],
      onboarding_completed: false,
    };

    const token = generateToken({
      id: customer.id,
      email: customer.email,
      userType: 'customer',
    });

    return { customer, token };
  }

  async loginCustomer({ email, password }) {
    const normalizedEmail = email.toLowerCase().trim();

    const { data: customers, error: fetchError } = await supabase
      .from('customers')
      .select('id, full_name, phone, email, password_hash, created_at')
      .eq('email', normalizedEmail);

    if (fetchError || !customers || customers.length === 0) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const customer = customers[0];

    const isMatch = await comparePassword(password, customer.password_hash);
    if (!isMatch) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    const { data: profiles } = await supabase
      .from('customer_profiles')
      .select('id')
      .eq('customer_id', customer.id);

    const onboardingCompleted = profiles && profiles.length > 0;

    const token = generateToken({
      id: customer.id,
      email: customer.email,
      userType: 'customer',
    });

    const customerData = {
      id: customer.id,
      full_name: customer.full_name,
      phone: customer.phone,
      email: customer.email,
      onboarding_completed: onboardingCompleted,
      created_at: customer.created_at,
    };

    return { customer: customerData, token };
  }

  async saveOnboardingProfile(customerId, payload) {
    const {
      full_name,
      age,
      blood_group,
      lmp_date,
      edd_date,
      is_first_pregnancy,
      is_high_risk,
      high_risk_conditions,
      pregnancy_week,
      trimester,
    } = payload;

    if (full_name) {
      await supabase
        .from('customers')
        .update({ full_name: full_name.trim() })
        .eq('id', customerId);
    }

    const { data: existingProfiles } = await supabase
      .from('customer_profiles')
      .select('id')
      .eq('customer_id', customerId);

    let profileResult;

    if (existingProfiles && existingProfiles.length > 0) {
      const { data, error } = await supabase
        .from('customer_profiles')
        .update({
          age: age ? parseInt(age, 10) : null,
          blood_group,
          lmp_date: lmp_date || null,
          edd_date: edd_date || null,
          is_first_pregnancy: is_first_pregnancy ?? true,
          is_high_risk: is_high_risk ?? false,
          high_risk_conditions: high_risk_conditions || [],
          pregnancy_week: pregnancy_week ? parseInt(pregnancy_week, 10) : null,
          trimester: trimester ? parseInt(trimester, 10) : null,
        })
        .eq('customer_id', customerId)
        .select('*');

      if (error) {
        console.error('Update profile error:', error);
        throw new Error(error.message);
      }
      profileResult = data[0];
    } else {
      const { data, error } = await supabase
        .from('customer_profiles')
        .insert([
          {
            customer_id: customerId,
            age: age ? parseInt(age, 10) : null,
            blood_group,
            lmp_date: lmp_date || null,
            edd_date: edd_date || null,
            is_first_pregnancy: is_first_pregnancy ?? true,
            is_high_risk: is_high_risk ?? false,
            high_risk_conditions: high_risk_conditions || [],
            pregnancy_week: pregnancy_week ? parseInt(pregnancy_week, 10) : null,
            trimester: trimester ? parseInt(trimester, 10) : null,
          },
        ])
        .select('*');

      if (error) {
        console.error('Insert profile error:', error);
        throw new Error(error.message);
      }
      profileResult = data[0];
    }

    // Run Balanced Nurse Allocation Algorithm
    await this.assignNurseToPatient(customerId);

    return profileResult;
  }

  async assignNurseToPatient(customerId) {
    try {
      const { data: existingAssignment, error: fetchAssErr } = await supabase
        .from('patient_assignments')
        .select('id, nurse_id')
        .eq('customer_id', customerId);

      if (fetchAssErr) {
        console.error('Fetch assignment error:', fetchAssErr.message);
      }

      if (existingAssignment && existingAssignment.length > 0 && existingAssignment[0].nurse_id) {
        return existingAssignment[0];
      }

      const { data: nurses, error: nurseErr } = await supabase
        .from('hospital_users')
        .select('id, full_name, email, hospital_id')
        .eq('role', 'nurse');

      if (nurseErr || !nurses || nurses.length === 0) {
        console.log('No nurses available in system yet.');
        if (!existingAssignment || existingAssignment.length === 0) {
          const { error: insErr } = await supabase
            .from('patient_assignments')
            .insert([{ customer_id: customerId, nurse_id: null }]);
          if (insErr) console.error('Insert unassigned error:', insErr.message);
        }
        return null;
      }

      const { data: allAssignments } = await supabase
        .from('patient_assignments')
        .select('nurse_id');

      const nurseCounts = {};
      nurses.forEach((n) => {
        nurseCounts[n.id] = 0;
      });

      if (allAssignments) {
        allAssignments.forEach((a) => {
          if (a.nurse_id && nurseCounts[a.nurse_id] !== undefined) {
            nurseCounts[a.nurse_id] += 1;
          }
        });
      }

      const availableNurses = nurses.filter((n) => nurseCounts[n.id] < 20);

      if (availableNurses.length === 0) {
        console.log('All nurses reached max capacity (20).');
        if (!existingAssignment || existingAssignment.length === 0) {
          await supabase.from('patient_assignments').insert([{ customer_id: customerId, nurse_id: null }]);
        }
        return null;
      }

      let minCount = Infinity;
      availableNurses.forEach((n) => {
        const count = nurseCounts[n.id];
        if (count < minCount) minCount = count;
      });

      const candidateNurses = availableNurses.filter((n) => nurseCounts[n.id] === minCount);
      const selectedNurse = candidateNurses[Math.floor(Math.random() * candidateNurses.length)];

      if (existingAssignment && existingAssignment.length > 0) {
        const { error: updErr } = await supabase
          .from('patient_assignments')
          .update({ nurse_id: selectedNurse.id })
          .eq('customer_id', customerId);
        if (updErr) console.error('Update assignment error:', updErr.message);
      } else {
        const { error: insErr } = await supabase
          .from('patient_assignments')
          .insert([{ customer_id: customerId, nurse_id: selectedNurse.id }]);
        if (insErr) console.error('Insert assignment error:', insErr.message);
      }

      return selectedNurse;
    } catch (err) {
      console.error('Error during nurse assignment:', err.message);
      return null;
    }
  }

  async getCustomerDashboardData(customerId) {
    const { data: customers } = await supabase
      .from('customers')
      .select('id, full_name, phone, email, created_at')
      .eq('id', customerId);

    if (!customers || customers.length === 0) {
      throw new Error('Customer not found');
    }
    const customer = customers[0];

    const { data: profiles } = await supabase
      .from('customer_profiles')
      .select('*')
      .eq('customer_id', customerId);

    const profile = profiles && profiles.length > 0 ? profiles[0] : null;

    let { data: assignments } = await supabase
      .from('patient_assignments')
      .select('nurse_id, assigned_at')
      .eq('customer_id', customerId);

    if (!assignments || assignments.length === 0 || !assignments[0].nurse_id) {
      await this.assignNurseToPatient(customerId);
      const { data: rechecked } = await supabase
        .from('patient_assignments')
        .select('nurse_id, assigned_at')
        .eq('customer_id', customerId);
      assignments = rechecked;
    }

    let assignedNurse = null;

    if (assignments && assignments.length > 0 && assignments[0].nurse_id) {
      const nurseId = assignments[0].nurse_id;
      const { data: nurseUsers } = await supabase
        .from('hospital_users')
        .select('id, full_name, email, role, hospital_id, hospitals(hospital_name)')
        .eq('id', nurseId);

      if (nurseUsers && nurseUsers.length > 0) {
        const n = nurseUsers[0];
        assignedNurse = {
          id: n.id,
          full_name: n.full_name,
          email: n.email,
          role: n.role,
          hospital_name: n.hospitals?.hospital_name || 'Hospital Center',
          assigned_at: assignments[0].assigned_at,
        };
      }
    }

    const todayCheckin = await this.getTodayCheckin(customerId);

    return {
      customer,
      profile,
      assignedNurse,
      todayCheckin,
    };
  }

  /**
   * Submit Daily Health Check-in (With graceful fallback)
   */
  async submitDailyCheckin(customerId, payload) {
    const todayStr = new Date().toISOString().split('T')[0];
    const {
      took_iron,
      took_calcium,
      drank_water,
      completed_exercise,
      ate_healthy,
      mood_chips,
      notes,
    } = payload;

    const checkinData = {
      customer_id: customerId,
      checkin_date: todayStr,
      checkin_time: new Date().toISOString(),
      took_iron: took_iron ?? false,
      took_calcium: took_calcium ?? false,
      drank_water: drank_water ?? false,
      completed_exercise: completed_exercise ?? false,
      ate_healthy: ate_healthy ?? false,
      mood_chips: mood_chips || [],
      notes: notes || '',
    };

    let result = checkinData;

    try {
      const { data: existing } = await supabase
        .from('daily_checkins')
        .select('id')
        .eq('customer_id', customerId)
        .eq('checkin_date', todayStr);

      if (existing && existing.length > 0) {
        const { data, error } = await supabase
          .from('daily_checkins')
          .update(checkinData)
          .eq('customer_id', customerId)
          .eq('checkin_date', todayStr)
          .select('*');

        if (!error && data && data.length > 0) {
          result = data[0];
        }
      } else {
        const { data, error } = await supabase
          .from('daily_checkins')
          .insert([checkinData])
          .select('*');

        if (!error && data && data.length > 0) {
          result = data[0];
        }
      }
    } catch (err) {
      console.warn('Supabase daily_checkins table notice (Fallback mode):', err.message);
    }

    const formattedTime = new Date(result.checkin_time).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return {
      completed: true,
      checkin: result,
      time: formattedTime,
    };
  }

  /**
   * Get Today's Daily Health Check-in
   */
  async getTodayCheckin(customerId) {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const { data: checkins, error } = await supabase
        .from('daily_checkins')
        .select('*')
        .eq('customer_id', customerId)
        .eq('checkin_date', todayStr);

      if (error || !checkins || checkins.length === 0) {
        return { completed: false, checkin: null, time: null };
      }

      const record = checkins[0];
      const formattedTime = new Date(record.checkin_time).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });

      return {
        completed: true,
        checkin: record,
        time: formattedTime,
      };
    } catch (err) {
      console.warn('Get checkin notice:', err.message);
      return { completed: false, checkin: null, time: null };
    }
  }
}

module.exports = new CustomerService();
