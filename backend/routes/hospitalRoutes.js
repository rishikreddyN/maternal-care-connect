const express = require('express');
const { body } = require('express-validator');
const hospitalController = require('../controllers/hospitalController');
const validate = require('../middleware/validate');
const { protectHospital } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation Rules
const signupValidation = [
  body('hospital_name').trim().notEmpty().withMessage('Hospital Name is required'),
  body('full_name').trim().notEmpty().withMessage('Full Name is required'),
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .trim()
    .toLowerCase()
    .isIn(['doctor', 'nurse'])
    .withMessage('Role must be either doctor or nurse'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Routes
router.post('/signup', signupValidation, validate, hospitalController.signup);
router.post('/login', loginValidation, validate, hospitalController.login);
router.get('/nurse/patients', protectHospital, hospitalController.getNursePatients);
router.get('/nurse/patient/:patientId', protectHospital, hospitalController.getPatientDetail);
router.get('/doctor/overview', protectHospital, hospitalController.getDoctorOverview);
router.get('/me', protectHospital, hospitalController.getMe);

module.exports = router;
