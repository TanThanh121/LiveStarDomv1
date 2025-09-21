require("dotenv").config();
const mongoose = require("mongoose");

console.log("Testing MongoDB Atlas connection...");
console.log(
  "URI:",
  process.env.MONGODB_URI.replace(/:\/\/[^:]+:[^@]+@/, "://***:***@")
);

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ MongoDB Atlas connected successfully!");
    console.log("Database name:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ Connection failed:", err.message);

    if (err.message.includes("authentication failed")) {
      console.log("🔑 Check username/password in Atlas");
    }
    if (err.message.includes("IP not whitelisted")) {
      console.log("🌐 Add your IP to Network Access in Atlas");
    }

    process.exit(1);
  });
