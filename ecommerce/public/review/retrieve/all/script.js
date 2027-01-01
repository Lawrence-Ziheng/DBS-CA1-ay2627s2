
// Initialize the page
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";

  document.getElementById("navUsername").textContent = username;

  loadReviews();
});

// 1. Retrieve all reviews belonging to the current member
async function loadReviews() {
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

    if (res.ok && data.success) {
      renderReviews(data.reviews);
    } else {
      showMessage(
        data.message || "Failed to retrieve reviews.",
        "error"
      );
    }

  } catch (err) {
    console.error(err);

    showMessage(
      "Failed to load reviews. Please try again.",
      "error"
    );
  }
}

// 2. Display reviews
function renderReviews(reviews) {
  const reviewList = document.getElementById("reviewList");
  const reviewCount = document.getElementById("reviewCount");

  reviewList.replaceChildren();

  reviewCount.textContent =
    `Showing ${reviews.length} review${reviews.length !== 1 ? "s" : ""}`;

  // Empty state
  if (reviews.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";

    const heading = document.createElement("h3");
    heading.textContent = "No reviews yet";

    const description = document.createElement("p");
    description.textContent =
      "You have not written any product reviews.";

    emptyState.append(heading, description);
    reviewList.appendChild(emptyState);

    return;
  }

  // Create a card for each review
  reviews.forEach((review) => {
    const card = document.createElement("div");
    card.className = "review-card";

    // Product name
    const product = document.createElement("div");
    product.className = "review-product";
    product.textContent = review.productName;

    // Rating
    const rating = document.createElement("div");
    rating.className = "review-rating";

    const ratingValue = Math.max(
      0,
      Math.min(5, Math.trunc(Number(review.rating) || 0))
    );

    rating.textContent =
      "★".repeat(ratingValue) +
      "☆".repeat(5 - ratingValue);

    // Review text
    const text = document.createElement("div");
    text.className = "review-text";
    text.textContent = review.reviewText;

    // Review date
    const date = document.createElement("div");
    date.className = "review-date";

    date.textContent =
      `Last updated: ${formatDate(review.updatedAt)}`;

    // Action buttons
    const actions = document.createElement("div");
    actions.className = "review-actions";

    const editButton = document.createElement("button");
    editButton.className = "btn-edit";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      goToUpdate(review);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "btn-delete";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      goToDelete(review);
    });

    actions.append(editButton, deleteButton);

    card.append(product, rating, text, date, actions);

    reviewList.appendChild(card);
  });
}

// 3. Navigate to update page
function goToUpdate(review) {
  localStorage.setItem(
    "selectedReviewId",
    review.reviewId
  );

  localStorage.setItem(
    "selectedReview",
    JSON.stringify(review)
  );

  window.location.href = "/review/update";
}

// 4. Navigate to delete page
function goToDelete(review) {
  localStorage.setItem(
    "selectedReviewId",
    review.reviewId
  );

  localStorage.setItem(
    "selectedReview",
    JSON.stringify(review)
  );

  window.location.href = "/review/delete";
}

// 5. Format review date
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

// 6. Display messages
function showMessage(message, type) {
  const messageElement = document.getElementById("message");

  messageElement.textContent = message;
  messageElement.className = `message ${type}`;

  if (type === "error") {
    document.getElementById("reviewList").replaceChildren();
    document.getElementById("reviewCount").textContent =
      "Unable to load reviews";
  }
}

// 7. Logout
function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
