const Student = require('../models/Student');
const csv = require('csv-parser');
const { Readable } = require('stream');

// @desc    Create a new student
// @route   POST /api/students
// @access  Public
const createStudent = async (req, res) => {
    try {
        let { usn, firstName, lastName, name, department, academicYear, year, messType, foodPreference, mealPlan, status } = req.body;

        // Auto-normalize name into firstName / lastName if only name was provided
        if (name && (!firstName || !lastName)) {
            const parts = name.trim().split(' ');
            firstName = firstName || parts[0] || name;
            lastName = lastName || parts.slice(1).join(' ') || parts[0] || 'Student';
        }
        if (!academicYear && year) {
            academicYear = String(year);
        }
        if (!messType) {
            messType = (foodPreference === 'Veg' || foodPreference === 'Vegetarian') ? 'Vegetarian' : 'Non-Vegetarian';
        }
        if (!mealPlan) {
            mealPlan = 'All Meals';
        }

        // Validation for required fields
        if (!usn || !firstName || !lastName || !department || !academicYear || !messType || !mealPlan) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        // Check for duplicate USN
        const existingStudent = await Student.findOne({ usn: usn.toUpperCase() });
        if (existingStudent) {
            return res.status(400).json({ message: 'Student with this USN already exists' });
        }

        const student = await Student.create({
            usn: usn.toUpperCase(),
            firstName,
            lastName,
            name: `${firstName} ${lastName}`.trim(),
            department,
            academicYear,
            messType,
            mealPlan,
            status: status || 'Active'
        });

        res.status(201).json(student);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Duplicate key error: Student already exists.' });
        }
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get all students
// @route   GET /api/students
// @access  Public
const getStudents = async (req, res) => {
    try {
        const students = await Student.find({});
        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get student by USN
// @route   GET /api/students/:usn
// @access  Public
const getStudentByUsn = async (req, res) => {
    try {
        const student = await Student.findOne({ usn: req.params.usn.toUpperCase() });
        
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        res.status(200).json(student);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Update a student
// @route   PUT /api/students/:usn
// @access  Public
const updateStudent = async (req, res) => {
    try {
        const student = await Student.findOneAndUpdate(
            { usn: req.params.usn.toUpperCase() },
            req.body,
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        res.status(200).json(student);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Delete a student
// @route   DELETE /api/students/:usn
// @access  Public
const deleteStudent = async (req, res) => {
    try {
        const student = await Student.findOneAndDelete({ usn: req.params.usn.toUpperCase() });

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        res.status(200).json({ message: 'Student removed successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Preview CSV upload for bulk students
// @route   POST /api/students/bulk-upload
// @access  Public (Should be Admin)
const previewBulkStudents = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const validRecords = [];
        const invalidRecords = [];
        let rowIndex = 2; // Starting at 2 because row 1 is headers

        // Allowed enums based on schema
        const allowedDepartments = ['CS', 'IS', 'EC', 'AIML', 'DS'];
        const allowedMessTypes = ['Vegetarian', 'Non-Vegetarian'];
        const allowedMealPlans = ['All Meals', 'Breakfast & Lunch', 'Lunch & Dinner', 'Custom'];
        const allowedStatuses = ['Active', 'Inactive'];

        // Get all existing USNs to check for DB duplicates
        const existingStudents = await Student.find({}, 'usn').lean();
        const existingUsns = new Set(existingStudents.map(s => s.usn.toUpperCase()));
        
        // Track USNs in the current CSV to catch duplicates within the file itself
        const csvUsns = new Set();

        const results = [];
        
        Readable.from(req.file.buffer)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => {
                for (const row of results) {
                    const usn = row.usn ? row.usn.trim().toUpperCase() : null;
                    const firstName = row.firstName ? row.firstName.trim() : null;
                    const lastName = row.lastName ? row.lastName.trim() : null;
                    const department = row.department ? row.department.trim() : null;
                    const academicYear = row.academicYear ? row.academicYear.trim() : null;
                    const messType = row.messType ? row.messType.trim() : null;
                    const mealPlan = row.mealPlan ? row.mealPlan.trim() : null;
                    const status = row.status ? row.status.trim() : 'Active';

                    let isValid = true;
                    let reason = [];

                    if (!usn) { isValid = false; reason.push('USN is missing'); }
                    if (!firstName) { isValid = false; reason.push('First Name is missing'); }
                    if (!lastName) { isValid = false; reason.push('Last Name is missing'); }
                    if (!department) { isValid = false; reason.push('Department is missing'); }
                    else if (!allowedDepartments.includes(department)) { isValid = false; reason.push(`Invalid Department: ${department}`); }
                    
                    if (!academicYear) { isValid = false; reason.push('Academic Year is missing'); }
                    
                    if (!messType) { isValid = false; reason.push('Mess Type is missing'); }
                    else if (!allowedMessTypes.includes(messType)) { isValid = false; reason.push(`Invalid Mess Type: ${messType}`); }
                    
                    if (!mealPlan) { isValid = false; reason.push('Meal Plan is missing'); }
                    else if (!allowedMealPlans.includes(mealPlan)) { isValid = false; reason.push(`Invalid Meal Plan: ${mealPlan}`); }
                    
                    if (!allowedStatuses.includes(status)) { isValid = false; reason.push(`Invalid Status: ${status}`); }

                    // Duplicate checks
                    if (usn) {
                        if (existingUsns.has(usn)) {
                            isValid = false; reason.push('USN already exists in database');
                        } else if (csvUsns.has(usn)) {
                            isValid = false; reason.push('Duplicate USN found within this CSV');
                        } else {
                            csvUsns.add(usn);
                        }
                    }

                    const record = { usn, firstName, lastName, department, academicYear, messType, mealPlan, status };

                    if (isValid) {
                        validRecords.push(record);
                    } else {
                        invalidRecords.push({ row: rowIndex, data: record, reason: reason.join(', ') });
                    }
                    rowIndex++;
                }

                res.status(200).json({ validRecords, invalidRecords });
            })
            .on('error', (error) => {
                res.status(500).json({ message: 'Error parsing CSV file', error: error.message });
            });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Import validated bulk students
// @route   POST /api/students/bulk-import
// @access  Public (Should be Admin)
const importBulkStudents = async (req, res) => {
    try {
        const { students } = req.body;
        
        if (!students || !Array.isArray(students) || students.length === 0) {
            return res.status(400).json({ message: 'No valid students provided for import' });
        }

        const result = await Student.insertMany(students, { ordered: false });
        
        res.status(201).json({ 
            message: `Successfully imported ${result.length} students.`,
            importedCount: result.length
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error during import', error: error.message });
    }
};

module.exports = {
    createStudent,
    getStudents,
    getStudentByUsn,
    updateStudent,
    deleteStudent,
    previewBulkStudents,
    importBulkStudents
};
