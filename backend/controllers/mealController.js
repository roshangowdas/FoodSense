const mealService = require('../services/mealService');

const createMeal = async (req, res) => {
    try {
        const { usn, date, mealType, foodItem, quantity, isExtra } = req.body;

        if (!usn || !date || !mealType || !foodItem || quantity === undefined) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        const meal = await mealService.createMealRecord(req.body);
        res.status(201).json(meal);
    } catch (error) {
        // Return 404 if the USN doesn't exist, else 400 for validation errors
        if (error.message.includes('does not exist')) {
            return res.status(404).json({ message: error.message });
        }
        res.status(400).json({ message: error.message });
    }
};

const getMealsByUsn = async (req, res) => {
    try {
        const { usn } = req.params;
        const { mealType, page, limit } = req.query;

        const result = await mealService.getMealsByUsn(usn, mealType, page, limit);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getAllMeals = async (req, res) => {
    try {
        const { date, page, limit } = req.query;

        const result = await mealService.getMealsByDate(date, page, limit);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const csvHelper = require('../utils/csvHelper');

const getTodaysMeal = async (req, res) => {
    // Return all dynamic menus parsed from the CSV dataset
    try {
        const dynamicMenu = csvHelper.getMenu();
        res.status(200).json(dynamicMenu);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving dynamic menu', error: error.message });
    }
};

module.exports = {
    createMeal,
    getMealsByUsn,
    getAllMeals,
    getTodaysMeal
};
