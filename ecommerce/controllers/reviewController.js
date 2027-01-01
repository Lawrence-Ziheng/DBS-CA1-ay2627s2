
const reviewModel = require("../models/reviewModel");

// Handle database errors
const handleError = (res, err) => {
  console.error(err);

  if (err.code === "P0001") {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (err.code === "22P02" || err.code === "22003") {
    return res.status(400).json({
      success: false,
      message: "Invalid input value."
    });
  }

  return res.status(500).json({
    success: false,
    message: "Server error."
  });
};

// 1. Create Review
const createReview = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { productId, rating, reviewText } = req.body;

    const result = await reviewModel.createReview(
      memberId,
      productId,
      rating,
      reviewText
    );

    res.status(201).json({
      success: true,
      message: "Review created successfully.",
      reviewId: result.reviewId
    });

  } catch (err) {
    handleError(res, err);
  }
};

// 2. Retrieve All Reviews
const getReviews = async (req, res) => {
  try {
    const memberId = req.user.id;

    const reviews = await reviewModel.getReviews(memberId);

    res.json({
      success: true,
      reviews
    });

  } catch (err) {
    handleError(res, err);
  }
};

// 3. Update Review
const updateReview = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { id } = req.params;
    const { rating, reviewText } = req.body;

    const result = await reviewModel.updateReview(
      memberId,
      id,
      rating,
      reviewText
    );

    res.json({
      success: true,
      message: "Review updated successfully.",
      reviewId: result.reviewId
    });

  } catch (err) {
    handleError(res, err);
  }
};

// 4. Delete Review
const deleteReview = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { id } = req.params;

    const result = await reviewModel.deleteReview(
      memberId,
      id
    );

    res.json({
      success: true,
      message: "Review deleted successfully.",
      reviewId: result.reviewId
    });

  } catch (err) {
    handleError(res, err);
  }
};

module.exports = {
  createReview,
  getReviews,
  updateReview,
  deleteReview
};
