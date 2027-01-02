
const adminModel = require("../models/adminModel");

// Retrieve sales order summary
const getSaleOrderSummary = async (req, res) => {
  try {
    const {
      gender,
      productType,
      minAge,
      maxAge,
      startDate,
      endDate,
      sortBy
    } = req.query;

    const summary = await adminModel.getSaleOrderSummary({
      gender: gender || null,
      productType: productType || null,
      minAge: minAge || null,
      maxAge: maxAge || null,
      startDate: startDate || null,
      endDate: endDate || null,
      sortBy: sortBy || "total_sales"
    });

    res.status(200).json({
      success: true,
      summary
    });

  } catch (err) {
    console.error(err);

    // Database validation errors
    if (err.code === "P0001") {
      return res.status(400).json({
        success: false,
        message: err.message
      });
    }

    // Invalid input values
    if (
      err.code === "22P02" ||
      err.code === "22003" ||
      err.code === "22007" ||
      err.code === "22008"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid filter value."
      });
    }

    // Unexpected server errors
    res.status(500).json({
      success: false,
      message: "Failed to retrieve sales order summary."
    });
  }
};

module.exports = {
  getSaleOrderSummary
};
