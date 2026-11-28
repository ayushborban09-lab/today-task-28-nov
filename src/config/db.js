const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGO_URI || "mongodb://0.0.0.0/ecommerce";
  const conn = await mongoose.connect(uri);
  console.log("MongoDB connected");
};

module.exports = connectDB;
