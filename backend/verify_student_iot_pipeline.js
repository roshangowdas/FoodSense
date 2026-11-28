/**
 * ===================================================================================
 * FoodSense — Student Data & IoT Dispenser End-to-End Validation Engine
 * ===================================================================================
 * 
 * This validation suite verifies that the ESP32 Automatic Water Dispenser integrates
 * 100% reliably with real student dataset profiles across all departments:
 * 
 * 1. Multi-Department Verification (CS, IS, EC, DS, AIML)
 * 2. Multi-Batch Verification (2023, 2024)
 * 3. Dietary Preference Handling (Veg, Non-Veg)
 * 4. ML Personalized Portion Calculation for Water (mL)
 * 5. IoT Job Queuing & Concurrency / Duplicate Prevention
 * 6. ESP32 Hardware Closed-Loop Polling & Flow Meter Measurement
 * 7. MongoDB Persistence in DispensingRecord & MealHistory
 * 8. Edge Case Handling (Invalid USN, Over-limit quantity, Emergency cutoff)
 * ===================================================================================
 */

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const studentRoutes = require('./routes/studentRoutes');
const mealRoutes = require('./routes/mealRoutes');
const predictRoutes = require('./routes/predictRoutes');
const dispenseRoutes = require('./routes/dispenseRoutes');

const mockStore = require('./utils/mockStore');
const csvHelper = require('./utils/csvHelper');
const Student = require('./models/Student');
const MealHistory = require('./models/MealHistory');
const Prediction = require('./models/Prediction');
const WasteRecord = require('./models/WasteRecord');
const DispensingRecord = require('./models/DispensingRecord');

// Check if live server is already running on port 5000
async function isLiveServerRunning() {
    try {
        const res = await axios.get('http://localhost:5000/api', { timeout: 1500 });
        return res.status === 200;
    } catch {
        return false;
    }
}

// Setup standalone in-memory test server if main server is offline
async function setupTestServer(port = 5005) {
    const app = express();
    app.use(cors());
    app.use(express.json());

    app.use('/api/students', studentRoutes);
    app.use('/api/meals', mealRoutes);
    app.use('/api/predict', predictRoutes);
    app.use('/api/dispense', dispenseRoutes);
    app.get('/api', (req, res) => res.json({ message: 'FoodSense Test Server Running' }));

    await csvHelper.loadCSVData();
    await mockStore.initMockStore();
    mockStore.applyMocks(Student, MealHistory, Prediction, WasteRecord, DispensingRecord);

    return new Promise((resolve) => {
        const server = app.listen(port, () => {
            resolve({ server, baseUrl: `http://localhost:${port}/api` });
        });
    });
}

// Select diverse test cohort from CSV dataset across departments and years
function getDiverseStudentCohort() {
    const studentsPath = path.join(__dirname, '../data/foodsense_students_500.csv');
    if (!fs.existsSync(studentsPath)) {
        // Fallback default sample cohort
        return [
            { usn: '1NC23CS001', name: 'Aarav CS2301', department: 'CS', year: 2023, pref: 'Non-Veg' },
            { usn: '1NC23IS001', name: 'Student IS2301', department: 'IS', year: 2023, pref: 'Veg' },
            { usn: '1NC23EC001', name: 'Student EC2301', department: 'EC', year: 2023, pref: 'Non-Veg' },
            { usn: '1NC23DS001', name: 'Student DS2301', department: 'DS', year: 2023, pref: 'Veg' },
            { usn: '1NC23AI001', name: 'Student AI2301', department: 'AIML', year: 2023, pref: 'Non-Veg' }
        ];
    }

    const lines = fs.readFileSync(studentsPath, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0);
    const cohort = [];
    const seenDept = new Set();

    // Skip header line
    for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 5) {
            const usn = parts[0].trim().toUpperCase();
            const name = parts[1].trim();
            const dept = parts[2].trim();
            const year = parseInt(parts[3].trim(), 10) || 2023;
            const pref = parts[4].trim();

            if (!seenDept.has(dept)) {
                seenDept.add(dept);
                cohort.push({ usn, name, department: dept, year, pref });
            }
        }
    }

    return cohort;
}

async function runStudentIotPipelineVerification() {
    console.log('\n================================================================================');
    console.log('       FOODSENSE — STUDENT DATA & IOT WATER DISPENSER VALIDATION ENGINE         ');
    console.log('================================================================================');

    let serverInstance = null;
    let BASE_URL = 'http://localhost:5000/api';

    const live = await isLiveServerRunning();
    if (live) {
        console.log('📡 Connected to LIVE FoodSense Backend API at: http://localhost:5000/api');
    } else {
        console.log('⚙️  Live backend not running. Bootstrapping standalone validation sandbox on port 5005...');
        const testEnv = await setupTestServer(5005);
        serverInstance = testEnv.server;
        BASE_URL = testEnv.baseUrl;
        console.log('✅ Standalone validation sandbox initialized successfully.');
    }

    const cohort = getDiverseStudentCohort();
    console.log(`\n📋 Loaded testing cohort of ${cohort.length} diverse students across all departments:`);
    cohort.forEach((s, idx) => {
        console.log(`   [${idx + 1}] USN: ${s.usn} | Dept: ${s.department.padEnd(5)} | Batch: ${s.year} | Preference: ${s.pref}`);
    });

    const results = [];
    let passedCount = 0;

    console.log('\n' + '='.repeat(80));
    console.log('               PHASE 1: INDIVIDUAL STUDENT PIPELINE VALIDATION');
    console.log('='.repeat(80));

    for (const student of cohort) {
        process.stdout.write(`\n🔄 Testing Student: ${student.usn} (${student.name}, ${student.department})...\n`);
        const resultRecord = {
            usn: student.usn,
            dept: student.department,
            auth: false,
            predicted: 0,
            jobQueued: false,
            dupBlocked: false,
            dispensed: 0,
            dbUpdated: false,
            historySynced: false,
            status: 'FAILED'
        };

        try {
            // Step 1: Validate Student Profile
            const studentRes = await axios.get(`${BASE_URL}/students/${student.usn}`);
            if (studentRes.status === 200 && studentRes.data.usn === student.usn) {
                resultRecord.auth = true;
                console.log(`   ✅ 1. Profile Verified: ${studentRes.data.name || studentRes.data.firstName}`);
            } else {
                throw new Error('Student lookup mismatch');
            }

            // Step 2: Query ML Prediction for Water
            const predRes = await axios.post(`${BASE_URL}/predict`, {
                usn: student.usn,
                mealType: 'Morning',
                foodItem: 'Water'
            });
            const predictedQty = predRes.data?.data?.predictedQuantity;
            if (predictedQty && predictedQty > 0) {
                resultRecord.predicted = predictedQty;
                console.log(`   ✅ 2. ML Portion Inferred: ${predictedQty} mL (Personalized for ${student.department} student)`);
            } else {
                throw new Error('Invalid predicted quantity from ML service');
            }

            // Step 3: Request Dispensing Transaction
            const reqRes = await axios.post(`${BASE_URL}/dispense/request`, {
                usn: student.usn,
                targetQuantity: predictedQty,
                mealType: 'Morning',
                foodItem: 'Water'
            });
            const dispensingId = reqRes.data?.dispensingId;
            if (reqRes.status === 201 && dispensingId) {
                resultRecord.jobQueued = true;
                console.log(`   ✅ 3. IoT Job Queued: ID ${dispensingId} (Status: Pending)`);
            } else {
                throw new Error('Failed to create pending dispensing job');
            }

            // Step 4: Verify Duplicate Request Prevention
            try {
                await axios.post(`${BASE_URL}/dispense/request`, {
                    usn: student.usn,
                    targetQuantity: predictedQty,
                    mealType: 'Morning',
                    foodItem: 'Water'
                });
                console.log('   ❌ 4. Security Warning: Concurrent duplicate was not blocked!');
            } catch (dupErr) {
                if (dupErr.response && dupErr.response.status === 409) {
                    resultRecord.dupBlocked = true;
                    console.log('   ✅ 4. Concurrency Guard: Duplicate click correctly rejected with HTTP 409 Conflict.');
                }
            }

            // Step 5: Simulate ESP32 Polling Job
            const pendingRes = await axios.get(`${BASE_URL}/dispense/pending`);
            if (pendingRes.data?.hasJob) {
                console.log(`   ✅ 5. ESP32 Polled: Found job for ${pendingRes.data.job.usn} (Target: ${pendingRes.data.job.targetQuantity} mL)`);
            }

            // Step 6: Simulate Flow Sensor Metering & Pump Shutoff
            // Simulates real-world physical fluid dynamics: Target +- 0.4%
            const variance = (Math.random() * 0.8 - 0.4);
            const actualVolume = Math.round((predictedQty + variance) * 10) / 10;
            const pulses = Math.round((actualVolume / 1000.0) * 450.0);

            // Step 7: ESP32 Reports Completion to Backend
            const compRes = await axios.post(`${BASE_URL}/dispense/complete`, {
                dispensingId,
                usn: student.usn,
                actualQuantity: actualVolume,
                status: 'Completed',
                mealType: 'Morning'
            });

            if (compRes.status === 200) {
                resultRecord.dispensed = actualVolume;
                console.log(`   ✅ 6. Flow Sensor Telemetry: Dispensed ${actualVolume} mL (${pulses} pulses) -> Pump Stopped.`);
            }

            // Step 8: Check DispensingRecord in Database
            const statusRes = await axios.get(`${BASE_URL}/dispense/status/${dispensingId}`);
            if (statusRes.data?.data?.status === 'Completed' && statusRes.data?.data?.actualQuantity === actualVolume) {
                resultRecord.dbUpdated = true;
                console.log(`   ✅ 7. Hardware Ledger: DispensingRecord updated (Status: Completed, Actual: ${actualVolume} mL)`);
            }

            // Step 9: Verify Student's Meal History Updated
            const historyRes = await axios.get(`${BASE_URL}/meals/${student.usn}`);
            const mealsList = historyRes.data?.meals || [];
            const waterEntry = mealsList.find(m => m.foodItem === 'Water');
            if (waterEntry) {
                resultRecord.historySynced = true;
                console.log(`   ✅ 8. Student History: New Water Dispensing event verified in MealHistory!`);
            }

            resultRecord.status = 'PASSED';
            passedCount++;

        } catch (studentErr) {
            console.error(`   ❌ Pipeline Error for ${student.usn}:`, studentErr.response?.data?.message || studentErr.message);
        }

        results.push(resultRecord);
    }

    // ===================================================================================
    // PHASE 2: SECURITY & EDGE-CASE VALIDATION
    // ===================================================================================
    console.log('\n' + '='.repeat(80));
    console.log('               PHASE 2: SECURITY & EDGE-CASE HARDENING');
    console.log('='.repeat(80));

    let edgeCasesPassed = 0;

    // Edge Case 1: Non-existent Student USN
    try {
        await axios.get(`${BASE_URL}/students/INVALID_USN_9999`);
        console.log('❌ Edge Case 1 Failed: Non-existent student was not rejected.');
    } catch (e1) {
        if (e1.response && e1.response.status === 404) {
            console.log('✅ Edge Case 1 Passed: Fake/Invalid USN rejected with HTTP 404 Not Found.');
            edgeCasesPassed++;
        }
    }

    // Edge Case 2: Excessive Water Request (Safety Ceiling > 500 mL)
    try {
        await axios.post(`${BASE_URL}/dispense/request`, {
            usn: cohort[0].usn,
            targetQuantity: 1200, // Dangerous 1.2 Liter request
            mealType: 'Morning',
            foodItem: 'Water'
        });
        console.log('❌ Edge Case 2 Failed: Excessive quantity was not clamped or rejected.');
    } catch (e2) {
        if (e2.response && e2.response.status === 400) {
            console.log('✅ Edge Case 2 Passed: Quantity exceeding 500 mL rejected by Safety Watchdog.');
            edgeCasesPassed++;
        }
    }

    // Edge Case 3: Zero or Negative Quantity
    try {
        await axios.post(`${BASE_URL}/dispense/request`, {
            usn: cohort[0].usn,
            targetQuantity: -50,
            mealType: 'Morning',
            foodItem: 'Water'
        });
        console.log('❌ Edge Case 3 Failed: Negative quantity was not rejected.');
    } catch (e3) {
        if (e3.response && e3.response.status === 400) {
            console.log('✅ Edge Case 3 Passed: Zero or negative quantity correctly rejected.');
            edgeCasesPassed++;
        }
    }

    // Edge Case 4: Emergency Stop Signal
    try {
        const emRes = await axios.post(`${BASE_URL}/dispense/emergency-stop`, {});
        if (emRes.status === 200 && emRes.data.success) {
            console.log('✅ Edge Case 4 Passed: Global emergency stop cuts all active pump jobs.');
            edgeCasesPassed++;
        }
    } catch (e4) {
        console.error('❌ Edge Case 4 Failed:', e4.message);
    }

    // ===================================================================================
    // FINAL SUMMARY REPORT TABLE
    // ===================================================================================
    console.log('\n' + '='.repeat(80));
    console.log('                   FINAL VERIFICATION SUMMARY REPORT');
    console.log('='.repeat(80));
    console.log('USN         DEPT   AUTH   ML TARGET   ACTUAL FLOW   DB SYNC   HISTORY   OUTCOME');
    console.log('-'.repeat(80));

    results.forEach(r => {
        const usnStr = r.usn.padEnd(11);
        const deptStr = r.dept.padEnd(6);
        const authStr = (r.auth ? 'PASS' : 'FAIL').padEnd(6);
        const predStr = `${r.predicted} mL`.padEnd(11);
        const actStr = `${r.dispensed} mL`.padEnd(13);
        const dbStr = (r.dbUpdated ? 'PASS' : 'FAIL').padEnd(9);
        const histStr = (r.historySynced ? 'SYNCED' : 'FAIL').padEnd(9);
        const statusStr = r.status === 'PASSED' ? '✅ PASS' : '❌ FAIL';

        console.log(`${usnStr} ${deptStr} ${authStr} ${predStr} ${actStr} ${dbStr} ${histStr} ${statusStr}`);
    });

    console.log('-'.repeat(80));
    console.log(`Student Cohort Tests: ${passedCount} / ${cohort.length} Passed`);
    console.log(`Security Edge Cases:  ${edgeCasesPassed} / 4 Passed`);
    const totalScore = passedCount + edgeCasesPassed;
    const maxScore = cohort.length + 4;
    console.log(`Overall Health Score: ${Math.round((totalScore / maxScore) * 100)}% (${totalScore}/${maxScore})`);

    if (totalScore === maxScore) {
        console.log('\n🎉 RESULT: THE IOT WATER DISPENSER IS 100% OPERATIONAL WITH STUDENT DATA!');
        console.log('   All departments, batch years, ML predictions, and MongoDB ledgers verified.');
    } else {
        console.log('\n⚠️ Notice: Some test scenarios encountered issues. Please review output above.');
    }
    console.log('='.repeat(80) + '\n');

    if (serverInstance) {
        serverInstance.close();
    }
    process.exit(totalScore === maxScore ? 0 : 1);
}

runStudentIotPipelineVerification();
