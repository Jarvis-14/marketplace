-- Marketplace schema.
-- WHY IF NOT EXISTS: the script can be re-run safely (e.g. by a Docker init step later)
-- without wiping data. CHECK constraints make the DATABASE itself refuse bad data
-- (negative stock, zero quantity), so a bug in app code can't corrupt it.

CREATE TABLE IF NOT EXISTS products (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(120)   NOT NULL,
  description    TEXT           NOT NULL,
  price          NUMERIC(10, 2) NOT NULL CHECK (price >= 0),   -- NUMERIC, never FLOAT, for money
  image_url      VARCHAR(255)   NOT NULL,
  stock_quantity INTEGER        NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id               SERIAL PRIMARY KEY,
  customer_name    VARCHAR(120)   NOT NULL,
  email            VARCHAR(255)   NOT NULL,
  phone            VARCHAR(20)    NOT NULL,
  delivery_address TEXT           NOT NULL,
  total_amount     NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  order_status     VARCHAR(20)    NOT NULL DEFAULT 'PLACED'
                   CHECK (order_status IN ('PLACED', 'CANCELLED')),
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INTEGER        NOT NULL REFERENCES orders(id)   ON DELETE CASCADE,
  product_id INTEGER        NOT NULL REFERENCES products(id),
  quantity   INTEGER        NOT NULL CHECK (quantity > 0),
  -- unit_price is COPIED from the product at order time. If the product price changes
  -- later, old orders must still show what the customer actually paid.
  unit_price NUMERIC(10, 2) NOT NULL,
  subtotal   NUMERIC(10, 2) NOT NULL
);

-- Looking up an order's items is the hot path on the confirmation page.
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
