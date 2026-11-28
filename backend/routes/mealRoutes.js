const express = require('express');
const router = express.Router();
const {
    createMeal,
    getMealsByUsn,
    getAllMeals,
    getTodaysMeal
} = require('../controllers/mealController');

// GET /api/meals/today
router.get('/today', getTodaysMeal);

// POST /api/meals
// GET /api/meals?date=YYYY-MM-DD
router.route('/')
    .post(createMeal)
    .get(getAllMeals);

// GET /api/meals/:usn
// GET /api/meals/:usn?mealType=Afternoon
router.route('/:usn')
    .get(getMealsByUsn);

module.exports = router;
