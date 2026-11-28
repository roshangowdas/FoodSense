const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const {
    getDashboardStats,
    getWasteAnalytics,
    getMealAnalytics
} = require('../controllers/adminController');
const {
    getStudents,
    getStudentByUsn,
    createStudent,
    updateStudent,
    deleteStudent,
    previewBulkStudents,
    importBulkStudents
} = require('../controllers/studentController');

// Map Admin UI routes to controller functions
router.get('/dashboard-stats', getDashboardStats);
router.get('/waste', getWasteAnalytics);
router.get('/meals', getMealAnalytics);

// Admin Student Management
router.post('/students/bulk-upload', upload.single('csvFile'), previewBulkStudents);
router.post('/students/bulk-import', importBulkStudents);

router.route('/students')
    .get(getStudents)
    .post(createStudent);

router.route('/students/:usn')
    .get(getStudentByUsn)
    .put(updateStudent)
    .delete(deleteStudent);

module.exports = router;
