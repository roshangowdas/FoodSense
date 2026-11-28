const mongoose = require('mongoose');

const mealHistorySchema = new mongoose.Schema({
    usn: {
        type: String,
        required: [true, 'USN is required'],
        ref: 'Student'
    },
    date: {
        type: Date,
        required: [true, 'Date is required']
    },
    mealType: {
        type: String,
        required: [true, 'Meal Type is required'],
        enum: ['Morning', 'Afternoon', 'Night', 'Snack']
    },
    foodItem: {
        type: String,
        required: [true, 'Food Item is required']
    },
    quantity: {
        type: Number,
        required: [true, 'Quantity is required']
    },
    // Adding fields for CSV compatibility (Quantity_Prepared_g, Quantity_Consumed_g)
    quantityPrepared: {
        type: Number
    },
    quantityConsumed: {
        type: Number
    },
    wasteQuantity: {
        type: Number
    },
    attendance: {
        type: String,
        enum: ['Yes', 'No'],
        default: 'Yes' // Maps to Meal_Taken in CSV
    },
    isExtra: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('MealHistory', mealHistorySchema);
