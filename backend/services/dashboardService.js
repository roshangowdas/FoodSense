const Student = require('../models/Student');
const MealHistory = require('../models/MealHistory');

const getSummary = async () => {
    // Total students
    const totalStudents = await Student.countDocuments();

    // Start and end of today
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setUTCHours(23, 59, 59, 999);

    // Today's meal count
    const todaysMeals = await MealHistory.countDocuments({
        date: { $gte: startOfToday, $lte: endOfToday }
    });

    // Total food served & total food waste (across all time)
    const totals = await MealHistory.aggregate([
        {
            $group: {
                _id: null,
                totalFoodServed: { $sum: "$quantityConsumed" },
                totalFoodWaste: { $sum: "$wasteQuantity" },
                totalSkippedMeals: {
                    $sum: { $cond: [{ $eq: ["$attendance", "No"] }, 1, 0] }
                }
            }
        }
    ]);

    return {
        totalStudents,
        todaysMeals,
        totalFoodServed: totals[0]?.totalFoodServed || 0,
        totalFoodWaste: totals[0]?.totalFoodWaste || 0,
        skippedMealCount: totals[0]?.totalSkippedMeals || 0
    };
};

const getConsumptionData = async () => {
    // Group by Date and then by Meal Type to get a time-series dataset suitable for frontend charts
    const consumption = await MealHistory.aggregate([
        {
            $group: {
                _id: {
                    date: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    mealType: "$mealType"
                },
                totalConsumed: { $sum: "$quantityConsumed" }
            }
        },
        {
            $group: {
                _id: "$_id.date",
                meals: {
                    $push: {
                        mealType: "$_id.mealType",
                        totalConsumed: "$totalConsumed"
                    }
                },
                dailyTotal: { $sum: "$totalConsumed" }
            }
        },
        { $sort: { _id: 1 } } // Sort chronologically
    ]);
    return consumption;
};

const getWasteData = async () => {
    // Group by Date and Food Item for waste charts
    const waste = await MealHistory.aggregate([
        {
            $match: { wasteQuantity: { $gt: 0 } }
        },
        {
            $group: {
                _id: {
                    date: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    foodItem: "$foodItem"
                },
                totalWaste: { $sum: "$wasteQuantity" }
            }
        },
        {
            $group: {
                _id: "$_id.date",
                items: {
                    $push: {
                        foodItem: "$_id.foodItem",
                        totalWaste: "$totalWaste"
                    }
                },
                dailyTotalWaste: { $sum: "$totalWaste" }
            }
        },
        { $sort: { _id: 1 } }
    ]);
    return waste;
};

const getSkippedMeals = async () => {
    // Identify students with repeated missed meals
    const skipped = await MealHistory.aggregate([
        {
            $match: { attendance: "No" }
        },
        {
            $group: {
                _id: "$usn",
                missedCount: { $sum: 1 },
                lastMissedDate: { $max: "$date" }
            }
        },
        {
            $sort: { missedCount: -1 } // Highest misses first
        },
        {
            $lookup: {
                from: "students", // Default Mongoose collection name for Student
                localField: "_id",
                foreignField: "usn",
                as: "studentDetails"
            }
        },
        {
            $unwind: "$studentDetails"
        },
        {
            $project: {
                _id: 0,
                usn: "$_id",
                name: "$studentDetails.name",
                department: "$studentDetails.department",
                missedCount: 1,
                lastMissedDate: 1
            }
        }
    ]);
    return skipped;
};

module.exports = {
    getSummary,
    getConsumptionData,
    getWasteData,
    getSkippedMeals
};
