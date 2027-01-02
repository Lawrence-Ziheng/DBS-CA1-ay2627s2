
const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");

const {
  verifyToken,
  verifyAdmin
} = require("../middleware/auth");

// Retrieve sales order summary
router.get(
  "/salesOrderSummary",
  verifyToken,
  verifyAdmin,
  adminController.getSaleOrderSummary
);

module.exports = router;
