const express = require('express');
const customerRoutes = require('./customerRoutes');
const hospitalRoutes = require('./hospitalRoutes');

const router = express.Router();

router.use('/customer', customerRoutes);
router.use('/hospital', hospitalRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'AmmaCare API',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
