const MealHistory = require('../models/MealHistory');
const Student = require('../models/Student');

const createMealRecord = async (data) => {
    // 1. Handle missing students (Check if USN exists)
    const student = await Student.findOne({ usn: data.usn.toUpperCase() });
    if (!student) {
        throw new Error('Student with provided USN does not exist in the database.');
    }
    
    // 2. Validate quantity
    if (data.quantity <= 0) {
        throw new Error('Quantity must be greater than zero.');
    }
    
    // 3. Validate meal type (Mongoose schema validation will also catch this)
    const validMealTypes = ['Morning', 'Afternoon', 'Night', 'Snack'];
    if (!validMealTypes.includes(data.mealType)) {
        throw new Error(`Invalid mealType. Must be one of: ${validMealTypes.join(', ')}`);
    }

    const meal = await MealHistory.create({
        ...data,
        usn: data.usn.toUpperCase() // Link meal history to USN securely
    });

    return meal;
};

const getMealsByUsn = async (usn, mealType, page = 1, limit = 10) => {
    const query = { usn: usn.toUpperCase() };
    
    if (mealType) {
        query.mealType = mealType;
    }

    const skip = (page - 1) * limit;

    const meals = await MealHistory.find(query)
        .sort({ date: -1 })
        .skip(skip)
        .limit(Number(limit));

    const total = await MealHistory.countDocuments(query);

    return {
        meals,
        totalPages: Math.ceil(total / limit),
        currentPage: Number(page),
        totalRecords: total
    };
};

const getMealsByDate = async (dateString, page = 1, limit = 10) => {
    const query = {};
    
    if (dateString) {
        // Find all records occurring on the specific Date ignoring exact timestamps
        const startOfDay = new Date(dateString);
        startOfDay.setUTCHours(0, 0, 0, 0);
        
        const endOfDay = new Date(dateString);
        endOfDay.setUTCHours(23, 59, 59, 999);

        query.date = { $gte: startOfDay, $lte: endOfDay };
    }

    const skip = (page - 1) * limit;

    const meals = await MealHistory.find(query)
        .sort({ date: -1 })
        .skip(skip)
        .limit(Number(limit));

    const total = await MealHistory.countDocuments(query);

    return {
        meals,
        totalPages: Math.ceil(total / limit),
        currentPage: Number(page),
        totalRecords: total
    };
};

module.exports = {
    createMealRecord,
    getMealsByUsn,
    getMealsByDate
};
