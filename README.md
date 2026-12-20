# OmniCart — Enterprise E-Commerce Management System

A production-grade, full-stack E-Commerce Management System designed with clean client-server architecture, relational data modeling in MySQL, role-based JWT authentication, atomic order placement via MySQL ACID transactions, and comprehensive order lifecycle management (payments, warehouse fulfillment, shipping logistics, and customer returns).

---

## 1. Project Overview & Objective

OmniCart was built as a company placement / interview project demonstrating advanced full-stack mastery without relying on heavy abstractions or third-party NoSQL services.

The system manages the entire end-to-end e-commerce pipeline:
- **Product & Category Catalog**: Rich hierarchy, faceted search, stock tracking, and SKU management.
- **Customer Lifecycle**: Registration, JWT session management, profile, and multi-address book.
- **Cart & Pricing Engine**: Active cart management, stock validation, and line-item calculation.
- **Atomic Order Placement**: Multi-table transactional consistency ensuring inventory safety.
- **Payment Reconciliation**: Mock payment simulation and status tracking (`PENDING`, `PAID`, `FAILED`, `REFUNDED`).
- **Warehouse Fulfillment Pipeline**: Staged warehouse processing (`PENDING` → `PROCESSING` → `PACKED` → `READY_TO_SHIP` → `COMPLETED`).
- **Logistics & Shipment Tracking**: Carrier assignment, tracking numbers (AWB), and transit progression.
- **Returns & Refund Lifecycle**: Customer return initiation for delivered orders, admin inspection, and refund processing.
- **Executive Admin Console**: Real-time business KPIs, revenue metrics, order dispatching, and customer analytics.

---

## 2. Technology Stack

### Frontend
- **React.js 19**: Modern component architecture with hooks and state context.
- **React Router DOM v7**: Client-side routing with role-guarded protected routes.
- **Axios**: HTTP client with request interceptors for JWT tokens and centralized error handling.
- **Vanilla CSS3**: Design system with CSS custom properties, responsive grid/flexbox layouts, and status color tokens.
- **Vite 8**: Build tooling and dev server with proxy routing.

### Backend
- **Node.js**: Asynchronous event-driven JavaScript runtime.
- **Express.js 5**: Modular routing, middleware layers, and RESTful API endpoints.
- **JSON Web Tokens (JWT)**: Stateless authentication.
- **bcryptjs**: Salted password hashing (10 rounds).
- **CORS & Dotenv**: Cross-origin policy and environment isolation.

### Database
- **MySQL 8.0+**: Relational database management system with InnoDB storage engine.
- **mysql2/promise**: High-performance connection pooling with promise-based queries and transaction rollback support.

---

## 3. High-Level Architecture

```
React Frontend (Vite on :3000)
       |
       |  RESTful APIs (JSON / Bearer JWT)
       ↓
Express.js Backend (Node.js on :5001)
  ├── Middlewares (Auth, Roles, Error Handlers)
  ├── Controllers & Services (Business Logic)
  └── Connection Pool (mysql2/promise)
       |
       |  Parameterized SQL & ACID Transactions
       ↓
MySQL Relational Database (Ecommerce on :3306)
  ├── 14 Normalized Relational Tables
  └── Foreign Key Cascade & Restrict Constraints
```

---

## 4. Complete Order Lifecycle State Flow

```
[Order Placed]
      ↓
[CONFIRMED] ── Payment Recorded (PAID / PENDING for COD)
      ↓
[Fulfillment: PROCESSING] ── Warehouse picking & packing
      ↓
[Fulfillment: PACKED] ── Boxed with packing slip
      ↓
[Fulfillment: READY_TO_SHIP] ── Logistics AWB & Carrier assigned
      ↓
[Shipment: SHIPPED] ── In transit with logistics provider
      ↓
[Shipment: DELIVERED] ── Customer receives order
      ↓
(Customer requests return)
      ↓
[Return: REQUESTED] ── Order status becomes RETURN_REQUESTED
      ↓
[Admin: APPROVED] ── Inspection pickup scheduled
      ↓
[Return: REFUNDED] ── Payment becomes REFUNDED, Order becomes RETURNED
```

---

## 5. Database Schema & Tables

The database follows a relational design across 14 tables:

1. `users`: Base credentials, email (unique), bcrypt password, phone, role (`customer`, `admin`), active status.
2. `customers`: Extended profile linked 1:1 to `users(id)` with name, DOB, and gender.
3. `addresses`: Multi-address book (shipping & billing) linked 1:N to `customers(id)`.
4. `categories`: Hierarchical categories with self-referential `parent_id`.
5. `products`: Product catalog with SKU (unique), category reference, price, stock, and image URL.
6. `cart`: Active shopping cart linked 1:1 to `customers(id)`.
7. `cart_items`: Cart line items with unique `(cart_id, product_id)` constraint.
8. `orders`: Primary order header with subtotal, tax, shipping, and total amount.
9. `order_items`: Immutable historical snapshot of price and quantity at time of purchase.
10. `payments`: Payment audit trail with method, status, amount, and transaction reference.
11. `fulfillments`: Warehouse workflow record linked 1:1 with `orders(id)`.
12. `shipments`: Carrier tracking, AWB number, dispatched date, and delivery confirmation.
13. `returns`: Customer return reason, status, and approval timestamps.
14. `return_items`: Specific order line items associated with a return request.

---

## 6. REST API Endpoints Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register new customer account.
- `POST /api/auth/login` — Authenticate customer or admin; returns JWT token.
- `GET /api/auth/me` — Get profile of currently authenticated user.

### Products & Categories (`/api/products`, `/api/categories`)
- `GET /api/products` — Browse products with search, category, price, and pagination filters.
- `GET /api/products/:id` — Get product specifications and inventory status.
- `POST /api/products` — *(Admin)* Create product.
- `PUT /api/products/:id` — *(Admin)* Update product details or stock.
- `DELETE /api/products/:id` — *(Admin)* Remove or deactivate product.
- `GET /api/categories` — List all categories with product counts.
- `POST /api/categories` — *(Admin)* Create category.
- `PUT /api/categories/:id` — *(Admin)* Update category.
- `DELETE /api/categories/:id` — *(Admin)* Delete category.

### Customer Management (`/api/customers`)
- `GET /api/customers/profile` — Get logged-in customer profile.
- `PUT /api/customers/profile` — Update customer profile details.
- `GET /api/customers/addresses` — List saved delivery addresses.
- `POST /api/customers/addresses` — Add new delivery address.
- `PUT /api/customers/addresses/:id` — Edit delivery address.
- `DELETE /api/customers/addresses/:id` — Remove address.

### Shopping Cart (`/api/cart`)
- `GET /api/cart` — Get active customer cart with calculated totals.
- `POST /api/cart/items` — Add product to cart with inventory validation.
- `PUT /api/cart/items/:id` — Update line-item quantity.
- `DELETE /api/cart/items/:id` — Remove item from cart.
- `DELETE /api/cart` — Clear entire cart.

### Orders (`/api/orders`)
- `POST /api/orders` — Create order using atomic MySQL transaction.
- `GET /api/orders` — Customer lists own orders / Admin lists all orders.
- `GET /api/orders/:id` — Full order details with payment, fulfillment, and shipment status.
- `PUT /api/orders/:id/status` — *(Admin)* Update order status.

### Payments (`/api/payments`)
- `GET /api/payments/:orderId` — View payment record for an order.
- `POST /api/payments/mock-pay` — Simulate instant mock card/UPI payment.
- `PUT /api/payments/:id/status` — *(Admin)* Update payment status.

### Fulfillment & Shipments (`/api/fulfillments`, `/api/shipments`)
- `GET /api/fulfillments` — *(Admin)* View fulfillment queue.
- `GET /api/fulfillments/:orderId` — View fulfillment record.
- `PUT /api/fulfillments/:id/status` — *(Admin)* Update fulfillment stage.
- `GET /api/shipments/:orderId` — View shipment tracking for order.
- `GET /api/shipments` — *(Admin)* List all shipments.
- `POST /api/shipments` — *(Admin)* Create shipment record.
- `PUT /api/shipments/:id` — *(Admin)* Update carrier, AWB, and status.

### Returns (`/api/returns`)
- `POST /api/returns` — Customer submits return request for delivered order.
- `GET /api/returns` — List return requests.
- `GET /api/returns/:id` — Get return request details.
- `PUT /api/returns/:id/status` — *(Admin)* Approve, reject, or process refund.

### Admin Dashboard & Analytics (`/api/admin`)
- `GET /api/admin/dashboard` — Aggregated revenue, order totals, and fulfillment counts.
- `GET /api/admin/customers` — Customer directory with order volumes and lifetime spend.

---

## 7. Installation & Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm (v9 or higher)
- MySQL Server 8.0+ running on `localhost:3306`

### 1. Database Setup
1. Open **MySQL Workbench** or your MySQL command-line client.
2. Execute the queries inside [`Backend/schema.sql`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/schema.sql) to create the `Ecommerce` database and all 14 tables.
3. Execute the queries inside [`Backend/seed.sql`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/seed.sql) to populate realistic test products, categories, orders, and users.

### 2. Backend Setup
1. Navigate to the `Backend` directory:
   ```bash
   cd Backend
   ```
2. Verify `.env` matches your MySQL credentials:
   ```env
   PORT=5001
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=Ecommerce
   JWT_SECRET=your_jwt_secret_key_12345
   ```
3. Start the backend development server:
   ```bash
   npm run dev
   ```
   *The server starts on `http://localhost:5001`.*

### 3. Frontend Setup
1. In a new terminal window, navigate to the `Frontend` directory:
   ```bash
   cd Frontend
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The application will open on `http://localhost:3000`.*

---

## 8. Demo Credentials for Interview Evaluation

| Role | Email | Password | Quick Login |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@ecommerce.com` | `Admin@123` | Click **"🛡️ Demo Admin"** on the login page |
| **Customer** | `customer@ecommerce.com` | `Customer@123` | Click **"👤 Demo Customer"** on the login page |

---

## 9. Key Interview Highlights & Design Decisions

1. **Transactional Integrity**: The checkout process uses `connection.beginTransaction()`, `connection.commit()`, and `connection.rollback()`. It locks inventory with `FOR UPDATE` so stock can never be oversold or go below zero.
2. **Historical Price Preservation**: An `order_items` record stores `unit_price` at the moment of purchase, preserving accounting records even if the product's live catalog price changes later.
3. **Decoupled Lifecycle Model**: Order Status, Payment Status, Fulfillment Stage, and Shipping Status are separate fields rather than a single enum, matching modern logistics enterprise architecture.
4. **Security Best Practices**: Passwords are never saved in plain text and hashes are excluded from API responses. JWT tokens only contain non-sensitive identity metadata (`userId`, `role`).
