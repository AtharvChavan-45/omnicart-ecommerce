-- ====================================================================
-- E-Commerce Management System - Seed Data
-- ====================================================================
USE Ecommerce;

-- 1. USERS
-- Password for admin: Admin@123
-- Password for customer: Customer@123
INSERT INTO users (id, name, email, password, phone, role, is_active) VALUES
(1, 'System Administrator', 'admin@ecommerce.com', '$2b$10$7TdkgwHbN/S3XFR3NEOphu512H5LqIHFWQEwCbb4hDzz1Gd9E4jPC', '9876543210', 'admin', 1),
(2, 'Atharv Sharma', 'customer@ecommerce.com', '$2b$10$ILIXU7ierxeDwOQIkbKH.OvtGbUzWN6VTCt/oySPActwZtdx8ET8a', '9898989898', 'customer', 1),
(3, 'John Doe', 'john.doe@example.com', '$2b$10$ILIXU7ierxeDwOQIkbKH.OvtGbUzWN6VTCt/oySPActwZtdx8ET8a', '9123456780', 'customer', 1);

-- 2. CUSTOMERS
INSERT INTO customers (id, user_id, first_name, last_name, date_of_birth, gender) VALUES
(1, 2, 'Atharv', 'Sharma', '1998-05-15', 'M'),
(2, 3, 'John', 'Doe', '1995-10-22', 'M');

-- 3. ADDRESSES
INSERT INTO addresses (id, customer_id, type, full_name, address_line1, address_line2, city, state, pincode, country, phone, is_default) VALUES
(1, 1, 'shipping', 'Atharv Sharma', 'Flat 402, Skyline Residency', 'MG Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'India', '9898989898', 1),
(2, 1, 'billing', 'Atharv Sharma', 'Flat 402, Skyline Residency', 'MG Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'India', '9898989898', 0),
(3, 2, 'shipping', 'John Doe', 'Plot 12, Green Avenue', 'Hiranandani Estate', 'Mumbai', 'Maharashtra', '400607', 'India', '9123456780', 1);

-- 4. CATEGORIES
INSERT INTO categories (id, name, description, image_url, parent_id, is_active) VALUES
(1, 'Electronics', 'Gadgets, smartphones, and personal computing devices', 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800', NULL, 1),
(2, 'Audio & Wearables', 'Headphones, earbuds, and smart accessories', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800', 1, 1),
(3, 'Fashion & Apparel', 'Modern everyday fashion and accessories', 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800', NULL, 1),
(4, 'Home & Living', 'Smart home electronics and contemporary decor', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800', NULL, 1),
(5, 'Footwear', 'Sneakers, sports shoes, and athletic footwear', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', 3, 1);

-- 5. PRODUCTS (18 realistic products)
INSERT INTO products (id, category_id, name, description, price, stock_quantity, sku, image_url, status) VALUES
(1, 1, 'ProBook Ultra 16', '16-inch Retina-grade display, M-Series Octa-core chip, 16GB RAM, 512GB SSD storage.', 119999.00, 25, 'ELEC-LAP-001', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800', 'active'),
(2, 1, 'Apex Smartphone 5G', '6.7-inch OLED 120Hz display, 108MP triple camera, 5000mAh battery with 67W fast charging.', 54999.00, 40, 'ELEC-PHN-002', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800', 'active'),
(3, 2, 'AcousticMax Wireless Headphones', 'Active Noise Cancelling, 40hr battery life, spatial audio support, comfortable over-ear fit.', 14999.00, 60, 'AUD-HP-003', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800', 'active'),
(4, 2, 'TruePulse Pro Earbuds', 'IPX7 water resistance, ambient sound mode, high-fidelity wireless audio with wireless charging case.', 6499.00, 85, 'AUD-EB-004', 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800', 'active'),
(5, 2, 'Horizon Smartwatch v4', 'Always-on AMOLED display, optical heart rate & SpO2 tracking, sleep monitor, GPS enabled.', 12499.00, 50, 'AUD-SW-005', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800', 'active'),
(6, 3, 'Urban Minimalist Hoodie', '100% organic heavyweight cotton fleece, reinforced stitching, relaxed drop-shoulder modern fit.', 2999.00, 110, 'FASH-HD-006', 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800', 'active'),
(7, 3, 'Slim Tapered Raw Denim Jeans', 'Authentic selvedge denim, durable copper rivets, comfortable 2% elastane stretch flex.', 3499.00, 70, 'FASH-JN-007', 'https://images.unsplash.com/photo-1542272604-780c96856592?w=800', 'active'),
(8, 3, 'Waterproof Commuter Trench Coat', 'Windproof and breathable shell fabric, storm collar, premium matte magnetic closures.', 7999.00, 30, 'FASH-CT-008', 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800', 'active'),
(9, 5, 'Velocity Air Pro Running Shoes', 'Engineered mesh upper, dual-density responsive foam midsole, high-grip rubber outsole.', 5999.00, 45, 'FTW-SNK-009', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', 'active'),
(10, 5, 'Classic Street Leather Low-Tops', 'Full-grain calfskin leather, vulcanized rubber sole, cushioned memory foam insole.', 4499.00, 55, 'FTW-SNK-010', 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800', 'active'),
(11, 4, 'Nordic Smart Desk Lamp', 'Adjustable color temperature (2700K-6500K), Qi wireless charging pad base, touch slider.', 3299.00, 35, 'HOME-LMP-011', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800', 'active'),
(12, 4, 'Ergonomic Mesh Task Chair', 'Lumbar dynamic support, 4D adjustable armrests, breathable Korean mesh, tilt-lock mechanism.', 18999.00, 20, 'HOME-CHR-012', 'https://images.unsplash.com/photo-1580481077191-c2904e7ed646?w=800', 'active'),
(13, 1, 'UltraVision 27-inch 4K Monitor', 'IPS panel with 99% sRGB color accuracy, 65W USB-C Power Delivery, HDR400 certified.', 28999.00, 22, 'ELEC-MON-013', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800', 'active'),
(14, 1, 'Mechanical Studio Keyboard RGB', 'Hot-swappable tactile brown switches, aircraft-grade aluminum top frame, detachable braided cable.', 7499.00, 65, 'ELEC-KB-014', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800', 'active'),
(15, 2, 'SonicBass Portable Bluetooth Speaker', '20W stereo output, 360-degree sound projection, IPX7 waterproof rating, 16hr playtime.', 3999.00, 75, 'AUD-SPK-015', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800', 'active'),
(16, 4, 'Aroma Ultrasonic Diffuser', '500ml capacity, 7 ambient LED mood lighting modes, whisper-quiet operation, auto-off timer.', 1999.00, 90, 'HOME-DIF-016', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800', 'active');

-- 6. CART
INSERT INTO cart (id, customer_id) VALUES
(1, 1),
(2, 2);

-- 7. CART_ITEMS (Sample cart items for customer 1)
INSERT INTO cart_items (id, cart_id, product_id, quantity, price) VALUES
(1, 1, 3, 1, 14999.00),
(2, 1, 6, 2, 2999.00);

-- 8. SAMPLE ORDERS
INSERT INTO orders (id, customer_id, address_id, order_date, status, subtotal, shipping_charge, tax, discount, total_amount, notes) VALUES
(1, 1, 1, '2026-09-20 11:30:00', 'DELIVERED', 54999.00, 0.00, 2749.95, 0.00, 57748.95, 'Please leave package at the security desk.'),
(2, 1, 1, '2026-09-24 16:15:00', 'PROCESSING', 18999.00, 500.00, 949.95, 500.00, 19948.95, 'Call before delivery.');

-- 9. ORDER_ITEMS
INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, total_price) VALUES
(1, 1, 2, 1, 54999.00, 54999.00),
(2, 2, 12, 1, 18999.00, 18999.00);

-- 10. PAYMENTS
INSERT INTO payments (id, order_id, amount, payment_method, payment_status, transaction_reference) VALUES
(1, 1, 57748.95, 'upi', 'PAID', 'UPI-TXN-90218491823'),
(2, 2, 19948.95, 'card', 'PAID', 'CARD-TXN-49102839102');

-- 11. FULFILLMENTS
INSERT INTO fulfillments (id, order_id, status) VALUES
(1, 1, 'COMPLETED'),
(2, 2, 'PACKED');

-- 12. SHIPMENTS
INSERT INTO shipments (id, order_id, carrier, tracking_number, status, shipped_at, estimated_delivery, delivered_at) VALUES
(1, 1, 'BlueDart Express', 'BD-84729104', 'DELIVERED', '2026-09-21 10:00:00', '2026-09-23', '2026-09-23 15:30:00'),
(2, 2, 'Delhivery', 'DL-39102941', 'READY_TO_SHIP', NULL, '2026-09-28', NULL);

-- 13. SAMPLE RETURN
INSERT INTO `returns` (id, order_id, customer_id, reason, status, requested_at, approved_at, completed_at) VALUES
(1, 1, 1, 'Packaging was slightly worn, testing return lifecycle flow.', 'REQUESTED', '2026-09-24 18:00:00', NULL, NULL);

-- 14. RETURN_ITEMS
INSERT INTO return_items (id, return_id, order_item_id, quantity, reason) VALUES
(1, 1, 1, 1, 'Product works fine, requested return test');
