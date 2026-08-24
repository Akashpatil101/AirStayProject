require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
try {
    const dns = require("node:dns");
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (e) {
    console.log("DNS setServers warning:", e.message);
}

const MONGO_URL = process.env.MONGO_URI || "mongodb+srv://akashpatilrvd10_db_user:Akashmangodb10@cluster0.6ecfuzi.mongodb.net/wanderlust?retryWrites=true&w=majority";

main().then(async () => {
    console.log("connected to DB");
    await initDB();
    mongoose.connection.close();
}).catch(err => {
    console.log(err);
});

async function main() {
    await mongoose.connect(MONGO_URL);
}

const initDB = async () => {
  await Listing.deleteMany({});

  let ownerUser = await User.findOne({});
  if (!ownerUser) {
    ownerUser = new User({ email: "admin@airstay.com", username: "admin" });
    await User.register(ownerUser, "admin123");
    console.log("Default owner user created:", ownerUser.username);
  }

  initData.data = initData.data.map((obj) => ({
    ...obj,
    Owner: ownerUser._id,
  }));

  await Listing.insertMany(initData.data);
  console.log("data was initialized successfully");
};