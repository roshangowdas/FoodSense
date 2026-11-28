const mongoose = require('mongoose');

const connectDB = async () => {
    if (process.env.MOCK_DB === 'true') {
        console.log('Running in Standalone Dataset mode. API operations will use the high-performance local store.');
        return;
    }
    try {
        let uri = process.env.MONGODB_URI;
        
        // Use in-memory MongoDB only if explicitly requested
        if (uri === 'memory') {
            try {
                const { MongoMemoryServer } = require('mongodb-memory-server');
                const mongoServer = await MongoMemoryServer.create();
                uri = mongoServer.getUri();
                console.log('Using In-Memory MongoDB for testing');
            } catch (err) {
                console.log('MongoMemoryServer not available, falling back to original URI');
            }
        }
        
        mongoose.set('bufferCommands', false);
        const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        process.env.MOCK_DB = 'false';
    } catch (error) {
        console.error(`MongoDB Connection Error: ${error.message}`);
        console.warn('Running in Standalone Dataset mode. API operations will use the high-performance local store.');
        process.env.MOCK_DB = 'true';
    }
};

module.exports = connectDB;
