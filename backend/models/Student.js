const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    usn: {
        type: String,
        required: [true, 'USN is required'],
        unique: true,
        trim: true,
        uppercase: true
    },
    firstName: {
        type: String,
        required: [true, 'First Name is required'],
        trim: true
    },
    lastName: {
        type: String,
        required: [true, 'Last Name is required'],
        trim: true
    },
    department: {
        type: String,
        required: [true, 'Department is required'],
        enum: ['CS', 'IS', 'EC', 'AIML', 'DS']
    },
    academicYear: {
        type: String,
        required: [true, 'Academic Year is required'] 
    },
    messType: {
        type: String,
        enum: ['Vegetarian', 'Non-Vegetarian'],
        required: [true, 'Mess Type is required']
    },
    mealPlan: {
        type: String,
        enum: ['All Meals', 'Breakfast & Lunch', 'Lunch & Dinner', 'Custom'],
        required: [true, 'Meal Plan is required']
    },
    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active'
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

studentSchema.virtual('name').get(function() {
    if (this.firstName && this.lastName) {
        return `${this.firstName} ${this.lastName}`;
    }
    // Fallback for old database records that still use the single 'name' field
    return this._doc && this._doc.name ? this._doc.name : 'Unknown';
});

module.exports = mongoose.model('Student', studentSchema);
