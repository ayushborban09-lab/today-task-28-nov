const express = require('express');
const authRouter = require("./routes/auth.routes");
const cookieParser = require('cookie-parser')
const productRouter = require('./routes/product.route');

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRouter);
app.use("/api/products", productRouter)


module.exports = app;