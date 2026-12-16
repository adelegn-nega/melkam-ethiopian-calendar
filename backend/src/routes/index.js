const express = require('express');
const calendarRoutes = require('./calendarRoutes');
const eventRoutes = require('./eventRoutes');
const customHolidayRoutes = require('./customHolidayRoutes');
const authRoutes = require('./authRoutes');
const healthController = require('../controllers/healthController');

const router = express.Router();

router.get('/health', healthController.getHealth);
router.use('/auth', authRoutes);
router.use('/calendar', calendarRoutes);
router.get('/holidays/:ethYear', require('../middleware/authMiddleware').optional,
  require('../controllers/calendarController').getHolidays);
router.use('/events', eventRoutes);
router.use('/custom-holidays', customHolidayRoutes);

module.exports = router;
