const dashboardService = require('../services/dashboardService');

const getSummary = async (req, res) => {
    try {
        const data = await dashboardService.getSummary();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getConsumption = async (req, res) => {
    try {
        const data = await dashboardService.getConsumptionData();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getWaste = async (req, res) => {
    try {
        const data = await dashboardService.getWasteData();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getSkippedMeals = async (req, res) => {
    try {
        const data = await dashboardService.getSkippedMeals();
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getSummary,
    getConsumption,
    getWaste,
    getSkippedMeals
};
