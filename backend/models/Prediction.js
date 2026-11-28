const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
    usn: {
        type: String,
        required: [true, 'USN is required'],
        ref: 'Student'
    },
    mealType: {
        type: String,
        required: [true, 'Meal Type is required']
    },
    foodItem: {
        type: String,
        required: [true, 'Food Item is required']
    },
    predictedQuantity: {
        type: Number,
        required: [true, 'Predicted Quantity is required']
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Prediction', predictionSchema);
