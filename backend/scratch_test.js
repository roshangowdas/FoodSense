const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const results = [];
const menu = {
  Morning: new Set(),
  Afternoon: new Set(),
  Night: new Set()
};

fs.createReadStream(path.join(__dirname, '../data/foodsense_student_meal_data_4weeks_500students.csv'))
  .pipe(csv())
  .on('data', (data) => {
    if (data.Meal && data.Food) {
      if (menu[data.Meal]) {
        menu[data.Meal].add(data.Food);
      }
    }
  })
  .on('end', () => {
    console.log("Morning:", Array.from(menu.Morning));
    console.log("Afternoon:", Array.from(menu.Afternoon));
    console.log("Night:", Array.from(menu.Night));
  });
