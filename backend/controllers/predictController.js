const axios = require('axios');
const Student = require('../models/Student');
const Prediction = require('../models/Prediction');
const MealHistory = require('../models/MealHistory');
const csvHelper = require('../utils/csvHelper');

/**
 * Closed-loop habit calibration:
 * Blends the ML model's base prediction with the student's recent actual
 * intake from MealHistory (including IoT-dispensed quantities & waste).
 */
async function applyClosedLoopCalibration(usn, mealType, foodItem, basePrediction) {
    const recentMeals = await MealHistory.find({
        usn: usn.toUpperCase(),
        mealType
    }).sort({ date: -1 }).limit(30);

    const normalizedFood = foodItem.trim().toLowerCase();
    const matching = (recentMeals || [])
        .filter(m => m.foodItem && m.foodItem.trim().toLowerCase() === normalizedFood)
        .slice(0, 5);

    if (matching.length < 2) {
        return {
            predictedQuantity: basePrediction,
            basePredictedQuantity: basePrediction,
            isAdaptiveAdjusted: false,
            adaptiveSampleCount: matching.length,
            avgActualIntake: null,
            adjustmentNote: null
        };
    }

    const totalIntake = matching.reduce((sum, m) => {
        const intake = (typeof m.quantityConsumed === 'number' && m.quantityConsumed > 0)
            ? m.quantityConsumed
            : Math.max(0, (m.quantity || 0) - (m.wasteQuantity || 0));
        return sum + intake;
    }, 0);

    const avgActualIntake = totalIntake / matching.length;
    let adapted = (0.6 * basePrediction) + (0.4 * avgActualIntake);
    const minBound = normalizedFood === 'water' ? 20 : 10;
    const maxBound = normalizedFood === 'water' ? 500 : 1000;
    adapted = Math.min(maxBound, Math.max(minBound, adapted));
    adapted = Math.round(adapted * 10) / 10;

    const roundedAvg = Math.round(avgActualIntake * 10) / 10;
    const isAdjusted = Math.abs(adapted - basePrediction) >= 1;
    const unit = normalizedFood === 'water' ? 'mL' : 'g';

    return {
        predictedQuantity: adapted,
        basePredictedQuantity: basePrediction,
        isAdaptiveAdjusted: isAdjusted,
        adaptiveSampleCount: matching.length,
        avgActualIntake: roundedAvg,
        adjustmentNote: isAdjusted
            ? `Self-learning ML adjusted from ${basePrediction} ${unit} using your last ${matching.length} records (avg ${roundedAvg} ${unit}).`
            : null
    };
}

/**
 * Handle ML Demand Prediction
 * POST /api/predict
 * Body: { usn, mealType, foodItem, date (optional) }
 */
exports.predictDemand = async (req, res) => {
    try {
        const { usn, mealType, foodItem, date } = req.body;

        // 1. Basic validation
        if (!usn || !mealType || !foodItem) {
            return res.status(400).json({ 
                success: false, 
                message: 'USN, mealType, and foodItem are required fields.' 
            });
        }

        // 2. Fetch Student Profile
        const student = await Student.findOne({ usn: usn.toUpperCase() });
        if (!student) {
            return res.status(404).json({ 
                success: false, 
                message: `Student with USN ${usn} not found.` 
            });
        }

        // 3. Prepare payload for Python ML API
        const targetDate = date || new Date().toISOString().split('T')[0]; // Default to today
        
        // Prepare food preference mapping based on CSV format
        let pref = student.messType || student.foodPreference || 'Veg';
        if (pref === 'Vegetarian') pref = 'Veg';
        if (pref === 'Non-Vegetarian') pref = 'Non-Veg';

        const mlPayload = {
            Department: student.department || 'CS',
            Batch_Year: parseInt(student.academicYear || student.year, 10) || 2023,
            Food_Preference: pref,
            Date: targetDate,
            Meal: mealType,
            Food: foodItem
        };

        // 4. Call Python ML API
        const pythonApiUrl = process.env.PYTHON_API_URL || 'http://127.0.0.1:8000';
        let predictedQuantity;
        let isFallback = false;

        try {
            const mlResponse = await axios.post(`${pythonApiUrl}/predict`, mlPayload, {
                timeout: 5000 // 5 seconds timeout
            });
            predictedQuantity = mlResponse.data.predictedQuantity;
        } catch (mlError) {
            console.error("ML API Error:", mlError.message);
            
            // Check if it's a 400 from Python API (validation failure)
            if (mlError.response && mlError.response.status === 400) {
                return res.status(400).json({
                    success: false,
                    message: "ML Prediction rejected input: " + mlError.response.data.detail
                });
            }
            
            // FALLBACK MECHANISM: Use CSV historical data if ML API fails
            console.warn("ML Service unavailable or timed out. Falling back to direct CSV historical data calculation.");
            isFallback = true;
            
            const historicalAvg = csvHelper.getHistoricalPrediction(usn, mealType, foodItem);
            predictedQuantity = historicalAvg !== null ? historicalAvg : 180;
        }

        // 5. Closed-loop habit calibration using student's recent MealHistory
        const calibration = await applyClosedLoopCalibration(
            student.usn || usn,
            mealType,
            foodItem,
            predictedQuantity
        );
        predictedQuantity = calibration.predictedQuantity;

        // 6. Save prediction history
        const predictionRecord = await Prediction.create({
            usn: student.usn || usn,
            mealType: mealType,
            foodItem: foodItem,
            predictedQuantity: predictedQuantity
        });

        // 7. Return to React
        return res.status(200).json({
            success: true,
            data: {
                predictedQuantity,
                basePredictedQuantity: calibration.basePredictedQuantity,
                isAdaptiveAdjusted: calibration.isAdaptiveAdjusted,
                adaptiveSampleCount: calibration.adaptiveSampleCount,
                avgActualIntake: calibration.avgActualIntake,
                adjustmentNote: calibration.adjustmentNote,
                predictionId: predictionRecord._id,
                details: mlPayload,
                isFallback
            }
        });

    } catch (error) {
        console.error("Prediction Controller Error:", error);
        res.status(500).json({
            success: false,
            message: 'An internal server error occurred while predicting demand.'
        });
    }
};
