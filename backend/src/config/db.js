const mongoose = require('mongoose');

async function main() {
    const uri = process.env.MONGO_URI || process.env.DB_CONNECT_STRING;
    if (!uri) {
        throw new Error('MONGO_URI must be configured');
    }
    await mongoose.connect(uri);
}

module.exports = main;


