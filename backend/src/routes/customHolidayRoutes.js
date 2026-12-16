const express = require('express');
const customHolidayController = require('../controllers/customHolidayController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);
router.get('/', customHolidayController.listCustomHolidays);
router.get('/:id', customHolidayController.getCustomHoliday);
router.post('/', customHolidayController.createCustomHoliday);
router.put('/:id', customHolidayController.updateCustomHoliday);
router.delete('/:id', customHolidayController.deleteCustomHoliday);

module.exports = router;
