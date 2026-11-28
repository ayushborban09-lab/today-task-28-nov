const productModel = require("../models/product.model");

const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;

    if (!name || !price || !category)
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });

    const product = await productModel.create({
      seller: req.user._id,
      name,
      description,
      price,
      category,
      stock,
    });

    return res.status(201).json({
      success: true,
      message: "product created successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  }
};

const productController = async (req, res) => {
  try {
    const data = await productModel.find();
    return res.status(200).json({
      success: true,
      data,
      message: "Products fetched successFully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "internal server error",
    });
  }
};
module.exports = { createProduct, productController };