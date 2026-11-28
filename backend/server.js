const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const connectDB = require('./config/db');
const mockStore = require('./utils/mockStore');
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Import Routes
const studentRoutes = require('./routes/studentRoutes');
const importRoutes = require('./routes/importRoutes');
const mealRoutes = require('./routes/mealRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');
const predictRoutes = require('./routes/predictRoutes');
const dispenseRoutes = require('./routes/dispenseRoutes');

// Routes
app.use('/api/students', studentRoutes);
app.use('/api/import', importRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/predict', predictRoutes);
app.use('/api/dispense', dispenseRoutes);
app.get('/api', (req, res) => {
  res.json({ message: 'FoodSense Backend API is running!' });
});

const csvHelper = require('./utils/csvHelper');

// Start Server
async function startServer() {
  await csvHelper.loadCSVData().catch(console.error);
  await connectDB();
  
  if (process.env.MOCK_DB === 'true') {
    console.log('--- ENABLING STANDALONE IN-MEMORY DATASET MODE ---');
    await mockStore.initMockStore();
    const Student = require('./models/Student');
    const MealHistory = require('./models/MealHistory');
    const Prediction = require('./models/Prediction');
    const WasteRecord = require('./models/WasteRecord');
    const DispensingRecord = require('./models/DispensingRecord');
    mockStore.applyMocks(Student, MealHistory, Prediction, WasteRecord, DispensingRecord);
  } else {
    // REAL MONGODB CONNECTED - Auto-seed if database is newly initialized
    try {
      const Student = require('./models/Student');
      const studentCount = await Student.countDocuments();
      if (studentCount === 0) {
        console.log('Real MongoDB connected. Database is empty, auto-seeding 500 initial students...');
        await mockStore.initMockStore();
        const initialStudents = mockStore.getStudents().map(({ _id, ...s }) => s);
        await Student.insertMany(initialStudents, { ordered: false });
        console.log(`✅ Successfully seeded ${initialStudents.length} students into real MongoDB!`);

        const MealHistory = require('./models/MealHistory');
        const mealCount = await MealHistory.countDocuments();
        if (mealCount === 0) {
          console.log('Seeding initial meal history into real MongoDB...');
          const initialMeals = mockStore.getMeals().map(({ _id, ...m }) => m);
          if (initialMeals.length > 0) {
            await MealHistory.insertMany(initialMeals.slice(0, 3000), { ordered: false });
            console.log(`✅ Successfully seeded sample meal history into real MongoDB!`);
          }
        }
      } else {
        console.log(`Real MongoDB connected. Found ${studentCount} existing student records in database.`);
      }
    } catch (seedErr) {
      console.warn('Auto-seed check notice:', seedErr.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

startServer();
