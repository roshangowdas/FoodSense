const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { uploadCsv } = require('../controllers/importController');

// Ensure data directory exists
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)){
    fs.mkdirSync(dataDir, { recursive: true });
}

// Multer config for temporary storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, dataDir); // Temporarily store in data/ folder before processing
    },
    filename: function (req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

router.post('/csv', upload.single('file'), uploadCsv);

module.exports = router;
