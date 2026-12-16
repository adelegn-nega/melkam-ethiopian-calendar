const express = require('express');
const calendarController = require('../controllers/calendarController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/today', calendarController.getToday);
router.get('/convert', calendarController.convertDate);
router.get('/bahire-hasab/:ethYear', calendarController.getBahireHasab);
router.use(authMiddleware.optional);
router.get('/month/:ethYear/:ethMonth', calendarController.getMonth);

module.exports = router;
