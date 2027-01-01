
let selectedReviewId = null;

// Initialize the delete page
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";

  document.getElementById("navUsername").textContent = username;

  selectedReviewId = localStorage.getItem("selectedReviewId");

  if (!selectedReviewId) {
    showMessage("No review selected.", "error");
    return;
  }

  loadReview();

  document
    .getElementById("deleteButton")
    .addEventListener("click", deleteReview);
});

// 1. Load the selected review
async function loadReview() {
  const token = localStorage.getItem("token");

  try {
    const res = await fetch("/api/review", {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    const data = await res.json();

    if (!res.ok || !data.success) {
      showMessage(
        data.message || "Failed to load review.",
        "error"
      );
      return;
    }

    // Find the selected review
    const review = data.reviews.find(
      (item) => String(item.reviewId) === String(selectedReviewId)
    );

    if (!review) {
      showMessage("Review not found or access denied.", "error");
      return;
    }

    // Display product name
    document.getElementById("productName").textContent =
      review.productName;

    // Display rating
    const rating = Math.max(
      0,
      Math.min(5, Math.trunc(Number(review.rating) || 0))
    );

    document.getElementById("reviewRating").textContent =
      "★".repeat(rating) + "☆".repeat(5 - rating);

    // Display review text
    document.getElementById("reviewText").textContent =
      review.reviewText;

    // Display review date
    document.getElementById("reviewDate").textContent =
      `Last updated: ${formatDate(review.updatedAt)}`;

    // Enable the delete button
    document.getElementById("deleteButton").disabled = false;

  } catch (err) {
    console.error(err);

    showMessage(
      "Failed to load review. Please try again.",
      "error"
    );
  }
}

// 2. Delete review
async function deleteReview() {
  const token = localStorage.getItem("token");

  if (!token) {
    logout();
    return;
  }

  if (!selectedReviewId) {
    showMessage("No review selected.", "error");
    return;
  }

  const deleteButton =
    document.getElementById("deleteButton");

  deleteButton.disabled = true;
  deleteButton.textContent = "Deleting...";

  try {
    const res = await fetch(
      `/api/review/${encodeURIComponent(selectedReviewId)}`,
      {
        method: "DELETE",

        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    const data = await res.json();

    if (res.ok && data.success) {
      showMessage(
        data.message || "Review deleted successfully.",
        "success"
      );

      localStorage.removeItem("selectedReviewId");
      localStorage.removeItem("selectedReview");

      deleteButton.textContent = "Deleted";

      setTimeout(() => {
        window.location.href = "/review/retrieve/all";
      }, 1500);

    } else {
      showMessage(
        data.message || "Failed to delete review.",
        "error"
      );

      deleteButton.disabled = false;
      deleteButton.textContent = "Confirm Delete";
    }

  } catch (err) {
    console.error(err);

    showMessage(
      "Unable to delete review. Please try again.",
      "error"
    );

    deleteButton.disabled = false;
    deleteButton.textContent = "Confirm Delete";
  }
}

// 3. Format date
function formatDate(value) {
  if (!value) {
    return "N/A";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }

  return date.toLocaleString("en-SG");
}

// 4. Display messages
function showMessage(message, type) {
  const messageElement = document.getElementById("message");

  messageElement.textContent = message;
  messageElement.className = `message ${type}`;
}

// 5. Logout
function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
