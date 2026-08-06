module.exports = {
  jwtSecret: process.env.JWT_SECRET || 'ammacare_secret_key_default',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};
