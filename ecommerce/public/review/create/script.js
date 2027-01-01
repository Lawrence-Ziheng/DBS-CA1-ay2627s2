
// Initialize the review page
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  loadProducts();

  document
    .getElementById("reviewForm")
    .addEventListener("submit", createReview);
});

// 1. Load products
async function loadProducts() {
  const token = localStorage.getItem("token");
  const productSelect = document.getElementById("productId");

  try {
    const res = await fetch("/api/product/retrieve/all", {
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
      showMessage(data.message || "Failed to load products.", "error");
      return;
    }

    productSelect.innerHTML =
      '<option value="">Select a product</option>';

    data.products.forEach((product) => {
      const option = document.createElement("option");

      option.value = product.id;
      option.textContent = product.name;

      productSelect.appendChild(option);
    });

    // Automatically select the product chosen on the product page
    const selectedProductId =
      localStorage.getItem("selectedProductId");

    if (selectedProductId) {
      productSelect.value = selectedProductId;
    }

  } catch (err) {
    console.error(err);
    showMessage("Failed to load products. Please try again.", "error");
  }
}

// 2. Create review
async function createReview(event) {
  event.preventDefault();

  const token = localStorage.getItem("token");

  if (!token) {
    logout();
    return;
  }

  const productId = Number(
    document.getElementById("productId").value
  );

  const rating = Number(
    document.getElementById("rating").value
  );

  const reviewText =
    document.getElementById("reviewText").value.trim();

  const submitButton =
    document.querySelector("#reviewForm button[type='submit']");

  submitButton.disabled = true;
  submitButton.textContent = "Submitting...";

  try {
    const res = await fetch("/api/review", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },

      body: JSON.stringify({
        productId,
        rating,
        reviewText
      })
    });

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    const data = await res.json();

    if (res.ok && data.success) {
      showMessage(
        data.message || "Review created successfully.",
        "success"
      );

      document.getElementById("reviewForm").reset();

      localStorage.removeItem("selectedProductId");
      localStorage.removeItem("selectedProductName");

      setTimeout(() => {
        window.location.href = "/review/retrieve/all";
      }, 1500);

    } else {
      showMessage(
        data.message || "Failed to create review.",
        "error"
      );

      submitButton.disabled = false;
      submitButton.textContent = "Submit Review";
    }

  } catch (err) {
    console.error(err);

    showMessage(
      "Unable to submit review. Please try again.",
      "error"
    );

    submitButton.disabled = false;
    submitButton.textContent = "Submit Review";
  }
}

// 3. Display success or error message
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
