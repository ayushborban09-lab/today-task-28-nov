const express = require('express');
const authMiddleware = require('../middlewares/aurh.middlewares');
const roleMiddleware = require('../middlewares/role.middleware');
const { createProduct, productController } = require('../controller/product.controller');

const router = express.Router();

router.post("/create-product", authMiddleware, roleMiddleware, createProduct);

router.get("/all-products", productController);

module.exports = router;