const mongoose = require('mongoose');

const wasteRecordSchema = new mongoose.Schema({
    foodItem: {
        type: String,
        required: [true, 'Food Item is required']
    },
    mealType: {
        type: String,
        required: [true, 'Meal Type is required']
    },
    wasteQuantity: {
        type: Number,
        required: [true, 'Waste Quantity is required']
    },
    date: {
        type: Date,
        required: [true, 'Date is required'],
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('WasteRecord', wasteRecordSchema);
