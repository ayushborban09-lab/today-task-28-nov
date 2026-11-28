require('dotenv').config();

const app = require('./src/app');
const connectDB = require("./src/config/db");
const cacheInstace = require('./src/config/redis');

connectDB();

cacheInstace.on("connect", ()=>{
    console.log("server is connected to redis");
});

cacheInstace.on("error", (err)=>{
    console.log("Error in redis", err);
});

app.listen(3000, ()=>{
    console.log("App is running on port 3000");
});