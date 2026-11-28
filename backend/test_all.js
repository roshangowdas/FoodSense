const axios = require('axios');

const API = 'http://localhost:5000/api';

async function testApi() {
  console.log("Starting backend tests...");
  let passed = 0;
  let failed = 0;
  const errors = [];

  const test = async (name, method, url, data = null, expectedStatus = 200) => {
    try {
      let res;
      if (method === 'GET') res = await axios.get(`${API}${url}`);
      else if (method === 'POST') res = await axios.post(`${API}${url}`, data);
      
      const isSuccess = expectedStatus >= 200 && expectedStatus < 300 
        ? (res.status >= 200 && res.status < 300) 
        : (res.status === expectedStatus);

      if (isSuccess) {
        console.log(`[PASS] ${method} ${url}`);
        passed++;
      } else {
        console.log(`[FAIL] ${method} ${url} - Status ${res.status} (Expected ${expectedStatus})`);
        failed++;
      }
    } catch (e) {
      if (e.response && e.response.status === expectedStatus) {
        console.log(`[PASS] ${method} ${url} - Expected error status ${expectedStatus} received.`);
        passed++;
      } else {
        console.log(`[ERROR] ${method} ${url} - ${e.message}`);
        if(e.response) {
           console.log(`        Data: ${JSON.stringify(e.response.data)}`);
           errors.push({ name, url, error: JSON.stringify(e.response.data) });
        } else {
           errors.push({ name, url, error: e.message });
        }
        failed++;
      }
    }
  };

  // 1. Dashboard Routes
  await test('Dashboard Summary', 'GET', '/dashboard/summary');
  await test('Dashboard Consumption', 'GET', '/dashboard/consumption');
  await test('Dashboard Waste', 'GET', '/dashboard/waste');
  await test('Dashboard Skipped Meals', 'GET', '/dashboard/skipped-meals');

  // 2. Meal Routes
  await test('Get Today Meals', 'GET', '/meals/today');
  // usn test
  await test('Get Student Meal History', 'GET', '/meals/1NC23CS001');

  // 3. Student Routes
  await test('Get All Students', 'GET', '/students');
  await test('Get Student By USN', 'GET', '/students/1NC23CS001');
  await test('Get Missing Student By USN', 'GET', '/students/INVALIDUSN', null, 404);

  // 4. Admin Routes
  await test('Admin Dashboard Stats', 'GET', '/admin/dashboard-stats');
  await test('Admin Waste Analytics', 'GET', '/admin/waste');
  await test('Admin Meal Analytics', 'GET', '/admin/meals');
  
  // 5. Predict Routes (tested earlier but let's test invalid)
  await test('Predict Invalid', 'POST', '/predict', { usn: 'INVALID', mealType: 'Morning', foodItem: 'Lemon Rice' }, 404);

  console.log(`\nTests finished. Passed: ${passed}, Failed: ${failed}`);
  if (errors.length > 0) {
    console.log("Errors:");
    console.log(errors);
  }
}

testApi();
