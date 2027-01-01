
const commentModel = require("../models/commentModel");

// Handle database errors
const handleError = (res, err) => {
    console.error(err);

    // PostgreSQL custom validation errors
    if (err.code === "P0001") {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    // Invalid input or numeric value
    if (err.code === "22P02" || err.code === "22003") {
        return res.status(400).json({
            success: false,
            message: "Invalid input value."
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
};

// 1. Create Comment
const createComment = async (req, res) => {
    try {
        const memberId = req.user.id;

        const {
            reviewId,
            commentText,
            parentCommentId
        } = req.body;

        const result = await commentModel.createComment(
            memberId,
            reviewId,
            commentText,
            parentCommentId ?? null
        );

        return res.status(201).json({
            success: true,
            message: "Comment created successfully.",
            commentId: result.commentId
        });

    } catch (err) {
        return handleError(res, err);
    }
};

// 2. Retrieve Comments
const getComments = async (req, res) => {
    try {
        const reviewId = req.params.reviewId;

        const comments = await commentModel.getComments(
            reviewId
        );

        return res.status(200).json({
            success: true,
            comments
        });

    } catch (err) {
        return handleError(res, err);
    }
};

// 3. Delete Comment
const deleteComment = async (req, res) => {
    try {
        const memberId = req.user.id;
        const commentId = req.params.id;

        const result = await commentModel.deleteComment(
            memberId,
            commentId
        );

        return res.status(200).json({
            success: true,
            message: "Comment deleted successfully.",
            commentId: result.commentId
        });

    } catch (err) {
        return handleError(res, err);
    }
};

module.exports = {
    createComment,
    getComments,
    deleteComment
};
