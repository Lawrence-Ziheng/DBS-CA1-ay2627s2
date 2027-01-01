
const { query } = require("../config/database");

// Create a comment or reply
const createComment = async (
    memberId,
    reviewId,
    commentText,
    parentCommentId = null
) => {
    const result = await query(
        `SELECT public.create_comment(
            $1, $2, $3, $4
        ) AS comment_id`,
        [
            memberId,
            reviewId,
            commentText,
            parentCommentId
        ]
    );

    return result.rows[0];
};

// Retrieve all comments for a review
const getComments = async (reviewId) => {
    const result = await query(
        `SELECT * FROM public.get_comments($1)`,
        [reviewId]
    );

    return result.rows;
};

// Delete a comment
const deleteComment = async (memberId, commentId) => {
    const result = await query(
        `SELECT public.delete_comment(
            $1, $2
        ) AS comment_id`,
        [memberId, commentId]
    );

    return result.rows[0];
};

module.exports = {
    createComment,
    getComments,
    deleteComment
};
