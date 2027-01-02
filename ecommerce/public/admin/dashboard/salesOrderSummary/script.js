
let currentSummary = [];
let latestRequestId = 0;

// Initialise dashboard
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Frontend navigation check
  if (!token || Number(role) !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  const username =
    localStorage.getItem("username") || "Admin";

  document.getElementById("navUsername").textContent =
    username;

  // Load all completed sales by default
  loadSummary();
});

// =============================================================
// Retrieve sales order summary from the database
// =============================================================
async function loadSummary() {
  const requestId = ++latestRequestId;
  const token = localStorage.getItem("token");

  const msgEl = document.getElementById("message");
  const searchButton = document.getElementById("searchButton");
  const exportButton = document.getElementById("exportButton");

  const params = new URLSearchParams();

  const filters = {
    startDate: document.getElementById("startDate").value,
    endDate: document.getElementById("endDate").value,
    productType: document.getElementById("productCategory").value,
    gender: document.getElementById("genderFilter").value,
    minAge: document.getElementById("minAge").value,
    maxAge: document.getElementById("maxAge").value,
    sortBy: document.getElementById("sortBy").value
  };

  // Add selected filters to query parameters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "") {
      params.append(key, value);
    }
  });

  msgEl.className = "message hidden";

  currentSummary = [];
  searchButton.disabled = true;
  exportButton.disabled = true;

  showLoadingRows();

  try {
    const res = await fetch(
      `/api/admin/salesOrderSummary?${params.toString()}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await res.json();

    // Ignore outdated responses
    if (requestId !== latestRequestId) {
      return;
    }

    // Handle authentication and authorisation errors
    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    if (!res.ok || !data.success) {
      throw new Error(
        data.message || "Failed to retrieve sales summary."
      );
    }

    if (!Array.isArray(data.summary)) {
      throw new Error("Invalid sales summary response.");
    }

    currentSummary = data.summary;

    renderTable(currentSummary);

    exportButton.disabled = currentSummary.length === 0;

  } catch (err) {
    if (requestId !== latestRequestId) {
      return;
    }

    clearTable();

    showMessage(
      msgEl,
      err.message || "Server error. Please try again.",
      "error"
    );

  } finally {
    if (requestId === latestRequestId) {
      searchButton.disabled = false;
    }
  }
}

// =============================================================
// Render database results
// =============================================================
function renderTable(rows) {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");

  tbody.replaceChildren();

  countEl.textContent =
    `${rows.length} product${rows.length !== 1 ? "s" : ""} found`;

  if (rows.length === 0) {
    showTablePlaceholder(
      "No products match your filter criteria."
    );
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");

    appendCell(tr, row.productId);
    appendCell(tr, row.productName);
    appendCell(tr, row.productType);
    appendCell(tr, row.totalOrders);
    appendCell(tr, row.totalCustomers);
    appendCell(tr, row.totalQuantity);

    appendCell(
      tr,
      formatCurrency(row.totalSales),
      "sales-value"
    );

    appendCell(
      tr,
      formatDate(row.latestOrderDate)
    );

    tbody.appendChild(tr);
  });
}

// Safely create table cells
function appendCell(tr, value, className = "") {
  const td = document.createElement("td");

  td.textContent = value ?? "–";

  if (className) {
    td.className = className;
  }

  tr.appendChild(td);
}

// Format currency for display only
function formatCurrency(value) {
  if (value === null || value === undefined) {
    return "–";
  }

  return new Intl.NumberFormat("en-SG", {
    style: "currency",
    currency: "SGD",
    currencyDisplay: "narrowSymbol"
  }).format(Number(value));
}

// Format date for display only
function formatDate(value) {
  if (!value) {
    return "–";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "–";
  }

  return date.toLocaleDateString("en-SG", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

// =============================================================
// Loading state
// =============================================================
function showLoadingRows() {
  const tbody = document.getElementById("summaryTableBody");

  document.getElementById("resultCount").textContent =
    "Loading...";

  tbody.innerHTML = Array(5).fill(0).map(() => `
    <tr class="loading-row">
      ${Array(8).fill(0).map(() => `
        <td>
          <div class="loading-cell"></div>
        </td>
      `).join("")}
    </tr>
  `).join("");
}

// =============================================================
// Empty table state
// =============================================================
function showTablePlaceholder(message) {
  const tbody = document.getElementById("summaryTableBody");

  tbody.replaceChildren();

  const tr = document.createElement("tr");
  const td = document.createElement("td");

  td.colSpan = 8;
  td.className = "table-placeholder";
  td.textContent = message;

  tr.appendChild(td);
  tbody.appendChild(tr);
}

function clearTable() {
  currentSummary = [];

  document.getElementById("resultCount").textContent =
    "No data loaded";

  document.getElementById("exportButton").disabled = true;

  showTablePlaceholder(
    "Use the filters above and click Search to load data."
  );
}

// =============================================================
// Reset all filters
// =============================================================
function resetFilters() {
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = "";
  document.getElementById("productCategory").value = "";
  document.getElementById("genderFilter").value = "";
  document.getElementById("minAge").value = "";
  document.getElementById("maxAge").value = "";

  document.getElementById("sortBy").value =
    "total_sales";

  loadSummary();
}

// =============================================================
// Export current query results as CSV
// =============================================================
function exportCSV() {
  if (currentSummary.length === 0) {
    showMessage(
      document.getElementById("message"),
      "No data available to export.",
      "error"
    );
    return;
  }

  const headers = [
    "Product ID",
    "Product Name",
    "Category",
    "Total Orders",
    "Total Customers",
    "Total Quantity",
    "Estimated Sales (SGD)",
    "Latest Order Date"
  ];

  const rows = currentSummary.map((row) => [
    row.productId,
    row.productName,
    row.productType,
    row.totalOrders,
    row.totalCustomers,
    row.totalQuantity,
    row.totalSales,
    row.latestOrderDate
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF", csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "sales_order_summary.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Escape CSV values and prevent formula injection
function escapeCSV(value) {
  let text = String(value ?? "");

  if (/^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

// =============================================================
// Display messages
// =============================================================
function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

// =============================================================
// Logout
// =============================================================
function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
