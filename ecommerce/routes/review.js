
const express = require("express");
const router = express.Router();

const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

// 1. Create Review
router.post("/", verifyToken, reviewController.createReview);

// 2. Retrieve All Reviews
router.get("/", verifyToken, reviewController.getReviews);

// 3. Update Review
router.put("/:id", verifyToken, reviewController.updateReview);

// 4. Delete Review
router.delete("/:id", verifyToken, reviewController.deleteReview);

module.exports = router;
