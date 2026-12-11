-- Seeds the four catalog products.
-- WHY ON CONFLICT ... DO UPDATE: seeding is idempotent. Running it twice resets the
-- catalog to these values instead of failing or creating duplicates.
-- Images live in the frontend's public/images folder, so they always load (no external CDN).

INSERT INTO products (id, name, description, price, image_url, stock_quantity) VALUES
  (1, 'Wireless Headphones', 'Over-ear Bluetooth headphones with deep bass, soft ear cushions and up to 30 hours of battery life.', 1499.00, '/images/headphones.svg', 50),
  (2, 'Smart Watch',         'Fitness tracker with heart-rate monitor, sleep tracking, step counter and a bright always-on display.', 2499.00, '/images/smartwatch.svg', 30),
  (3, 'Wireless Mouse',      'Quiet, ergonomic 2.4 GHz wireless mouse with adjustable DPI and a battery that lasts for months.',        699.00, '/images/mouse.svg', 100),
  (4, 'Bluetooth Speaker',   'Portable water-resistant speaker with 360-degree sound and 12 hours of playtime.',                      1199.00, '/images/speaker.svg', 40)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  image_url = EXCLUDED.image_url,
  stock_quantity = EXCLUDED.stock_quantity;

-- We inserted explicit ids, so the SERIAL counter did not move. Sync it, otherwise the
-- next auto-generated id would collide with an existing one.
SELECT setval(pg_get_serial_sequence('products', 'id'), (SELECT MAX(id) FROM products));
