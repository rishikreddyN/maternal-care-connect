const customerService = require('../services/customerService');
const axios = require('axios');

/**
 * @route   POST /api/customer/signup
 * @desc    Register a new customer (pregnant woman)
 * @access  Public
 */
const signup = async (req, res, next) => {
  try {
    const { full_name, phone, email, password } = req.body;
    const result = await customerService.registerCustomer({
      full_name,
      phone,
      email,
      password,
    });

    res.status(201).json({
      status: 'success',
      message: 'Customer registered successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/customer/login
 * @desc    Customer login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await customerService.loginCustomer({ email, password });

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/customer/onboarding
 * @desc    Save customer onboarding pregnancy profile
 * @access  Private (Customer)
 */
const saveOnboarding = async (req, res, next) => {
  try {
    const profile = await customerService.saveOnboardingProfile(req.user.id, req.body);
    res.status(200).json({
      status: 'success',
      message: 'Onboarding profile saved successfully',
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/customer/dashboard
 * @desc    Get customer dashboard data (profile + assigned nurse + today check-in)
 * @access  Private (Customer)
 */
const getDashboard = async (req, res, next) => {
  try {
    const data = await customerService.getCustomerDashboardData(req.user.id);
    res.status(200).json({
      status: 'success',
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/customer/checkin
 * @desc    Submit daily health check-in
 * @access  Private (Customer)
 */
const submitCheckin = async (req, res, next) => {
  try {
    const result = await customerService.submitDailyCheckin(req.user.id, req.body);
    res.status(200).json({
      status: 'success',
      message: 'Daily health check-in recorded successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/customer/checkin/today
 * @desc    Get today's check-in status
 * @access  Private (Customer)
 */
const getTodayCheckin = async (req, res, next) => {
  try {
    const result = await customerService.getTodayCheckin(req.user.id);
    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/customer/ai/chat
 * @desc    Proxy chat prompt to standalone RAG Python service (port 8000)
 * @access  Private (Customer)
 */
const chatWithAI = async (req, res, next) => {
  try {
    const { question } = req.body;
    const ragResponse = await axios.post(
      'http://127.0.0.1:8000/chat',
      { question },
      { timeout: 25000 }
    );
    res.status(200).json(ragResponse.data);
  } catch (error) {
    console.warn('RAG Proxy Error:', error.message);
    res.status(200).json({
      answer: 'AI Assistant is temporarily unavailable.',
      sources: [],
    });
  }
};

/**
 * @route   GET /api/customer/me
 * @desc    Get logged in customer profile
 * @access  Private (Customer)
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      status: 'success',
      data: {
        customer: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  signup,
  login,
  saveOnboarding,
  getDashboard,
  submitCheckin,
  getTodayCheckin,
  chatWithAI,
  getMe,
};
