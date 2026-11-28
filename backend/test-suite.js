const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const FormData = require('form-data');

// A simple utility to delay execution
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runTests() {
    try {
        console.log("🚀 Starting MongoDB Memory Server...");
        const mongod = await MongoMemoryServer.create();
        const uri = mongod.getUri();
        process.env.MONGODB_URI = uri;
    } catch (mmsErr) {
        console.warn("⚠️ MongoMemoryServer unavailable, using Standalone Dataset Mode for tests.");
        process.env.MOCK_DB = 'true';
    }
    
    process.env.PORT = 5001; // Avoid conflicts with standard 5000 port
    
    console.log("🚀 Starting Express Server on Test Port 5001...");
    // We require the server file, which triggers `app.listen` internally
    require('./server'); 
    
    // Wait for server to bind and data to initialize
    await sleep(3500);
    
    const BASE_URL = 'http://localhost:5001/api';
    const TEST_USN = "1NC23TEST01";
    let allPassed = true;
    
    const logResult = (testName, passed, details = "") => {
        if (passed) {
            console.log(`✅ [PASS] ${testName}`);
        } else {
            console.log(`❌ [FAIL] ${testName} - ${details}`);
            allPassed = false;
        }
    };

    try {
        console.log("\n--- Running API Tests ---");

        // 1. Add student
        try {
            const res = await axios.post(`${BASE_URL}/students`, {
                usn: TEST_USN,
                name: "Test Student",
                department: "CS",
                year: 2023,
                email: "test@example.com"
            });
            logResult("1. Add Student", res.status === 201);
        } catch (err) {
            logResult("1. Add Student", false, err.response?.data?.message || err.message);
        }

        // 2. Find student by USN
        try {
            const res = await axios.get(`${BASE_URL}/students/${TEST_USN}`);
            logResult("2. Find Student by USN", res.status === 200 && res.data.name === "Test Student");
        } catch (err) {
            logResult("2. Find Student by USN", false, err.message);
        }

        // 3. Add meal
        try {
            const res = await axios.post(`${BASE_URL}/meals`, {
                usn: TEST_USN,
                date: new Date().toISOString(),
                mealType: "Afternoon",
                foodItem: "Test Rice",
                quantity: 200
            });
            logResult("3. Add Meal", res.status === 201);
        } catch (err) {
            logResult("3. Add Meal", false, err.response?.data?.message || err.message);
        }

        // 4. Retrieve meal history
        try {
            const res = await axios.get(`${BASE_URL}/meals/${TEST_USN}`);
            logResult("4. Retrieve Meal History", res.status === 200 && res.data.meals.length > 0);
        } catch (err) {
            logResult("4. Retrieve Meal History", false, err.message);
        }

        // 5. Import CSV
        try {
            const formData = new FormData();
            formData.append('file', fs.createReadStream(path.join(__dirname, '../data/sample_import.csv')));
            const res = await axios.post(`${BASE_URL}/import/csv`, formData, {
                headers: {
                    ...formData.getHeaders()
                }
            });
            logResult("5. Import CSV", res.status === 200 && res.data.report.totalRows > 0);
        } catch (err) {
            logResult("5. Import CSV", false, err.response?.data?.message || err.message);
        }

        // Wait a bit for DB writes to settle
        await sleep(1000);

        // 6. Get dashboard summary
        try {
            const res = await axios.get(`${BASE_URL}/dashboard/summary`);
            logResult("6. Get Dashboard Summary", res.status === 200 && res.data.totalStudents >= 1);
        } catch (err) {
            logResult("6. Get Dashboard Summary", false, err.message);
        }

        // 7. Get waste statistics
        try {
            // Need a waste record first since our previous operations didn't generate explicit waste
            await axios.post(`${BASE_URL}/meals`, {
                usn: TEST_USN,
                date: new Date().toISOString(),
                mealType: "Night",
                foodItem: "Test Dal",
                quantity: 100,
                quantityPrepared: 150,
                quantityConsumed: 100,
                wasteQuantity: 50 // Generating waste
            });
            
            const res = await axios.get(`${BASE_URL}/dashboard/waste`);
            logResult("7. Get Waste Statistics", res.status === 200 && res.data.length > 0);
        } catch (err) {
            logResult("7. Get Waste Statistics", false, err.response?.data?.message || err.message);
        }

        // 8. Get skipped meal information
        try {
            // Log a skipped meal (requires positive quantity in our validator initially, wait - the validator says quantity > 0)
            // Let's pass quantity: 1 but attendance: "No" to bypass that validation while still being a skipped meal
            await axios.post(`${BASE_URL}/meals`, {
                usn: TEST_USN,
                date: new Date().toISOString(),
                mealType: "Morning",
                foodItem: "Test Idli",
                quantity: 1, 
                attendance: "No" // Skipped meal
            });

            const res = await axios.get(`${BASE_URL}/dashboard/skipped-meals`);
            logResult("8. Get Skipped Meal Info", res.status === 200 && res.data.some(s => s.usn === TEST_USN));
        } catch (err) {
            logResult("8. Get Skipped Meal Info", false, err.response?.data?.message || err.message);
        }

    } catch (globalError) {
        console.error("Global Test Error:", globalError);
    } finally {
        console.log("\n--- Cleaning Up ---");
        // We gracefully exit the process since Express `app.listen` keeps it open
        if (allPassed) {
            console.log("🎉 ALL TESTS PASSED SUCCESSFULLY! 🎉");
            process.exit(0);
        } else {
            console.log("⚠️ SOME TESTS FAILED.");
            process.exit(1);
        }
    }
}

runTests();
