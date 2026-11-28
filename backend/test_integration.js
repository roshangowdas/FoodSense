const axios = require('axios');

async function runTests() {
  console.log("=== Testing Backend Health ===");
  try {
    const res = await axios.get('http://localhost:5000/api');
    console.log("Backend Health: OK", res.data);
  } catch(e) {
    console.error("Backend Health Failed:", e.message);
  }

  console.log("\n=== Testing ML API Health ===");
  try {
    const res = await axios.get('http://localhost:8000/health');
    console.log("ML API Health: OK", res.data);
  } catch(e) {
    console.error("ML API Health Failed:", e.message);
  }

  console.log("\n=== Testing Full Prediction Flow ===");
  try {
    // We'll test with a USN from the dataset
    const payload = {
      usn: '1NC23CS001',
      mealType: 'Morning',
      foodItem: 'Lemon Rice'
    };
    console.log("Sending prediction request for:", payload);
    const res = await axios.post('http://localhost:5000/api/predict', payload);
    console.log("Prediction Success:", res.data);
  } catch(e) {
    if (e.response) {
      console.error("Prediction Failed with status:", e.response.status);
      console.error("Response Data:", e.response.data);
    } else {
      console.error("Prediction Failed:", e.message);
    }
  }
}

runTests();
