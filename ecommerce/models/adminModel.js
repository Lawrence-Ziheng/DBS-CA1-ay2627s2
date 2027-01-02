
const { query } = require("../config/database");

// Retrieve aggregated sales order summary
const getSaleOrderSummary = async ({
  gender = null,
  productType = null,
  minAge = null,
  maxAge = null,
  startDate = null,
  endDate = null,
  sortBy = "total_sales"
} = {}) => {

  const sql = `
    SELECT *
    FROM public.get_sale_order_summary(
      $1::VARCHAR,
      $2::VARCHAR,
      $3::INTEGER,
      $4::INTEGER,
      $5::DATE,
      $6::DATE,
      $7::VARCHAR
    )
  `;

  const params = [
    gender,
    productType,
    minAge,
    maxAge,
    startDate,
    endDate,
    sortBy
  ];

  const result = await query(sql, params);

  return result.rows;
};

module.exports = {
  getSaleOrderSummary
};
