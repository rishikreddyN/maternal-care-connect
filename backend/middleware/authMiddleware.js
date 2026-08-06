const { verifyToken } = require('../utils/jwtUtils');
const supabase = require('../config/supabase');

/**
 * Protect routes for logged in Customer
 */
const protectCustomer = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        status: 'fail',
        message: 'Not authorized. Token missing.',
      });
    }

    const decoded = verifyToken(token);
    if (decoded.userType !== 'customer') {
      return res.status(403).json({
        status: 'fail',
        message: 'Forbidden. Access restricted to Customers.',
      });
    }

    const { data: customers, error } = await supabase
      .from('customers')
      .select('id, full_name, phone, email, created_at')
      .eq('id', decoded.id);

    if (error || !customers || customers.length === 0) {
      return res.status(401).json({
        status: 'fail',
        message: 'User no longer exists.',
      });
    }

    req.user = customers[0];
    req.userType = 'customer';
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'fail',
      message: 'Invalid or expired token.',
      error: error.message,
    });
  }
};

/**
 * Protect routes for Hospital User (Doctor / Nurse)
 */
const protectHospital = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        status: 'fail',
        message: 'Not authorized. Token missing.',
      });
    }

    const decoded = verifyToken(token);
    if (decoded.userType !== 'hospital') {
      return res.status(403).json({
        status: 'fail',
        message: 'Forbidden. Access restricted to Hospital staff.',
      });
    }

    const { data: users, error } = await supabase
      .from('hospital_users')
      .select('id, hospital_id, full_name, email, role, created_at, hospitals(hospital_name)')
      .eq('id', decoded.id);

    if (error || !users || users.length === 0) {
      return res.status(401).json({
        status: 'fail',
        message: 'Hospital user no longer exists.',
      });
    }

    const user = users[0];

    req.user = {
      id: user.id,
      hospital_id: user.hospital_id,
      hospital_name: user.hospitals?.hospital_name || 'Hospital',
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    };
    req.userType = 'hospital';
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'fail',
      message: 'Invalid or expired token.',
      error: error.message,
    });
  }
};

module.exports = {
  protectCustomer,
  protectHospital,
};
