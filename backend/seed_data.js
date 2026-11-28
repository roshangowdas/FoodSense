const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function uploadData() {
    try {
        const filePath = path.join(__dirname, '../data/foodsense_student_meal_data_4weeks_500students.csv');
        
        if (!fs.existsSync(filePath)) {
            console.error(`File not found: ${filePath}`);
            return;
        }

        const form = new FormData();
        form.append('file', fs.createReadStream(filePath));

        console.log('Uploading sample students to the database...');
        
        const response = await axios.post('http://localhost:5000/api/import/csv', form, {
            headers: {
                ...form.getHeaders()
            }
        });

        console.log('Success:', response.data.message);
        const report = response.data.report || {};
        console.log(`Imported ${report.successfulStudents || 0} students and ${report.successfulMeals || 0} meals.`);
    } catch (error) {
        console.error('Error uploading data:', error.response ? error.response.data : error.message);
    }
}

uploadData();
