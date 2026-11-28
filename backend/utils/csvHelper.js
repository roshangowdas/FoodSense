const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

let isLoaded = false;
const menuByDay = {};
const daysFound = new Set();

// Store historical consumption data
// Structure: { "USN_Meal_Food": { total: 0, count: 0 } }
const history = new Map();

const foodStats = new Map();

const loadCSVData = () => {
    return new Promise((resolve, reject) => {
        if (isLoaded) return resolve();

        const csvPath = path.join(__dirname, '../../data/foodsense_student_meal_data_4weeks_500students.csv');
        
        if (!fs.existsSync(csvPath)) {
            console.error('CSV data file not found:', csvPath);
            return reject(new Error('CSV data file not found'));
        }

        try {
            const raw = fs.readFileSync(csvPath, 'utf8');
            const lines = raw.split(/\r?\n/);
            
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                if (!line) continue;
                const parts = line.split(',');
                if (parts.length < 13) continue;

                const usn = parts[1].trim();
                const mealDate = parts[6].trim();
                const dayName = parts[7].trim();
                const meal = parts[8].trim();
                const food = parts[9].trim();
                const consumed = parseFloat(parts[11]) || 0;

                // Add to menu
                if (dayName && meal && food) {
                    if (!menuByDay[dayName]) {
                        menuByDay[dayName] = { Morning: new Set(), Afternoon: new Set(), Night: new Set() };
                    }
                    if (menuByDay[dayName][meal]) {
                        menuByDay[dayName][meal].add(food);
                        daysFound.add(dayName);
                    }
                }

                // Add to history
                if (meal && food) {
                    if (!foodStats.has(food)) {
                        foodStats.set(food, { total: 0, count: 0 });
                    }
                    const fsItem = foodStats.get(food);
                    fsItem.total += consumed;
                    fsItem.count += 1;

                    if (usn) {
                        const key = `${usn.toUpperCase()}_${meal}_${food}`;
                        if (!history.has(key)) {
                            history.set(key, { total: 0, count: 0 });
                        }
                        const stats = history.get(key);
                        stats.total += consumed;
                        stats.count += 1;
                    }
                }
            }

            // Ensure Water is available across all meal sessions for the automatic dispenser
            for (const day of daysFound) {
                if (menuByDay[day]) {
                    if (menuByDay[day].Morning) menuByDay[day].Morning.add('Water');
                    if (menuByDay[day].Afternoon) menuByDay[day].Afternoon.add('Water');
                    if (menuByDay[day].Night) menuByDay[day].Night.add('Water');
                }
            }

            isLoaded = true;
            console.log('CSV Data successfully loaded and parsed into memory.');
            resolve();
        } catch (err) {
            console.error('Error parsing CSV:', err);
            reject(err);
        }
    });
};

const getMenu = () => {
    if (!isLoaded) {
        // Safe default if not loaded
        return {
            availableDays: ['Monday'],
            menuByDay: {
                Monday: [
                    { type: 'Morning', items: 'Lemon Rice, Veg Fried Rice, Chapathi, Vangibath', time: '7:00 AM - 9:00 AM' },
                    { type: 'Afternoon', items: 'White Rice, Dal, Sambar', time: '12:00 PM - 2:00 PM' },
                    { type: 'Night', items: 'White Rice, Sambar, Rasam, Palav, Egg Rice, Gobi Rice', time: '7:00 PM - 9:00 PM' }
                ]
            }
        };
    }

    const availableDaysArray = Array.from(daysFound);
    // Sort days chronologically (optional but nice)
    const dayOrder = { 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 'Thursday': 4, 'Friday': 5, 'Saturday': 6, 'Sunday': 7 };
    availableDaysArray.sort((a, b) => dayOrder[a] - dayOrder[b]);

    const resultMenu = {};

    for (const day of availableDaysArray) {
        resultMenu[day] = [
            {
                type: 'Morning',
                items: Array.from(menuByDay[day].Morning || []).join(', '),
                time: '7:00 AM - 9:00 AM'
            },
            {
                type: 'Afternoon',
                items: Array.from(menuByDay[day].Afternoon || []).join(', '),
                time: '12:00 PM - 2:00 PM'
            },
            {
                type: 'Night',
                items: Array.from(menuByDay[day].Night || []).join(', '),
                time: '7:00 PM - 9:00 PM'
            }
        ];
    }

    return {
        availableDays: availableDaysArray,
        menuByDay: resultMenu
    };
};

const getHistoricalPrediction = (usn, meal, food) => {
    if (food && food.toLowerCase() === 'water') {
        return 200; // Standard 200 mL glass portion
    }
    if (!isLoaded) return 180;
    
    if (usn) {
        const key = `${usn.toUpperCase()}_${meal}_${food}`;
        const stats = history.get(key);
        if (stats && stats.count > 0) {
            return Math.round(stats.total / stats.count);
        }
    }
    
    // Fallback to cafeteria average for this specific food
    if (food && foodStats.has(food)) {
        const fStat = foodStats.get(food);
        if (fStat && fStat.count > 0) {
            return Math.round(fStat.total / fStat.count);
        }
    }
    
    // Sensible standard portion default (180g)
    return 180;
};

module.exports = {
    loadCSVData,
    getMenu,
    getHistoricalPrediction
};
