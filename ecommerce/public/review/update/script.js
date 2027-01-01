
let selectedReviewId = null;

// Initialize the update page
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
    .getElementById("reviewForm")
    .addEventListener("submit", updateReview);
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

    // Find the selected review from the member's reviews
    const review = data.reviews.find(
      (item) => String(item.reviewId) === String(selectedReviewId)
    );

    if (!review) {
      showMessage("Review not found or access denied.", "error");
      return;
    }

    // Populate the existing review information
    document.getElementById("productName").value =
      review.productName;

    document.getElementById("rating").value =
      review.rating;

    document.getElementById("reviewText").value =
      review.reviewText;

    document.getElementById("submitButton").disabled = false;

  } catch (err) {
    console.error(err);

    showMessage(
      "Failed to load review. Please try again.",
      "error"
    );
  }
}

// 2. Update the review
async function updateReview(event) {
  event.preventDefault();

  const token = localStorage.getItem("token");

  if (!token) {
    logout();
    return;
  }

  const rating = Number(
    document.getElementById("rating").value
  );

  const reviewText =
    document.getElementById("reviewText").value.trim();

  const submitButton =
    document.getElementById("submitButton");

  submitButton.disabled = true;
  submitButton.textContent = "Updating...";

  try {
    const res = await fetch(
      `/api/review/${encodeURIComponent(selectedReviewId)}`,
      {
        method: "PUT",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },

        body: JSON.stringify({
          rating,
          reviewText
        })
      }
    );

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    const data = await res.json();

    if (res.ok && data.success) {
      showMessage(
        data.message || "Review updated successfully.",
        "success"
      );

      localStorage.removeItem("selectedReviewId");
      localStorage.removeItem("selectedReview");

      setTimeout(() => {
        window.location.href = "/review/retrieve/all";
      }, 1500);

    } else {
      showMessage(
        data.message || "Failed to update review.",
        "error"
      );

      submitButton.disabled = false;
      submitButton.textContent = "Update Review";
    }

  } catch (err) {
    console.error(err);

    showMessage(
      "Unable to update review. Please try again.",
      "error"
    );

    submitButton.disabled = false;
    submitButton.textContent = "Update Review";
  }
}

// 3. Display success or error messages
function showMessage(message, type) {
  const messageElement = document.getElementById("message");

  messageElement.textContent = message;
  messageElement.className = `message ${type}`;
}

// 4. Logout
function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
