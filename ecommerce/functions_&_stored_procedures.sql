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