const express = require('express');
const router = express.Router();
const {
    createStudent,
    getStudents,
    getStudentByUsn,
    updateStudent,
    deleteStudent
} = require('../controllers/studentController');

router.route('/')
    .post(createStudent)
    .get(getStudents);

router.route('/:usn')
    .get(getStudentByUsn)
    .put(updateStudent)
    .delete(deleteStudent);

module.exports = router;
