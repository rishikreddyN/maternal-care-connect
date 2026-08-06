const hospitalService = require('../services/hospitalService');

/**
 * @route   POST /api/hospital/signup
 * @desc    Register a new hospital user (doctor or nurse)
 * @access  Public
 */
const signup = async (req, res, next) => {
  try {
    const { hospital_name, full_name, email, password, role } = req.body;
    const result = await hospitalService.registerHospitalUser({
      hospital_name,
      full_name,
      email,
      password,
      role,
    });

    res.status(201).json({
      status: 'success',
      message: 'Hospital user registered successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/hospital/login
 * @desc    Hospital staff login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await hospitalService.loginHospitalUser({ email, password });

    res.status(200).json({
      status: 'success',
      message: 'Hospital staff login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/hospital/nurse/patients
 * @desc    Get assigned patient list for logged-in nurse
 * @access  Private (Hospital Nurse)
 */
const getNursePatients = async (req, res, next) => {
  try {
    const data = await hospitalService.getNursePatients(req.user.id);
    res.status(200).json({
      status: 'success',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/hospital/nurse/patient/:patientId
 * @desc    Get detailed patient record + daily report history for nurse drawer
 * @access  Private (Hospital Nurse)
 */
const getPatientDetail = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const data = await hospitalService.getPatientDetailForNurse(req.user.id, patientId);
    res.status(200).json({
      status: 'success',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/hospital/doctor/overview
 * @desc    Get hospital overview stats for logged-in doctor
 * @access  Private (Hospital Doctor)
 */
const getDoctorOverview = async (req, res, next) => {
  try {
    const data = await hospitalService.getDoctorOverview(req.user.hospital_id);
    res.status(200).json({
      status: 'success',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/hospital/me
 * @desc    Get logged in hospital staff profile
 * @access  Private (Hospital)
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      status: 'success',
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  signup,
  login,
  getNursePatients,
  getPatientDetail,
  getDoctorOverview,
  getMe,
};
