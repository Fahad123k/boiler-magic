// config/Database.js

const mongoose = require("mongoose");

const db = async () => {
    try {
        await mongoose.connect("mongodb://localhost:27017/yourdbname");
        console.log(" MongoDB connected successfully");
    } catch (error) {
        console.error(" MongoDB connection error:", error.message);
        process.exit(1);
    }
};

module.exports = db;
