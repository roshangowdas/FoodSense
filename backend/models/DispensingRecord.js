const mongoose = require('mongoose');

const dispensingRecordSchema = new mongoose.Schema({
    usn: {
        type: String,
        required: [true, 'USN is required'],
        ref: 'Student'
    },
    foodItem: {
        type: String,
        required: [true, 'Food Item is required']
    },
    targetQuantity: {
        type: Number,
        required: [true, 'Target Quantity is required']
    },
    actualQuantity: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['Pending', 'Completed', 'Failed'],
        default: 'Completed'
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('DispensingRecord', dispensingRecordSchema);
