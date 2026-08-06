const express = require('express');
const { body } = require('express-validator');
const customerController = require('../controllers/customerController');
const validate = require('../middleware/validate');
const { protectCustomer } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation Rules
const signupValidation = [
  body('full_name').trim().notEmpty().withMessage('Full Name is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Routes
router.post('/signup', signupValidation, validate, customerController.signup);
router.post('/login', loginValidation, validate, customerController.login);
router.post('/onboarding', protectCustomer, customerController.saveOnboarding);
router.get('/dashboard', protectCustomer, customerController.getDashboard);
router.post('/checkin', protectCustomer, customerController.submitCheckin);
router.get('/checkin/today', protectCustomer, customerController.getTodayCheckin);
router.post('/ai/chat', protectCustomer, customerController.chatWithAI);
router.get('/me', protectCustomer, customerController.getMe);

module.exports = router;
