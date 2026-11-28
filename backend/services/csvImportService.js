const fs = require('fs');
const csv = require('csv-parser');
const Student = require('../models/Student');
const MealHistory = require('../models/MealHistory');

/**
 * Processes a CSV file for FoodSense.
 * @param {string} filePath - Path to the uploaded CSV file
 * @param {object} mapping - Map of internal fields to CSV column headers
 * @returns {object} - Report of successes and failures
 */
const processCsvImport = (filePath, mapping) => {
    return new Promise((resolve, reject) => {
        const results = [];
        const report = {
            totalRows: 0,
            successfulStudents: 0,
            successfulMeals: 0,
            failedRows: []
        };

        let rowNumber = 1; // Header is row 1

        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => {
                rowNumber++;
                results.push({ rowNumber, data });
            })
            .on('end', async () => {
                report.totalRows = results.length;

                for (const row of results) {
                    const { rowNumber, data } = row;
                    
                    try {
                        // 1. Map and normalize data based on dynamic mapping
                        const usn = data[mapping.usn]?.toString().trim().toUpperCase();
                        const name = data[mapping.name]?.toString().trim();
                        const department = data[mapping.department]?.toString().trim();
                        const year = parseInt(data[mapping.year]);
                        const foodPreference = data[mapping.foodPreference]?.toString().trim() || 'Veg';

                        const date = data[mapping.date] ? new Date(data[mapping.date]) : null;
                        const mealType = data[mapping.mealType]?.toString().trim();
                        const foodItem = data[mapping.foodItem]?.toString().trim();
                        const quantityPrepared = parseFloat(data[mapping.quantityPrepared]) || 0;
                        const quantityConsumed = parseFloat(data[mapping.quantityConsumed]) || 0;
                        const quantity = quantityConsumed; // As requested by schema fallback
                        const wasteQuantity = parseFloat(data[mapping.wasteQuantity]) || 0;
                        const attendance = data[mapping.attendance]?.toString().trim() || 'Yes';

                        // 2. Validate essential fields
                        if (!usn) {
                            report.failedRows.push({ row: rowNumber, reason: 'Missing USN', data });
                            continue;
                        }

                        // 3. Upsert Student (Insert if not exists, do nothing or update if exists)
                        if (name && department && !isNaN(year)) {
                            const nameParts = name.split(' ');
                            const firstName = nameParts[0] || name;
                            const lastName = nameParts.slice(1).join(' ') || nameParts[0] || 'Student';
                            const messType = (foodPreference === 'Veg' || foodPreference === 'Vegetarian') ? 'Vegetarian' : 'Non-Vegetarian';

                            await Student.updateOne(
                                { usn },
                                {
                                    $setOnInsert: {
                                        usn,
                                        name,
                                        firstName,
                                        lastName,
                                        department,
                                        academicYear: String(year),
                                        year,
                                        messType,
                                        foodPreference,
                                        mealPlan: 'All Meals',
                                        status: 'Active'
                                    }
                                },
                                { upsert: true }
                            );
                            report.successfulStudents++;
                        }

                        // 4. Insert Meal History (if meal data exists)
                        if (date && mealType && foodItem && !isNaN(quantity)) {
                            // Detect duplicate meal record (same USN, date, mealType, foodItem)
                            const existingMeal = await MealHistory.findOne({ usn, date, mealType, foodItem });
                            if (existingMeal) {
                                report.failedRows.push({ row: rowNumber, reason: 'Duplicate meal record', data });
                                continue;
                            }

                            await MealHistory.create({
                                usn,
                                date,
                                mealType,
                                foodItem,
                                quantity,
                                quantityPrepared,
                                quantityConsumed,
                                wasteQuantity,
                                attendance
                            });
                            report.successfulMeals++;
                        } else {
                            // If it's a students-only CSV, this isn't necessarily a failure, just no meal recorded.
                            if (Object.keys(data).includes(mapping.mealType) && data[mapping.mealType] !== "") {
                                report.failedRows.push({ row: rowNumber, reason: 'Incomplete meal data (missing date/food/qty)', data });
                            }
                        }

                    } catch (error) {
                        report.failedRows.push({ row: rowNumber, reason: error.message, data });
                    }
                }

                // Clean up temp file
                fs.unlink(filePath, (err) => {
                    if (err) console.error("Failed to delete temp file:", err);
                });

                resolve(report);
            })
            .on('error', (error) => {
                reject(error);
            });
    });
};

module.exports = { processCsvImport };
