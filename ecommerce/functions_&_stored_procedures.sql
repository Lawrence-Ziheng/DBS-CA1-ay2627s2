-- Review Management
-- 1. Create Review

CREATE OR REPLACE FUNCTION public.create_review(
    p_member_id INTEGER,
    p_product_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id INTEGER;
BEGIN

    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate product
    IF NOT EXISTS (
        SELECT 1
        FROM public.product
        WHERE id = p_product_id
    ) THEN
        RAISE EXCEPTION 'Product does not exist.';
    END IF;

    -- 3. Validate rating
    IF p_rating IS NULL
       OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    -- 4. Validate review text
    IF p_review_text IS NULL
       OR p_review_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION 'Review text cannot be empty.';
    END IF;

    -- 5. Validate completed purchase
    IF NOT EXISTS (
        SELECT 1
        FROM public.sale_order AS so
        JOIN public.sale_order_item AS soi
            ON so.id = soi.sale_order_id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION
            'You can only review products from completed orders.';
    END IF;

    -- 6. Prevent duplicate reviews
    IF EXISTS (
        SELECT 1
        FROM public.review
        WHERE member_id = p_member_id
          AND product_id = p_product_id
    ) THEN
        RAISE EXCEPTION
            'You have already reviewed this product.';
    END IF;

    -- 7. Insert new review
    INSERT INTO public.review (
        member_id,
        product_id,
        rating,
        review_text,
        created_at,
        updated_at
    )
    VALUES (
        p_member_id,
        p_product_id,
        p_rating,
        p_review_text,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
    RETURNING id INTO v_review_id;

    RETURN v_review_id;

EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION
            'You have already reviewed this product.';
END;
$$;

-- 2. Retrieve Reviews

CREATE OR REPLACE FUNCTION public.get_reviews(
    p_member_id INTEGER
)
RETURNS TABLE (
    review_id INTEGER,
    product_id INTEGER,
    product_name VARCHAR,
    image_url VARCHAR,
    rating INTEGER,
    review_text TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
)
LANGUAGE plpgsql
AS $$
BEGIN

    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member AS m
        WHERE m.id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Retrieve all reviews of the member
    RETURN QUERY
    SELECT
        r.id,
        r.product_id,
        p.name,
        p.image_url,
        r.rating,
        r.review_text,
        r.created_at::TIMESTAMP,
        r.updated_at::TIMESTAMP
    FROM public.review AS r
    JOIN public.product AS p
        ON r.product_id = p.id
    WHERE r.member_id = p_member_id
    ORDER BY r.created_at DESC, r.id DESC;

END;
$$;

-- 3. Update Review

CREATE OR REPLACE FUNCTION public.update_review(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id INTEGER;
BEGIN

    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate review
    IF NOT EXISTS (
        SELECT 1
        FROM public.review
        WHERE id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 3. Validate ownership
    IF NOT EXISTS (
        SELECT 1
        FROM public.review
        WHERE id = p_review_id
          AND member_id = p_member_id
    ) THEN
        RAISE EXCEPTION
            'You can only update your own reviews.';
    END IF;

    -- 4. Validate rating
    IF p_rating IS NULL
       OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION
            'Rating must be between 1 and 5.';
    END IF;

    -- 5. Validate review text
    IF p_review_text IS NULL
       OR p_review_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION
            'Review text cannot be empty.';
    END IF;

    -- 6. Update review
    UPDATE public.review
    SET
        rating = p_rating,
        review_text = p_review_text,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_review_id
      AND member_id = p_member_id
    RETURNING id INTO v_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review could not be updated.';
    END IF;

    RETURN v_review_id;

END;
$$;

-- 4. Delete Review

CREATE OR REPLACE FUNCTION public.delete_review(
    p_member_id INTEGER,
    p_review_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id INTEGER;
BEGIN

    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate review
    IF NOT EXISTS (
        SELECT 1
        FROM public.review
        WHERE id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 3. Validate ownership
    IF NOT EXISTS (
        SELECT 1
        FROM public.review
        WHERE id = p_review_id
          AND member_id = p_member_id
    ) THEN
        RAISE EXCEPTION
            'You can only delete your own reviews.';
    END IF;

    -- 4. Delete review
    DELETE FROM public.review
    WHERE id = p_review_id
      AND member_id = p_member_id
    RETURNING id INTO v_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review could not be deleted.';
    END IF;

    RETURN v_review_id;

END;
$$;

-- Comment Management
-- 1. Create Comment

CREATE OR REPLACE FUNCTION public.create_comment(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_comment_text TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_owner_id INTEGER;
    v_parent_member_id INTEGER;
    v_comment_id INTEGER;
BEGIN

    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Retrieve review owner
    SELECT member_id
    INTO v_review_owner_id
    FROM public.review
    WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 3. Validate comment text
    IF p_comment_text IS NULL
       OR p_comment_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION
            'Comment text cannot be empty.';
    END IF;

    -- 4. Validate top-level comment
    IF p_parent_comment_id IS NULL THEN

        IF p_member_id = v_review_owner_id THEN
            RAISE EXCEPTION
                'You cannot comment directly on your own review.';
        END IF;

    ELSE

        -- 5. Validate parent comment
        SELECT member_id
        INTO v_parent_member_id
        FROM public.comment
        WHERE id = p_parent_comment_id
          AND review_id = p_review_id
          AND deleted_at IS NULL;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Parent comment does not exist or is invalid.';
        END IF;

        -- 6. Validate reply permission
        IF p_member_id <> v_review_owner_id THEN
            RAISE EXCEPTION
                'Only the review owner can reply to comments.';
        END IF;

        IF v_parent_member_id = p_member_id THEN
            RAISE EXCEPTION
                'You cannot reply to your own comment.';
        END IF;

    END IF;

    -- 7. Insert comment
    INSERT INTO public.comment (
        review_id,
        member_id,
        parent_comment_id,
        comment_text,
        created_at
    )
    VALUES (
        p_review_id,
        p_member_id,
        p_parent_comment_id,
        p_comment_text,
        CURRENT_TIMESTAMP
    )
    RETURNING id INTO v_comment_id;

    RETURN v_comment_id;

END;
$$;

-- 2. Retrieve Comments

CREATE OR REPLACE FUNCTION public.get_comments(
    p_review_id INTEGER
)
RETURNS TABLE (
    comment_id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    username VARCHAR,
    parent_comment_id INTEGER,
    comment_text TEXT,
    created_at TIMESTAMP,
    is_deleted BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN

    -- 1. Validate review
    IF NOT EXISTS (
        SELECT 1
        FROM public.review AS r
        WHERE r.id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 2. Retrieve comments and replies
    RETURN QUERY
    SELECT
        c.id,
        c.review_id,
        c.member_id,
        m.username,
        c.parent_comment_id,
        CASE
            WHEN c.deleted_at IS NOT NULL
                THEN '[Deleted comment]'
            ELSE c.comment_text
        END,
        c.created_at::TIMESTAMP,
        (c.deleted_at IS NOT NULL)
    FROM public.comment AS c
    JOIN public.member AS m
        ON c.member_id = m.id
    WHERE c.review_id = p_review_id
    ORDER BY c.created_at ASC, c.id ASC;

END;
$$;

-- 3. Delete Comment

CREATE OR REPLACE FUNCTION public.delete_comment(
    p_member_id INTEGER,
    p_comment_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_comment_id INTEGER;
BEGIN

    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate comment
    IF NOT EXISTS (
        SELECT 1
        FROM public.comment
        WHERE id = p_comment_id
    ) THEN
        RAISE EXCEPTION 'Comment does not exist.';
    END IF;

    -- 3. Validate ownership
    IF NOT EXISTS (
        SELECT 1
        FROM public.comment
        WHERE id = p_comment_id
          AND member_id = p_member_id
    ) THEN
        RAISE EXCEPTION
            'You can only delete your own comments.';
    END IF;

    -- 4. Prevent duplicate deletion
    IF EXISTS (
        SELECT 1
        FROM public.comment
        WHERE id = p_comment_id
          AND deleted_at IS NOT NULL
    ) THEN
        RAISE EXCEPTION
            'Comment has already been deleted.';
    END IF;

    -- 5. Soft delete comment
    UPDATE public.comment
    SET deleted_at = CURRENT_TIMESTAMP
    WHERE id = p_comment_id
      AND member_id = p_member_id
      AND deleted_at IS NULL
    RETURNING id INTO v_comment_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Comment could not be deleted.';
    END IF;

    RETURN v_comment_id;

END;
$$;

-- Admin Dashboard
-- 1. Sales Order Summary

CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_gender VARCHAR DEFAULT NULL,
    p_product_type VARCHAR DEFAULT NULL,
    p_min_age INTEGER DEFAULT NULL,
    p_max_age INTEGER DEFAULT NULL,
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_sort_by VARCHAR DEFAULT 'total_sales'
)
RETURNS TABLE (
    product_id INTEGER,
    product_name VARCHAR,
    product_type VARCHAR,
    total_orders BIGINT,
    total_customers BIGINT,
    total_quantity NUMERIC,
    total_sales NUMERIC,
    latest_order_date TIMESTAMP
)
LANGUAGE plpgsql
AS $$
BEGIN

    -- 1. Validate age range
    IF (p_min_age IS NOT NULL AND p_min_age < 0)
       OR (p_max_age IS NOT NULL AND p_max_age < 0) THEN
        RAISE EXCEPTION 'Age cannot be negative.';
    END IF;

    IF p_min_age IS NOT NULL
       AND p_max_age IS NOT NULL
       AND p_min_age > p_max_age THEN
        RAISE EXCEPTION 'Invalid age range.';
    END IF;

    -- 2. Validate date range
    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN
        RAISE EXCEPTION 'Invalid date range.';
    END IF;

    -- 3. Validate sorting option
    IF p_sort_by IS NULL OR p_sort_by NOT IN (
        'total_sales',
        'total_quantity',
        'total_orders',
        'total_customers',
        'latest_order_date'
    ) THEN
        RAISE EXCEPTION 'Invalid sorting option.';
    END IF;

    -- 4. Retrieve summarized sales data
    RETURN QUERY
    SELECT
        p.id,
        p.name,
        p.product_type,
        COUNT(DISTINCT so.id),
        COUNT(DISTINCT m.id),
        SUM(soi.quantity),
        SUM(soi.quantity * p.unit_price),
        MAX(so.order_datetime)

    FROM public.member AS m

    JOIN public.sale_order AS so
        ON m.id = so.member_id

    JOIN public.sale_order_item AS soi
        ON so.id = soi.sale_order_id

    JOIN public.product AS p
        ON soi.product_id = p.id

    -- 5. Dynamic filtering
    WHERE so.status = 'COMPLETED'

      AND (
          p_gender IS NULL
          OR m.gender = p_gender
      )

      AND (
          p_product_type IS NULL
          OR p.product_type = p_product_type
      )

      AND (
          p_min_age IS NULL
          OR EXTRACT(YEAR FROM AGE(CURRENT_DATE, m.dob))
             >= p_min_age
      )

      AND (
          p_max_age IS NULL
          OR EXTRACT(YEAR FROM AGE(CURRENT_DATE, m.dob))
             <= p_max_age
      )

      AND (
          p_start_date IS NULL
          OR so.order_datetime >= p_start_date
      )

      AND (
          p_end_date IS NULL
          OR so.order_datetime < p_end_date + INTERVAL '1 day'
      )

    -- 6. Grouping
    GROUP BY
        p.id,
        p.name,
        p.product_type

    -- 7. Dynamic sorting
    ORDER BY
        CASE
            WHEN p_sort_by = 'total_sales'
            THEN SUM(soi.quantity * p.unit_price)
        END DESC,

        CASE
            WHEN p_sort_by = 'total_quantity'
            THEN SUM(soi.quantity)
        END DESC,

        CASE
            WHEN p_sort_by = 'total_orders'
            THEN COUNT(DISTINCT so.id)
        END DESC,

        CASE
            WHEN p_sort_by = 'total_customers'
            THEN COUNT(DISTINCT m.id)
        END DESC,

        CASE
            WHEN p_sort_by = 'latest_order_date'
            THEN MAX(so.order_datetime)
        END DESC,

        p.id ASC;

END;
$$;