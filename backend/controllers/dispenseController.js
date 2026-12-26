const DispensingRecord = require('../models/DispensingRecord');
const Student = require('../models/Student');
const mealService = require('../services/mealService');
const axios = require('axios');

/**
 * Controller for ESP32 Automatic Water Dispenser Integration
 */

const STALE_JOB_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Mark stale Pending / InProgress jobs older than 2 minutes as Failed
 * so students are not blocked by disconnected IoT devices.
 */
async function cleanupStaleJobs() {
    const staleCutoff = new Date(Date.now() - STALE_JOB_TIMEOUT_MS);
    await DispensingRecord.updateMany(
        {
            status: { $in: ['Pending', 'InProgress'] },
            timestamp: { $lt: staleCutoff }
        },
        { $set: { status: 'Failed' } }
    );
}

// POST /api/dispense/request
// Student or frontend initiates dispensing
exports.requestDispense = async (req, res) => {
    try {
        await cleanupStaleJobs();

        let { usn, targetQuantity, mealType, foodItem } = req.body;

        if (!usn || targetQuantity === undefined || targetQuantity === null) {
            return res.status(400).json({ 
                success: false, 
                message: 'USN and targetQuantity are required.' 
            });
        }

        const normalizedUsn = usn.trim().toUpperCase();
        const qty = parseFloat(targetQuantity);

        // Validation for quantity
        if (isNaN(qty) || qty <= 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Target quantity must be greater than 0 mL.' 
            });
        }

        // Safety limit: 500 mL maximum for single dispensing transaction
        const MAX_DISPENSE_LIMIT = 500;
        if (qty > MAX_DISPENSE_LIMIT) {
            return res.status(400).json({ 
                success: false, 
                message: `Target quantity exceeds maximum safety limit (${MAX_DISPENSE_LIMIT} mL).` 
            });
        }

        // Validate Student exists
        const student = await Student.findOne({ usn: normalizedUsn });
        if (!student) {
            return res.status(404).json({ 
                success: false, 
                message: `Student with USN ${normalizedUsn} not found.` 
            });
        }

        // Prevent duplicate concurrent requests for the same student
        const recentPending = await DispensingRecord.findOne({
            usn: normalizedUsn,
            status: { $in: ['Pending', 'InProgress'] },
            timestamp: { $gte: new Date(Date.now() - 30 * 1000) } // Last 30 seconds
        });

        if (recentPending) {
            return res.status(409).json({
                success: false,
                message: 'A dispensing transaction is already in progress for this student. Please wait.',
                dispensingId: recentPending._id
            });
        }

        // Determine default mealType if not provided
        if (!mealType) {
            const currentHour = new Date().getHours();
            if (currentHour < 11) mealType = 'Morning';
            else if (currentHour < 16) mealType = 'Afternoon';
            else mealType = 'Night';
        }

        const validMealTypes = ['Morning', 'Afternoon', 'Night', 'Snack'];
        if (!validMealTypes.includes(mealType)) {
            mealType = 'Morning';
        }

        const item = foodItem || 'Water';

        // Create Pending Dispensing Record (preserving mealType)
        const record = await DispensingRecord.create({
            usn: normalizedUsn,
            foodItem: item,
            mealType,
            targetQuantity: qty,
            actualQuantity: 0,
            status: 'Pending',
            timestamp: new Date()
        });

        // Store mealType in memory or metadata for completion
        // If ESP32 is directly reachable at configured IP, push command
        const esp32Url = process.env.ESP32_URL;
        if (esp32Url) {
            axios.post(`${esp32Url}/dispense`, {
                dispensingId: record._id,
                usn: normalizedUsn,
                targetQuantity: qty
            }, { timeout: 2000 }).catch(err => {
                console.log(`[IoT Notice] Direct ESP32 push failed (${err.message}). ESP32 will pick up via polling.`);
            });
        }

        return res.status(201).json({
            success: true,
            dispensingId: record._id,
            usn: normalizedUsn,
            targetQuantity: qty,
            foodItem: item,
            mealType,
            status: 'Pending',
            message: 'Dispensing command queued for ESP32.'
        });

    } catch (error) {
        console.error('Dispense Request Error:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Internal server error while requesting dispensing.',
            error: error.message 
        });
    }
};

// GET /api/dispense/pending
// IoT device polls this to atomically claim the next Pending job
exports.getPendingDispense = async (req, res) => {
    try {
        await cleanupStaleJobs();

        // Atomically claim oldest pending job within the last 60 seconds
        const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
        const pendingJob = await DispensingRecord.findOneAndUpdate(
            {
                status: 'Pending',
                timestamp: { $gte: sixtySecondsAgo }
            },
            { $set: { status: 'InProgress' } },
            { sort: { timestamp: 1 }, new: true }
        );

        if (!pendingJob) {
            return res.status(200).json({
                success: true,
                hasJob: false,
                message: 'No pending dispensing jobs.'
            });
        }

        return res.status(200).json({
            success: true,
            hasJob: true,
            job: {
                dispensingId: pendingJob._id,
                usn: pendingJob.usn,
                targetQuantity: pendingJob.targetQuantity,
                foodItem: pendingJob.foodItem,
                timestamp: pendingJob.timestamp
            }
        });
    } catch (error) {
        console.error('Get Pending Dispense Error:', error);
        return res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
};

// POST /api/dispense/complete
// ESP32 reports final flow sensor measurement
exports.completeDispense = async (req, res) => {
    try {
        const { dispensingId, usn, actualQuantity, status, mealType } = req.body;

        if (!dispensingId && !usn) {
            return res.status(400).json({ 
                success: false, 
                message: 'dispensingId or usn is required.' 
            });
        }

        const measuredQty = parseFloat(actualQuantity);
        if (isNaN(measuredQty) || measuredQty < 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'actualQuantity must be a valid non-negative number.' 
            });
        }

        let record = null;
        if (dispensingId) {
            record = await DispensingRecord.findById(dispensingId);
        }
        if (!record && usn) {
            record = await DispensingRecord.findOne({
                usn: usn.trim().toUpperCase(),
                status: { $in: ['Pending', 'InProgress'] }
            }).sort({ timestamp: -1 });
        }

        const outcomeStatus = (status === 'Completed' || status === true) ? 'Completed' : 'Failed';

        if (record) {
            record.actualQuantity = measuredQty;
            record.status = outcomeStatus;
            await record.save();
        } else {
            // Create record if not found
            record = await DispensingRecord.create({
                usn: usn ? usn.trim().toUpperCase() : 'UNKNOWN',
                foodItem: 'Water',
                targetQuantity: measuredQty,
                actualQuantity: measuredQty,
                status: outcomeStatus,
                timestamp: new Date()
            });
        }

        // If completed successfully and water was dispensed, persist to MealHistory
        if (outcomeStatus === 'Completed' && measuredQty > 0) {
            try {
                let resolvedMealType = mealType || record.mealType;
                if (!resolvedMealType) {
                    const hour = new Date().getHours();
                    if (hour < 11) resolvedMealType = 'Morning';
                    else if (hour < 16) resolvedMealType = 'Afternoon';
                    else resolvedMealType = 'Night';
                }

                await mealService.createMealRecord({
                    usn: record.usn,
                    date: new Date(),
                    mealType: resolvedMealType,
                    foodItem: 'Water',
                    quantity: record.targetQuantity,
                    quantityConsumed: measuredQty,
                    wasteQuantity: 0,
                    attendance: 'Yes',
                    isExtra: false
                });
            } catch (mealErr) {
                console.warn('Notice persisting to MealHistory:', mealErr.message);
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Dispensing transaction recorded successfully.',
            data: {
                dispensingId: record._id,
                usn: record.usn,
                targetQuantity: record.targetQuantity,
                actualQuantity: record.actualQuantity,
                status: record.status
            }
        });

    } catch (error) {
        console.error('Complete Dispense Error:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Error saving completed dispensing record.',
            error: error.message 
        });
    }
};

// GET /api/dispense/status/:id
// Frontend polls status
exports.getDispenseStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const record = await DispensingRecord.findById(id);

        if (!record) {
            return res.status(404).json({ 
                success: false, 
                message: 'Dispensing record not found.' 
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                dispensingId: record._id,
                usn: record.usn,
                foodItem: record.foodItem,
                targetQuantity: record.targetQuantity,
                actualQuantity: record.actualQuantity,
                status: record.status,
                timestamp: record.timestamp
            }
        });
    } catch (error) {
        console.error('Get Dispense Status Error:', error);
        return res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
};

// POST /api/dispense/emergency-stop
exports.emergencyStop = async (req, res) => {
    try {
        // Cancel all pending and in-progress jobs
        await DispensingRecord.updateMany(
            { status: { $in: ['Pending', 'InProgress'] } },
            { $set: { status: 'Failed' } }
        );

        // Notify ESP32 if reachable
        const esp32Url = process.env.ESP32_URL;
        if (esp32Url) {
            axios.post(`${esp32Url}/stop`, {}, { timeout: 1000 }).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            message: 'Emergency stop signal processed. All active dispensing jobs halted.'
        });
    } catch (error) {
        return res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
};
