const express = require('express');
const router = express.Router();
const {
    getSummary,
    getConsumption,
    getWaste,
    getSkippedMeals
} = require('../controllers/dashboardController');

router.get('/summary', getSummary);
router.get('/consumption', getConsumption);
router.get('/waste', getWaste);
router.get('/skipped-meals', getSkippedMeals);

module.exports = router;
