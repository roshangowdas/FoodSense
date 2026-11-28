const { processCsvImport } = require('../services/csvImportService');

// @desc    Upload and process CSV
// @route   POST /api/import/csv
// @access  Public
const uploadCsv = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Please upload a CSV file' });
        }

        // Default mapping based on the FoodSense datasets provided
        let mapping = {
            usn: 'USN',
            name: 'Name',
            department: 'Department',
            year: 'Batch_Year',
            foodPreference: 'Food_Preference',
            date: 'Date',
            mealType: 'Meal',
            foodItem: 'Food',
            quantityPrepared: 'Quantity_Prepared_g',
            quantityConsumed: 'Quantity_Consumed_g',
            wasteQuantity: 'Waste_Quantity_g',
            attendance: 'Meal_Taken'
        };

        // Allow overriding the mapping via form-data (so any CSV structure can be mapped)
        if (req.body.mapping) {
            try {
                const customMapping = JSON.parse(req.body.mapping);
                mapping = { ...mapping, ...customMapping };
            } catch (err) {
                return res.status(400).json({ message: 'Invalid mapping configuration. Must be valid JSON string.' });
            }
        }

        const report = await processCsvImport(req.file.path, mapping);
        
        res.status(200).json({
            message: 'CSV Processing Completed',
            report
        });

    } catch (error) {
        res.status(500).json({ message: 'Error processing CSV', error: error.message });
    }
};

module.exports = {
    uploadCsv
};
