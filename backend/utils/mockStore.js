const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

// In-memory collections
const students = new Map();
const meals = [];
const predictions = [];

let isInitialized = false;

// Aggregated cache for instant analytics
let cachedSummary = {
    totalStudents: 0,
    todaysMeals: 0,
    totalFoodServed: 0,
    totalFoodWaste: 0,
    skippedMealCount: 0
};
let cachedConsumption = [];
let cachedWaste = [];
let cachedSkipped = [];
let cachedDeptConsumption = [];

const initMockStore = () => {
    return new Promise((resolve) => {
        if (isInitialized) return resolve();

        const dataDir = path.join(__dirname, '../../data');
        const studentsPath = path.join(dataDir, 'foodsense_students_500.csv');
        const mealsPath = path.join(dataDir, 'foodsense_student_meal_data_4weeks_500students.csv');

        // 1. Load Students
        if (fs.existsSync(studentsPath)) {
            const rawStudents = fs.readFileSync(studentsPath, 'utf-8');
            const lines = rawStudents.split(/\r?\n/).filter(line => line.trim().length > 0);
            
            // Skip header
            for (let i = 1; i < lines.length; i++) {
                const parts = lines[i].split(',');
                if (parts.length >= 5) {
                    const usn = parts[0].trim().toUpperCase();
                    const name = parts[1].trim();
                    const nameParts = name.split(' ');
                    const firstName = nameParts[0] || name;
                    const lastName = nameParts.slice(1).join(' ') || nameParts[0] || 'Student';
                    const department = parts[2].trim();
                    const year = parseInt(parts[3].trim(), 10) || 2023;
                    const foodPref = parts[4].trim();

                    const studentObj = {
                        _id: usn,
                        usn,
                        name,
                        firstName,
                        lastName,
                        department,
                        academicYear: String(year),
                        year,
                        messType: foodPref === 'Veg' ? 'Vegetarian' : 'Non-Vegetarian',
                        foodPreference: foodPref,
                        mealPlan: 'All Meals',
                        status: 'Active',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    };
                    students.set(usn, studentObj);
                }
            }
        }

        // 2. Parse recent meals and calculate analytics
        if (fs.existsSync(mealsPath)) {
            const dailyConsumptionMap = new Map(); // date -> { morning, afternoon, night, total }
            const dailyWasteMap = new Map(); // date -> { items: Map(foodItem -> waste), total }
            const skippedByUsn = new Map();
            const deptMealsMap = new Map();

            try {
                const rawMeals = fs.readFileSync(mealsPath, 'utf8');
                const mealLines = rawMeals.split(/\r?\n/);
                
                for (let i = 1; i < mealLines.length; i++) {
                    const line = mealLines[i];
                    if (!line) continue;
                    const parts = line.split(',');
                    if (parts.length < 14) continue;
                    
                    const usn = parts[1].trim().toUpperCase();
                    const dept = parts[3].trim() || 'CS';
                    const dateStr = parts[6].trim();
                    const mealType = parts[8].trim();
                    const foodItem = parts[9].trim();
                    const prepared = parseFloat(parts[10]) || 0;
                    const consumed = parseFloat(parts[11]) || 0;
                    const waste = parseFloat(parts[12]) || 0;
                    const attended = parts[13].trim() || 'Yes';
                    
                    // Track totals
                    cachedSummary.totalFoodServed += consumed;
                    cachedSummary.totalFoodWaste += waste;
                    if (attended === 'No') {
                        cachedSummary.skippedMealCount++;
                        if (usn) {
                            if (!skippedByUsn.has(usn)) {
                                skippedByUsn.set(usn, { usn, missedCount: 0, lastMissedDate: dateStr, dept });
                            }
                            const skipInfo = skippedByUsn.get(usn);
                            skipInfo.missedCount++;
                            skipInfo.lastMissedDate = dateStr;
                        }
                    }

                    // Department consumption
                    deptMealsMap.set(dept, (deptMealsMap.get(dept) || 0) + 1);

                    // Daily consumption
                    if (dateStr && mealType) {
                        if (!dailyConsumptionMap.has(dateStr)) {
                            dailyConsumptionMap.set(dateStr, {
                                date: dateStr,
                                meals: new Map([['Morning', 0], ['Afternoon', 0], ['Night', 0]]),
                                dailyTotal: 0
                            });
                        }
                        const dayEntry = dailyConsumptionMap.get(dateStr);
                        const curMeal = dayEntry.meals.get(mealType) || 0;
                        dayEntry.meals.set(mealType, curMeal + consumed);
                        dayEntry.dailyTotal += consumed;
                    }

                    // Daily waste
                    if (dateStr && waste > 0) {
                        if (!dailyWasteMap.has(dateStr)) {
                            dailyWasteMap.set(dateStr, {
                                date: dateStr,
                                items: new Map(),
                                dailyTotalWaste: 0
                            });
                        }
                        const wasteDay = dailyWasteMap.get(dateStr);
                        wasteDay.items.set(foodItem, (wasteDay.items.get(foodItem) || 0) + waste);
                        wasteDay.dailyTotalWaste += waste;
                    }

                    // Keep a sample of student meals in memory for individual student meal history
                    if (i <= 10000) {
                        meals.push({
                            _id: 'meal_' + i,
                            usn,
                            date: new Date(dateStr || Date.now()),
                            mealType,
                            foodItem,
                            quantity: consumed,
                            quantityPrepared: prepared || consumed,
                            quantityConsumed: consumed,
                            wasteQuantity: waste,
                            attendance: attended,
                            isExtra: false,
                            createdAt: new Date().toISOString()
                        });
                    }
                }

                cachedSummary.totalStudents = students.size;

                // Format consumption
                const sortedDates = Array.from(dailyConsumptionMap.keys()).sort();
                // Take last 14 days
                const recentDates = sortedDates.slice(-14);
                cachedConsumption = recentDates.map(d => {
                    const day = dailyConsumptionMap.get(d);
                    return {
                        _id: d,
                        meals: [
                            { mealType: 'Morning', totalConsumed: Math.round(day.meals.get('Morning') || 0) },
                            { mealType: 'Afternoon', totalConsumed: Math.round(day.meals.get('Afternoon') || 0) },
                            { mealType: 'Night', totalConsumed: Math.round(day.meals.get('Night') || 0) }
                        ],
                        dailyTotal: Math.round(day.dailyTotal)
                    };
                });

                // Format waste
                cachedWaste = recentDates.map(d => {
                    const day = dailyWasteMap.get(d) || { items: new Map(), dailyTotalWaste: 0 };
                    const items = Array.from(day.items.entries()).map(([foodItem, totalWaste]) => ({
                        foodItem,
                        totalWaste: Math.round(totalWaste)
                    }));
                    return {
                        _id: d,
                        items,
                        dailyTotalWaste: Math.round(day.dailyTotalWaste)
                    };
                });

                // Format skipped
                cachedSkipped = Array.from(skippedByUsn.values())
                    .sort((a, b) => b.missedCount - a.missedCount)
                    .slice(0, 20)
                    .map(s => {
                        const student = students.get(s.usn);
                        return {
                            usn: s.usn,
                            name: student ? student.name : `Student ${s.usn}`,
                            department: s.dept,
                            missedCount: s.missedCount,
                            lastMissedDate: s.lastMissedDate
                        };
                    });

                // Format dept consumption
                cachedDeptConsumption = Array.from(deptMealsMap.entries()).map(([dept, total]) => ({
                    department: dept,
                    totalMeals: total
                }));

                isInitialized = true;
                console.log(`Standalone MockStore loaded ${students.size} students and ${meals.length} sample meals.`);
                resolve();
            } catch (err) {
                console.error('Error initializing MockStore:', err);
                isInitialized = true;
                resolve();
            }
        } else {
            cachedSummary.totalStudents = students.size;
            isInitialized = true;
            resolve();
        }
    });
};

// Bind Standalone In-Memory methods onto Mongoose Models
const applyMocks = (Student, MealHistory, Prediction, WasteRecord, DispensingRecord) => {
    DispensingRecord = DispensingRecord || require('../models/DispensingRecord');
    // Student model mock
    Student.findOne = async function(filter) {
        if (!filter) return null;
        if (filter.usn) {
            const student = students.get(String(filter.usn).toUpperCase());
            return student || null;
        }
        if (filter._id) {
            const student = students.get(String(filter._id).toUpperCase());
            return student || null;
        }
        const all = Array.from(students.values());
        return all[0] || null;
    };

    Student.find = function(filter) {
        let list = Array.from(students.values());
        if (filter && filter.department) {
            list = list.filter(s => s.department === filter.department);
        }
        const queryObj = {
            _data: list,
            lean() { return this; },
            select(fields) { return this; },
            sort(sortObj) { return this; },
            skip(num) {
                this._data = this._data.slice(num);
                return this;
            },
            limit(num) {
                this._data = this._data.slice(0, num);
                return this;
            },
            then(resolve, reject) {
                return Promise.resolve(this._data).then(resolve, reject);
            }
        };
        return queryObj;
    };

    Student.countDocuments = async function(filter) {
        return students.size;
    };

    Student.create = async function(doc) {
        const usn = doc.usn.toUpperCase();
        const student = {
            _id: usn,
            ...doc,
            usn,
            name: doc.name || `${doc.firstName || ''} ${doc.lastName || ''}`.trim(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        students.set(usn, student);
        cachedSummary.totalStudents = students.size;
        return student;
    };

    Student.findOneAndUpdate = async function(filter, update, options) {
        const usn = (filter.usn || '').toUpperCase();
        if (!students.has(usn)) return null;
        const current = students.get(usn);
        const updated = {
            ...current,
            ...update,
            name: update.name || `${update.firstName || current.firstName} ${update.lastName || current.lastName}`.trim(),
            updatedAt: new Date().toISOString()
        };
        students.set(usn, updated);
        return updated;
    };

    Student.findOneAndDelete = async function(filter) {
        const usn = (filter.usn || '').toUpperCase();
        if (!students.has(usn)) return null;
        const current = students.get(usn);
        students.delete(usn);
        cachedSummary.totalStudents = students.size;
        return current;
    };

    Student.insertMany = async function(docs) {
        const created = [];
        for (const doc of docs) {
            const usn = doc.usn.toUpperCase();
            const student = {
                _id: usn,
                ...doc,
                usn,
                name: doc.name || `${doc.firstName || ''} ${doc.lastName || ''}`.trim(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            students.set(usn, student);
            created.push(student);
        }
        cachedSummary.totalStudents = students.size;
        return created;
    };

    Student.updateOne = async function(filter, update, options) {
        const usn = (filter.usn || '').toUpperCase();
        const data = update.$setOnInsert || update.$set || update;
        if (!students.has(usn)) {
            const student = {
                _id: usn,
                ...data,
                usn,
                createdAt: new Date().toISOString()
            };
            students.set(usn, student);
        }
        return { acknowledged: true, modifiedCount: 1, upsertedCount: 1 };
    };

    // MealHistory model mock
    MealHistory.find = function(filter) {
        let list = [...meals];
        if (filter && filter.usn) {
            list = list.filter(m => m.usn === filter.usn.toUpperCase());
        }
        if (filter && filter.mealType) {
            list = list.filter(m => m.mealType === filter.mealType);
        }

        // Return a mock Mongoose Query Chain
        const queryObj = {
            _data: list,
            lean() { return this; },
            select(fields) { return this; },
            sort(sortObj) {
                this._data.sort((a, b) => new Date(b.date) - new Date(a.date));
                return this;
            },
            skip(num) {
                this._data = this._data.slice(num);
                return this;
            },
            limit(num) {
                this._data = this._data.slice(0, num);
                return this;
            },
            then(resolve, reject) {
                return Promise.resolve(this._data).then(resolve, reject);
            }
        };
        return queryObj;
    };

    MealHistory.countDocuments = async function(filter) {
        let list = meals;
        if (filter && filter.usn) {
            list = list.filter(m => m.usn === filter.usn.toUpperCase());
        }
        return list.length;
    };

    MealHistory.create = async function(doc) {
        const newMeal = {
            _id: 'meal_' + Date.now(),
            ...doc,
            date: doc.date ? new Date(doc.date) : new Date(),
            quantity: Number(doc.quantity || 0),
            createdAt: new Date().toISOString()
        };
        meals.unshift(newMeal);
        cachedSummary.todaysMeals++;
        cachedSummary.totalFoodServed += Number(doc.quantity || 0);

        if (doc.wasteQuantity && Number(doc.wasteQuantity) > 0) {
            cachedSummary.totalFoodWaste += Number(doc.wasteQuantity);
            const dateStr = newMeal.date.toISOString().split('T')[0];
            let dayWaste = cachedWaste.find(d => d._id === dateStr);
            if (!dayWaste) {
                dayWaste = { _id: dateStr, items: [], dailyTotalWaste: 0 };
                cachedWaste.push(dayWaste);
            }
            dayWaste.dailyTotalWaste += Number(doc.wasteQuantity);
            dayWaste.items.push({ foodItem: doc.foodItem, totalWaste: Number(doc.wasteQuantity) });
        }

        if (doc.attendance === 'No' && doc.usn) {
            const usn = doc.usn.toUpperCase();
            const student = students.get(usn);
            const dateStr = newMeal.date.toISOString().split('T')[0];
            const existingSkip = cachedSkipped.find(s => s.usn === usn);
            if (existingSkip) {
                existingSkip.missedCount++;
                existingSkip.lastMissedDate = dateStr;
            } else {
                cachedSkipped.unshift({
                    usn,
                    name: student ? student.name : `Student ${usn}`,
                    department: student ? student.department : 'CS',
                    missedCount: 1,
                    lastMissedDate: dateStr
                });
            }
            cachedSummary.skippedMealCount++;
        }

        return newMeal;
    };

    MealHistory.findOne = async function(filter) {
        if (!filter) return null;
        return meals.find(m => {
            let match = true;
            if (filter.usn && m.usn !== filter.usn.toUpperCase()) match = false;
            if (filter.mealType && m.mealType !== filter.mealType) match = false;
            if (filter.foodItem && m.foodItem !== filter.foodItem) match = false;
            return match;
        }) || null;
    };

    MealHistory.aggregate = async function(pipeline) {
        // Detect which dashboard query this is
        const pipelineStr = JSON.stringify(pipeline);
        if (pipelineStr.includes('totalFoodServed')) {
            // getSummary
            return [{
                _id: null,
                totalFoodServed: cachedSummary.totalFoodServed,
                totalFoodWaste: cachedSummary.totalFoodWaste,
                totalSkippedMeals: cachedSummary.skippedMealCount
            }];
        }
        if (pipelineStr.includes('dailyTotalWaste')) {
            // getWasteData
            return cachedWaste;
        }
        if (pipelineStr.includes('missedCount')) {
            // getSkippedMeals
            return cachedSkipped;
        }
        // Default to getConsumptionData
        return cachedConsumption;
    };

    // Prediction model mock
    Prediction.create = async function(doc) {
        const pred = {
            _id: 'pred_' + Date.now(),
            ...doc,
            timestamp: new Date()
        };
        predictions.push(pred);
        return pred;
    };

    // WasteRecord model mock
    WasteRecord.find = async function() {
        return [];
    };
    WasteRecord.aggregate = async function() {
        return cachedWaste;
    };

    // DispensingRecord model mock
    if (DispensingRecord) {
        const dispensingRecords = [];
        DispensingRecord.create = async function(doc) {
            const rec = {
                _id: 'disp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                ...doc,
                timestamp: doc.timestamp || new Date(),
                save: async function() {
                    const idx = dispensingRecords.findIndex(r => r._id === this._id);
                    if (idx !== -1) dispensingRecords[idx] = this;
                    return this;
                }
            };
            dispensingRecords.push(rec);
            return rec;
        };

        DispensingRecord.findById = async function(id) {
            return dispensingRecords.find(r => String(r._id) === String(id)) || null;
        };

        const matchesDispenseFilter = (r, filter) => {
            if (!filter) return true;
            if (filter.usn && r.usn !== filter.usn.toUpperCase()) return false;
            if (filter.status) {
                if (typeof filter.status === 'object' && Array.isArray(filter.status.$in)) {
                    if (!filter.status.$in.includes(r.status)) return false;
                } else if (r.status !== filter.status) {
                    return false;
                }
            }
            if (filter.timestamp) {
                const ts = new Date(r.timestamp).getTime();
                if (filter.timestamp.$gte && ts < new Date(filter.timestamp.$gte).getTime()) return false;
                if (filter.timestamp.$lt && ts >= new Date(filter.timestamp.$lt).getTime()) return false;
            }
            return true;
        };

        DispensingRecord.findOne = function(filter) {
            const matches = dispensingRecords.filter(r => matchesDispenseFilter(r, filter));
            return {
                sort: function(sortSpec) {
                    if (matches.length === 0) return null;
                    if (sortSpec && sortSpec.timestamp === 1) return matches[0];
                    return matches[matches.length - 1];
                },
                then: function(resolve) {
                    resolve(matches.length > 0 ? matches[matches.length - 1] : null);
                }
            };
        };

        DispensingRecord.findOneAndUpdate = async function(filter, update, options = {}) {
            let matches = dispensingRecords.filter(r => matchesDispenseFilter(r, filter));
            if (matches.length === 0) return null;
            if (options.sort && options.sort.timestamp === 1) {
                matches.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
            }
            const target = matches[0];
            if (update && update.$set) {
                Object.assign(target, update.$set);
            }
            return target;
        };

        DispensingRecord.updateMany = async function(filter, update) {
            dispensingRecords.forEach(r => {
                if (matchesDispenseFilter(r, filter)) {
                    if (update.$set) Object.assign(r, update.$set);
                }
            });
            return { acknowledged: true };
        };
    }
};

module.exports = {
    initMockStore,
    applyMocks,
    getStudents: () => Array.from(students.values()),
    getMeals: () => meals,
    getDeptConsumption: () => cachedDeptConsumption
};
