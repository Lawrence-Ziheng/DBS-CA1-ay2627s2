
let allProducts = [];
let currentProductId = null;
let currentMemberId = null;
let detailRequestId = 0;

// =============================================================
// Initialization
// =============================================================

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";

  document.getElementById("navUsername").textContent = username;

  loadProducts();
});

// =============================================================
// API Request Helper
// =============================================================

async function apiRequest(url, method = "GET", body = null) {
  const token = localStorage.getItem("token");

  if (!token) {
    logout();
    throw new Error("Please log in again.");
  }

  const options = {
    method,
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  if (body !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);

  if (res.status === 401 || res.status === 403) {
    logout();
    throw new Error("Session expired. Please log in again.");
  }

  const data = await res.json();

  if (!res.ok || !data.success) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

// =============================================================
// DOM Helper
// =============================================================

function createElement(tag, className = "", text = "") {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  element.textContent = text;

  return element;
}

// =============================================================
// Load All Products
// =============================================================

async function loadProducts() {
  try {
    const data = await apiRequest(
      "/api/product/retrieve/all"
    );

    allProducts = data.products;

    renderProducts(allProducts);

  } catch (err) {
    showError(err.message);
  }
}

// =============================================================
// Render Product Cards
// =============================================================

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  grid.replaceChildren();

  countEl.textContent =
    `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    const empty = createElement("div", "no-results");

    empty.append(
      createElement("div", "no-results-icon", "🔍"),
      createElement("h3", "", "No products found"),
      createElement("p", "", "Try adjusting your search or filter.")
    );

    grid.appendChild(empty);
    return;
  }

  products.forEach((p) => {
    const stock = Number(p.stockQuantity);

    const stockClass =
      stock === 0 ? "out" : stock < 20 ? "low" : "";

    const stockLabel =
      stock === 0 ? "Out of Stock" : `${stock} in stock`;

    const card = createElement("div", "product-card");

    // Product image
    const imageWrapper = createElement(
      "div",
      "product-image-wrapper"
    );

    imageWrapper.append(
      createElement("div", "product-image-placeholder", "🍶"),
      createElement(
        "span",
        "product-type-badge",
        p.productType || "Bottle"
      )
    );

    // Product body
    const body = createElement("div", "product-body");

    body.append(
      createElement("div", "product-name", p.name),
      createElement(
        "div",
        "product-description",
        p.description || "No description available."
      ),
      createElement(
        "div",
        "product-country",
        `🌏 Made in ${p.country || "N/A"}`
      )
    );

    // Price and stock
    const meta = createElement("div", "product-meta");

    meta.append(
      createElement(
        "span",
        "product-price",
        `S$${Number(p.unitPrice).toFixed(2)}`
      ),
      createElement(
        "span",
        `product-stock ${stockClass}`,
        stockLabel
      )
    );

    body.appendChild(meta);

    // View Reviews button
    const viewButton = createElement(
      "button",
      "btn-view-reviews",
      "💬 View Reviews"
    );

    viewButton.type = "button";

    viewButton.addEventListener("click", () => {
      showProductDetails(p.id);
    });

    // Write Review button
    const reviewButton = createElement(
      "button",
      "btn-review",
      "✍️ Write a Review"
    );

    reviewButton.type = "button";

    reviewButton.addEventListener("click", () => {
      goToReview(p.id, p.name);
    });

    body.append(viewButton, reviewButton);
    card.append(imageWrapper, body);
    grid.appendChild(card);
  });
}

// =============================================================
// Search, Filter and Sort
// =============================================================

function filterProducts() {
  const search = document
    .getElementById("searchInput")
    .value.toLowerCase();

  const category =
    document.getElementById("categoryFilter").value;

  const sort =
    document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description &&
        p.description.toLowerCase().includes(search));

    const matchCategory =
      !category || p.productType === category;

    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") {
    filtered.sort(
      (a, b) => Number(a.unitPrice) - Number(b.unitPrice)
    );

  } else if (sort === "price-desc") {
    filtered.sort(
      (a, b) => Number(b.unitPrice) - Number(a.unitPrice)
    );

  } else if (sort === "name-asc") {
    filtered.sort(
      (a, b) => a.name.localeCompare(b.name)
    );
  }

  renderProducts(filtered);
}

// =============================================================
// Show Product Details
// =============================================================

async function showProductDetails(productId) {
  const requestId = ++detailRequestId;

  currentProductId = productId;

  document.querySelector(".filter-bar")
    .classList.add("hidden");

  document.querySelector(".stats-bar")
    .classList.add("hidden");

  document.getElementById("productGrid")
    .classList.add("hidden");

  document.getElementById("productDetail")
    .classList.remove("hidden");

  document.getElementById("detailMessage")
    .className = "message hidden";

  document.getElementById("detailProductName")
    .textContent = "Loading product...";

  document.getElementById("detailProductDescription")
    .textContent = "";

  document.getElementById("detailProductPrice")
    .textContent = "";

  document.getElementById("detailReviewCount")
    .textContent = "";

  document.getElementById("detailReviews")
    .replaceChildren();

  const writeButton =
    document.getElementById("detailReviewButton");

  writeButton.disabled = true;

  window.scrollTo(0, 0);

  try {
    const data = await apiRequest(
      `/api/product/retrieve/${encodeURIComponent(productId)}`
    );

    if (requestId !== detailRequestId) return;

    currentMemberId = Number(data.currentMemberId);

    const product = data.product;

    document.getElementById("detailProductName")
      .textContent = product.name;

    document.getElementById("detailProductDescription")
      .textContent =
        product.description || "No description available.";

    document.getElementById("detailProductPrice")
      .textContent =
        `S$${Number(product.unitPrice).toFixed(2)}`;

    writeButton.onclick = () => {
      goToReview(product.id, product.name);
    };

    writeButton.disabled = false;

    await renderReviews(data.reviews, requestId);

  } catch (err) {
    if (requestId === detailRequestId) {
      showDetailMessage(err.message, "error");
    }
  }
}

// =============================================================
// Render Reviews
// =============================================================

async function renderReviews(reviews, requestId) {
  const container =
    document.getElementById("detailReviews");

  container.replaceChildren();

  document.getElementById("detailReviewCount")
    .textContent =
      `${reviews.length} review${reviews.length !== 1 ? "s" : ""}`;

  if (reviews.length === 0) {
    container.appendChild(
      createElement(
        "div",
        "empty-reviews",
        "No reviews yet. Be the first to write a review."
      )
    );

    return;
  }

  for (const review of reviews) {
    if (requestId !== detailRequestId) return;

    const reviewCard = createElement(
      "article",
      "detail-review-card"
    );

    const isReviewAuthor =
      Number(review.memberId) === currentMemberId;

    const rating = Math.max(
      0,
      Math.min(5, Math.trunc(Number(review.rating) || 0))
    );

    // Review author and rating
    const header = createElement("div", "review-header");

    header.append(
      createElement(
        "strong",
        "",
        review.memberUsername || "Member"
      ),
      createElement(
        "span",
        "detail-rating",
        "★".repeat(rating) + "☆".repeat(5 - rating)
      )
    );

    reviewCard.append(
      header,
      createElement(
        "p",
        "detail-review-text",
        review.reviewText
      ),
      createElement(
        "p",
        "detail-date",
        `Last updated: ${formatDate(review.updatedAt)}`
      )
    );

    // Comments section
    const commentsSection = createElement(
      "div",
      "comments-section"
    );

    commentsSection.appendChild(
      createElement("h3", "", "Comments")
    );

    const commentsContainer = createElement(
      "div",
      "comments-container"
    );

    commentsContainer.appendChild(
      createElement("p", "detail-date", "Loading comments...")
    );

    commentsSection.appendChild(commentsContainer);

    // Other members can post top-level comments
    if (!isReviewAuthor) {
      commentsSection.appendChild(
        buildCommentForm(review.id)
      );
    }

    reviewCard.appendChild(commentsSection);
    container.appendChild(reviewCard);

    // Load comments for this review
    await loadComments(
      review.id,
      review.memberId,
      commentsContainer,
      requestId
    );
  }
}

// =============================================================
// Retrieve Comments
// =============================================================

async function loadComments(
  reviewId,
  reviewAuthorId,
  container,
  requestId
) {
  try {
    const data = await apiRequest(
      `/api/comment/${encodeURIComponent(reviewId)}`
    );

    if (requestId !== detailRequestId) return;

    renderComments(
      data.comments,
      reviewId,
      reviewAuthorId,
      container
    );

  } catch (err) {
    if (requestId !== detailRequestId) return;

    container.replaceChildren(
      createElement("p", "message error", err.message)
    );
  }
}

// =============================================================
// Render Nested Comments
// =============================================================

function renderComments(
  comments,
  reviewId,
  reviewAuthorId,
  container
) {
  container.replaceChildren();

  if (comments.length === 0) {
    container.appendChild(
      createElement("p", "empty-comments", "No comments yet.")
    );

    return;
  }

  // Group comments by parent comment ID
  const childrenByParent = new Map();

  comments.forEach((comment) => {
    const parentKey =
      comment.parentCommentId == null
        ? "root"
        : String(comment.parentCommentId);

    if (!childrenByParent.has(parentKey)) {
      childrenByParent.set(parentKey, []);
    }

    childrenByParent.get(parentKey).push(comment);
  });

  // Recursive rendering
  function renderBranch(parentKey, target, visited = new Set()) {
    const children = childrenByParent.get(parentKey) || [];

    children.forEach((comment) => {
      const commentKey = String(comment.commentId);

      if (visited.has(commentKey)) return;

      const nextVisited = new Set(visited);
      nextVisited.add(commentKey);

      const commentCard = createElement(
        "div",
        "comment-card"
      );

      const isDeleted = comment.isDeleted === true;

      const isOwnComment =
        Number(comment.memberId) === currentMemberId;

      const isReviewAuthor =
        Number(reviewAuthorId) === currentMemberId;

      // Comment header
      const header = createElement("div", "comment-header");

      header.appendChild(
        createElement(
          "strong",
          "",
          isDeleted ? "Deleted comment" : comment.username
        )
      );

      if (
        !isDeleted &&
        Number(comment.memberId) === Number(reviewAuthorId)
      ) {
        header.appendChild(
          createElement(
            "span",
            "author-badge",
            "Review Author"
          )
        );
      }

      commentCard.append(
        header,
        createElement(
          "p",
          isDeleted ? "deleted-comment" : "comment-text",
          isDeleted ? "[Deleted comment]" : comment.commentText
        ),
        createElement(
          "p",
          "detail-date",
          formatDate(comment.createdAt)
        )
      );

      // Comment action buttons
      const actions = createElement("div", "comment-actions");

      // Review author can reply to other members
      if (!isDeleted && isReviewAuthor && !isOwnComment) {
        const replyButton = createElement(
          "button",
          "btn-reply",
          "Reply"
        );

        replyButton.type = "button";

        replyButton.addEventListener("click", () => {
          const existingForm =
            commentCard.querySelector(":scope > .reply-form");

          if (existingForm) {
            existingForm.remove();
            return;
          }

          const form = buildCommentForm(
            reviewId,
            comment.commentId
          );

          commentCard.appendChild(form);
          form.querySelector("textarea").focus();
        });

        actions.appendChild(replyButton);
      }

      // Members can delete their own comments
      if (!isDeleted && isOwnComment) {
        const deleteButton = createElement(
          "button",
          "btn-delete-comment",
          "Delete"
        );

        deleteButton.type = "button";

        deleteButton.addEventListener("click", () => {
          deleteComment(comment.commentId, deleteButton);
        });

        actions.appendChild(deleteButton);
      }

      commentCard.appendChild(actions);
      target.appendChild(commentCard);

      // Display nested replies
      if (childrenByParent.has(commentKey)) {
        const replies = createElement("div", "nested-replies");

        commentCard.appendChild(replies);

        renderBranch(commentKey, replies, nextVisited);
      }
    });
  }

  renderBranch("root", container);
}

// =============================================================
// Build Comment or Reply Form
// =============================================================

function buildCommentForm(reviewId, parentCommentId = null) {
  const isReply = parentCommentId !== null;

  const form = createElement(
    "form",
    isReply ? "comment-form reply-form" : "comment-form"
  );

  const textarea = document.createElement("textarea");

  textarea.placeholder =
    isReply ? "Write a reply..." : "Write a comment...";

  textarea.setAttribute(
    "aria-label",
    isReply ? "Your reply" : "Your comment"
  );

  textarea.required = true;
  textarea.rows = 3;

  const button = createElement(
    "button",
    "btn-post-comment",
    isReply ? "Post Reply" : "Post Comment"
  );

  button.type = "submit";

  form.append(textarea, button);

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    createComment(
      reviewId,
      textarea.value,
      parentCommentId,
      button
    );
  });

  return form;
}

// =============================================================
// Create Comment or Reply
// =============================================================

async function createComment(
  reviewId,
  commentText,
  parentCommentId = null,
  button
) {
  const productId = currentProductId;
  const requestId = detailRequestId;

  button.disabled = true;

  try {
    const data = await apiRequest(
      "/api/comment",
      "POST",
      {
        reviewId,
        commentText: commentText.trim(),
        parentCommentId
      }
    );

    if (requestId !== detailRequestId) return;

    await showProductDetails(productId);

    if (currentProductId === productId) {
      showDetailMessage(
        data.message || "Comment created successfully.",
        "success"
      );
    }

  } catch (err) {
    if (requestId === detailRequestId) {
      showDetailMessage(err.message, "error");
    }

  } finally {
    button.disabled = false;
  }
}

// =============================================================
// Delete Comment
// =============================================================

async function deleteComment(commentId, button) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this comment?"
  );

  if (!confirmed) return;

  const productId = currentProductId;
  const requestId = detailRequestId;

  button.disabled = true;

  try {
    const data = await apiRequest(
      `/api/comment/${encodeURIComponent(commentId)}`,
      "DELETE"
    );

    if (requestId !== detailRequestId) return;

    await showProductDetails(productId);

    if (currentProductId === productId) {
      showDetailMessage(
        data.message || "Comment deleted successfully.",
        "success"
      );
    }

  } catch (err) {
    if (requestId === detailRequestId) {
      showDetailMessage(err.message, "error");
    }

  } finally {
    button.disabled = false;
  }
}

// =============================================================
// Return to Product List
// =============================================================

function backToProducts() {
  detailRequestId++;

  currentProductId = null;
  currentMemberId = null;

  document.getElementById("productDetail")
    .classList.add("hidden");

  document.querySelector(".filter-bar")
    .classList.remove("hidden");

  document.querySelector(".stats-bar")
    .classList.remove("hidden");

  document.getElementById("productGrid")
    .classList.remove("hidden");

  window.scrollTo(0, 0);
}

// =============================================================
// Write Review
// =============================================================

function goToReview(productId, productName) {
  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", productName);

  window.location.href = "/review/create";
}

// =============================================================
// Format Date
// =============================================================

function formatDate(value) {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }

  return date.toLocaleString("en-SG");
}

// =============================================================
// Display Messages
// =============================================================

function showDetailMessage(message, type) {
  const element =
    document.getElementById("detailMessage");

  element.textContent = message;
  element.className = `message ${type}`;

  element.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}

function showError(message) {
  const element = document.getElementById("message");

  element.textContent = message;
  element.className = "message error";
}

// =============================================================
// Logout
// =============================================================

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
