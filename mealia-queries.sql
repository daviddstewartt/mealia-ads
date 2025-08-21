CREATE TABLE promotion (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(255),
    start_at DATE NOT NULL,
    total_price BIGINT NOT NULL,
    payment_status BOOLEAN NOT NULL,
    stripe_pi_id VARCHAR(200),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE promotion_items (
    id SERIAL PRIMARY KEY,
    promotion_id UUID NOT NULL REFERENCES promotion(id) ON DELETE CASCADE,
    item_id UUID NOT NULL
);

CREATE TABLE items (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    price NUMERIC(10, 2) NOT NULL
);