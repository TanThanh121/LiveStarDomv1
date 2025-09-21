const mongoose = require("mongoose");
require("dotenv").config();

const connectDB = async () => {
  try {
    // MongoDB Atlas connection options
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
      bufferMaxEntries: 0, // Disable mongoose buffering
      bufferCommands: false, // Disable mongoose buffering
    };

    const conn = await mongoose.connect(process.env.MONGODB_URI, options);

    console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);

    return conn;
  } catch (error) {
    console.error("❌ Database connection error:", error.message);

    // Specific error handling
    if (error.message.includes("authentication failed")) {
      console.error("🔑 Authentication failed - check username/password");
    }
    if (error.message.includes("IP not whitelisted")) {
      console.error("🌐 IP not whitelisted - add IP to Network Access");
    }
    if (error.message.includes("ENOTFOUND")) {
      console.error("🌍 Network error - check internet connection");
    }

    process.exit(1);
  }
};

module.exports = connectDB;
