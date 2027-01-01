
const productModel = require("../models/productModel");

// Retrieve all products
const getAllProducts = async (req, res) => {
  try {
    const products = await productModel.getAllProducts();

    res.json({
      success: true,
      products
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      message: "Server error."
    });
  }
};

// Retrieve a product and its reviews
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const currentMemberId = req.user.id;

    const data = await productModel.getProductWithReviews(id);

    if (!data.product) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    res.json({
      success: true,
      currentMemberId,
      ...data
    });

  } catch (err) {
    console.error(err);

    if (err.code === "22P02" || err.code === "22003") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID."
      });
    }

    res.status(500).json({
      success: false,
      message: "Server error."
    });
  }
};

module.exports = {
  getAllProducts,
  getProductById
};
