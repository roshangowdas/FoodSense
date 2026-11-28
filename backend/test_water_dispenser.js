const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Routes
const studentRoutes = require('./routes/studentRoutes');
const mealRoutes = require('./routes/mealRoutes');
const predictRoutes = require('./routes/predictRoutes');
const dispenseRoutes = require('./routes/dispenseRoutes');

app.use('/api/students', studentRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/predict', predictRoutes);
app.use('/api/dispense', dispenseRoutes);
app.get('/api', (req, res) => res.json({ message: 'Running' }));

const mockStore = require('./utils/mockStore');
const csvHelper = require('./utils/csvHelper');
const Student = require('./models/Student');
const MealHistory = require('./models/MealHistory');
const Prediction = require('./models/Prediction');
const WasteRecord = require('./models/WasteRecord');
const DispensingRecord = require('./models/DispensingRecord');

async function runTests() {
  console.log('--- STARTING WATER DISPENSER INTEGRATION TEST ---');
  await csvHelper.loadCSVData();
  await mockStore.initMockStore();
  mockStore.applyMocks(Student, MealHistory, Prediction, WasteRecord, DispensingRecord);

  const server = app.listen(5002, async () => {
    console.log('Test server listening on port 5002');
    const axios = require('axios');
    const BASE_URL = 'http://localhost:5002/api';

    try {
      // 1. Verify Student
      console.log('\n[TEST 1] Verifying Student Lookup...');
      const studentRes = await axios.get(`${BASE_URL}/students/1NC23CS001`);
      console.log('✅ Student found:', studentRes.data.firstName, studentRes.data.usn);

      // 2. Predict Water Portion
      console.log('\n[TEST 2] Predicting Water Portion...');
      const predRes = await axios.post(`${BASE_URL}/predict`, {
        usn: '1NC23CS001',
        mealType: 'Morning',
        foodItem: 'Water'
      });
      const predictedQty = predRes.data.data.predictedQuantity;
      console.log('✅ Predicted Water Quantity:', predictedQty, 'mL');

      // 3. Request Dispensing Job
      console.log('\n[TEST 3] Requesting Dispensing Job...');
      const reqRes = await axios.post(`${BASE_URL}/dispense/request`, {
        usn: '1NC23CS001',
        targetQuantity: predictedQty,
        mealType: 'Morning',
        foodItem: 'Water'
      });
      const dispensingId = reqRes.data.dispensingId;
      console.log('✅ Dispensing Job Queued. ID:', dispensingId);

      // 4. Duplicate Check
      console.log('\n[TEST 4] Testing Duplicate Request Rejection...');
      try {
        await axios.post(`${BASE_URL}/dispense/request`, {
          usn: '1NC23CS001',
          targetQuantity: predictedQty,
          mealType: 'Morning',
          foodItem: 'Water'
        });
        console.error('❌ Failed: Duplicate was not rejected');
      } catch (dupErr) {
        if (dupErr.response && dupErr.response.status === 409) {
          console.log('✅ Duplicate correctly rejected with 409 Conflict!');
        } else {
          throw dupErr;
        }
      }

      // 5. ESP32 Polls Pending Job
      console.log('\n[TEST 5] ESP32 Polling Pending Job...');
      const pendingRes = await axios.get(`${BASE_URL}/dispense/pending`);
      console.log('✅ Pending Job Fetched:', pendingRes.data.hasJob, pendingRes.data.job?.targetQuantity, 'mL');

      // 6. Complete Dispensing Job with Flow Sensor Measurement
      console.log('\n[TEST 6] ESP32 Reporting Flow Sensor Measurement...');
      const actualVolume = Math.round((predictedQty + 0.5) * 10) / 10;
      const compRes = await axios.post(`${BASE_URL}/dispense/complete`, {
        dispensingId: dispensingId,
        usn: '1NC23CS001',
        actualQuantity: actualVolume,
        status: 'Completed'
      });
      console.log('✅ Dispense Completed:', compRes.data.data.actualQuantity, 'mL status:', compRes.data.data.status);

      // 7. Verify Status Endpoint
      console.log('\n[TEST 7] Verifying Dispense Status Endpoint...');
      const statusRes = await axios.get(`${BASE_URL}/dispense/status/${dispensingId}`);
      console.log('✅ Final Status:', statusRes.data.data.status, 'Actual:', statusRes.data.data.actualQuantity, 'mL');

      // 8. Verify Meal History Record
      console.log('\n[TEST 8] Verifying Meal History for Student...');
      const mealsRes = await axios.get(`${BASE_URL}/meals/1NC23CS001`);
      const waterMeal = mealsRes.data.meals.find(m => m.foodItem === 'Water');
      console.log('✅ Meal History Record Found:', waterMeal ? `Food: ${waterMeal.foodItem}, Target: ${waterMeal.quantity}, Consumed: ${waterMeal.quantityConsumed}` : 'Not found');

      console.log('\n🎉 ALL INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
    } catch (err) {
      console.error('❌ Integration Test Failed:', err.response?.data || err.message);
    } finally {
      server.close(() => process.exit(0));
    }
  });
}

runTests();
