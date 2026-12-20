# 🎓 OmniCart — Complete Interview Preparation & Technical Q&A Guide

> **Purpose:** This document is your ultimate cheat-sheet for technical interviews, mentor evaluations, and viva presentations.  
> Every question is answered in **simple, easy-to-explain English**, paired with the exact **technical keywords, real-world examples, and file references** you need to score maximum marks.

---

## 📑 Table of Contents
1. [Question 1: Why is the `customers` table separated from the `users` table?](#1-why-is-the-customers-table-separated-from-the-users-table)
2. [Question 2: What is `ON DELETE CASCADE` and why is it used?](#2-what-is-on-delete-cascade-and-why-is-it-used)
3. [Question 3: What does "self-referential hierarchy" mean in the `categories` table?](#3-what-does-self-referential-hierarchy-mean-in-the-categories-table)
4. [Question 4: What is an `sku` and why does it have a `UNIQUE INDEX`?](#4-what-is-an-sku-and-why-does-it-have-a-unique-index)
5. [Question 5: What are "decoupled operational tables" and why decouple them?](#5-what-are-decoupled-operational-tables-and-why-decouple-them)
6. [Question 6: What is a 3NF (Third Normal Form) relational schema?](#6-what-is-a-3nf-third-normal-form-relational-schema)
7. [Question 7: What does `seed.sql` contain and why is it needed?](#7-what-does-seedsql-contain-and-why-is-it-needed)
8. [Question 8: Why separate `server.js` and `app.js`?](#8-why-separate-serverjs-and-appjs)
9. [Question 9: What do `connectionLimit: 10` and `queueLimit: 0` mean in `connection.js`?](#9-what-do-connectionlimit-10-and-queuelimit-0-mean-in-connectionjs)
10. [Question 10: What does "promise-based query connection" mean?](#10-what-does-promise-based-query-connection-mean)
11. [Question 11: What is TCP handshake latency and how does a pool prevent database exhaustion?](#11-what-is-tcp-handshake-latency-and-how-does-a-pool-prevent-database-exhaustion)
12. [Question 12: What does `constants.js` contain (in non-technical language)?](#12-what-does-constantsjs-contain-in-non-technical-language)
13. [Question 13: What is Stateless vs. Stateful Authentication (with real-world example)?](#13-what-is-stateless-vs-stateful-authentication-with-real-world-example)
14. [Question 14: What does `error.middleware.js` do?](#14-what-does-errormiddlewarejs-do)
15. [Question 15: What are "pessimistic row-level locks" in `createOrder` (with real-world example)?](#15-what-are-pessimistic-row-level-locks-in-createorder-with-real-world-example)
16. [Question 16: What does eliminating race conditions and stock overselling mean?](#16-what-does-eliminating-race-conditions-and-stock-overselling-mean)
17. [Question 17: What does "parameter-sanitized SQL LIKE clauses" mean in `product.service.js`?](#17-what-does-parameter-sanitized-sql-like-clauses-mean-in-productservicejs)
18. [Question 18: File-by-File & Folder-by-Folder Guide (Every file explained in 1-2 lines)](#18-file-by-file--folder-by-folder-guide)

---

## 1. Why is the `customers` table separated from the `users` table?

### 💡 Simple Answer:
Because **logging into a system** and **being an e-commerce shopper** are two completely different responsibilities (**Separation of Concerns**).

### 🔍 Technical Explanation:
1. **Single Responsibility Principle (SRP):**
   - The `users` table handles **authentication and security** (`email`, hashed `password`, `role`: customer/admin, `is_active`).
   - The `customers` table handles **shopping profile data** (`first_name`, `last_name`, `phone`, loyalty points).
2. **Support for Multiple Roles:**
   - Admins, warehouse operators, and customer support agents are all `users` who need to log in, but they **never buy products**—so they don't need customer profiles, shopping carts, or delivery addresses.
3. **Security & Privacy:**
   - Keeping sensitive credentials (passwords, auth tokens) in an isolated table allows strict database access control. A developer querying customer names never accidentally exposes password hashes.

---

## 2. What is `ON DELETE CASCADE` and why is it used?

### 💡 Simple Answer:
It is an automatic cleanup rule in SQL. If a parent record is deleted, MySQL **automatically deletes all matching child records** in other tables.

### 🔍 Technical Explanation:
- In our schema:
  ```sql
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ```
- **Example:** If User #10 deletes their account from the `users` table, MySQL automatically removes User #10's record from `customers`, `cart`, and `addresses`.
- **Why it matters:** Without `ON DELETE CASCADE`, you get **orphaned records** (useless child rows whose parent no longer exists), which wastes storage space and causes foreign key violation errors.

---

## 3. What does "self-referential hierarchy" mean in the `categories` table?

### 💡 Simple Answer:
It means a table has a foreign key that **points back to its own primary key**. This lets us create subcategories inside the exact same table without creating extra tables.

### 🔍 Technical Explanation:
- In [`Backend/schema.sql`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/schema.sql):
  ```sql
  CREATE TABLE categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      parent_id INT DEFAULT NULL,
      FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
  );
  ```
- **How it works:**
  - **Category 1:** `id = 1`, `name = 'Electronics'`, `parent_id = NULL` (Top-level parent)
  - **Category 2:** `id = 2`, `name = 'Laptops'`, `parent_id = 1` (Child of Electronics)
  - **Category 3:** `id = 3`, `name = 'Gaming Laptops'`, `parent_id = 2` (Child of Laptops)
- **Benefit:** You can support infinite levels of subcategories in **one single table** instead of creating separate tables like `sub_categories`, `sub_sub_categories`.

---

## 4. What is an `sku` and why does it have a `UNIQUE INDEX`?

### 💡 Simple Answer:
- **SKU** stands for **Stock Keeping Unit**. It is a unique code (like a barcode or serial number) used to identify each product (e.g., `LAP-DELL-XPS15`).
- A **`UNIQUE INDEX`** tells MySQL two things:
  1. **No duplicates allowed:** Two different products can never have the same SKU.
  2. **Super-fast search:** MySQL builds a special B-Tree index so looking up a product by SKU takes milliseconds ($O(\log N)$) instead of scanning the whole database ($O(N)$ full table scan).

---

## 5. What are "decoupled operational tables" and why decouple them?

### 💡 Simple Answer:
Instead of dumping order details, payment cards, packing status, shipping tracking numbers, and returns into one huge, messy `orders` table with 40 columns, we **split them into separate, specialized tables**:
- `orders` (Order header: total cost, tax, user ID)
- `order_items` (Individual products bought)
- `payments` (Card/UPI transaction reference, payment status)
- `fulfillments` (Warehouse packing, picking, and dispatch)
- `shipments` (Courier name, Air Waybill tracking number, delivery date)
- `returns` & `return_items` (Reverse logistics, refund status)

### 🔍 Technical Reason:
- **Independent Lifecycles:** An order can be marked as **"Paid"**, while warehouse fulfillment is still **"Packing"**, and shipping is **"Awaiting Pickup"**.
- **Real-World Flexibility:** An order can have multiple payment attempts (e.g. Card failed, retry with UPI) or partial shipments (items shipped from 2 different warehouses). Decoupled tables make this easy without corrupting the main order record.

---

## 6. What is meant by 3NF (Third Normal Form) relational schema?

### 💡 Simple Answer:
Normal form is a standard set of database rules that **eliminates duplicate data** and **prevents data corruption**.

### 🔍 Technical Rules:
1. **1NF (First Normal Form):** Every cell holds a single atomic value (no comma-separated lists or arrays inside one column).
2. **2NF (Second Normal Form):** Must be in 1NF, and all non-key columns must depend on the **entire** primary key (no partial dependencies).
3. **3NF (Third Normal Form):** Must be in 2NF, and non-key columns must depend **only** on the primary key, never on another non-key column (no transitive dependencies).

### 🌟 Simple Example:
- **Bad (Violates 3NF):** Storing customer city and state inside the `orders` table. City depends on the delivery address, not on the order itself! If the customer updates their address, old orders show inconsistent data.
- **Good (3NF in OmniCart):** City and state live in the `addresses` table. `orders` only references `shipping_address_id`. Data is stored once, accurately.

---

## 7. What does `seed.sql` contain and why is it needed?

### 💡 Simple Answer:
`seed.sql` is a script that **fills the database with realistic sample data** as soon as the tables are created.

### 🔍 What is inside:
1. **Test Accounts:** Pre-configured `admin@ecommerce.com` and `customer@ecommerce.com` accounts with securely hashed passwords using **bcrypt**.
2. **Catalog Data:** Nested categories (Electronics, Audio, Laptops, Accessories) and realistic products with high-resolution image URLs, prices, SKUs, and stock quantities.
3. **Sample Operational Records:** Pre-existing customer addresses, placed orders, completed payments, and active warehouse fulfillment records.
- **Why it matters:** It lets mentors, developers, and testers evaluate the website immediately without spending 30 minutes typing products by hand.

---

## 8. Why separate `server.js` and `app.js`?

### 💡 Simple Answer:
- [`app.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/app.js) **defines** the application (middleware, routes, error handlers).
- [`server.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/server.js) **runs** the application (connects to the database and starts listening on port `5001`).

### 🔍 Technical Reason:
- If `app.listen()` was inside `app.js`, every time you run automated tests (like Jest or Supertest), the server would try to bind to port `5001`, causing `EADDRINUSE (Port already in use)` errors.
- By separating them, tests can import `app.js` directly to test API endpoints in memory without starting a live network server.

---

## 9. What do `connectionLimit: 10` and `queueLimit: 0` mean in `connection.js`?

### 💡 Simple Answer:
They configure the **MySQL Connection Pool**:
- **`connectionLimit: 10`:** The pool creates and maintains **at most 10 open database connections** at any one time.
- **`queueLimit: 0`:** If all 10 connections are busy and an 11th request arrives, it waits in an in-memory queue until a connection becomes free. The `0` means **unlimited queue size** (requests will wait rather than immediately failing with an error).

---

## 10. What does "promise-based query connection" mean?

### 💡 Simple Answer:
It means our database driver (`mysql2/promise`) returns native JavaScript **Promises** instead of using old, messy callbacks.

### 🔍 Comparison:
- **Old Callback Style (Hard to read & error-prone):**
  ```javascript
  db.query("SELECT * FROM products", (err, results) => {
    if (err) throw err;
    db.query("SELECT * FROM categories", (err, categories) => {
      // Callback Hell!
    });
  });
  ```
- **Modern Promise Style (Used in OmniCart):**
  ```javascript
  const [products] = await pool.execute("SELECT * FROM products");
  const [categories] = await pool.execute("SELECT * FROM categories");
  ```
- **Benefit:** Allows clean `async/await` syntax, `try/catch` error handling, and sequential steps in database transactions.

---

## 11. What is TCP handshake latency and how does a pool prevent database exhaustion?

### 💡 Simple Real-World Example:
Imagine a busy bank.  
- **Without a pool (Opening new connections):** Every time a customer walks in, the bank builds a brand-new brick booth with a new teller, serves the customer for 10 seconds, and then demolishes the booth. This takes forever (**TCP Handshake Latency**) and the bank quickly runs out of bricks and crashes (**Database Exhaustion**).  
- **With a pool:** The bank keeps **10 permanent teller windows** open. Customers wait in a neat line, get served instantly by the next free teller, and leave.

### 🔍 Technical Explanation:
- **TCP Handshake Latency:** Every new MySQL connection requires a 3-way TCP handshake (SYN, SYN-ACK, ACK) plus TLS/authentication handshakes. This adds 50ms–100ms of lag per HTTP request.
- **Database Exhaustion:** MySQL has a hard limit on open connections (e.g. 150 max). If 1,000 customers hit the website simultaneously without a pool, MySQL runs out of RAM/sockets and throws `ERROR 1040: Too many connections`.
- **The Pool Solution:** Connection pooling maintains a steady set of pre-opened connections and reuses them. It eliminates handshake lag and caps maximum database connections safely.

---

## 12. What does `constants.js` contain (in non-technical language)?

### 💡 Simple Answer:
[`constants.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/constants.js) is the **official dictionary or rulebook** of the project.

### 🔍 Non-Technical Explanation:
Instead of typing words like `"delivered"`, `"shipped"`, or `"admin"` manually across 20 different files—where a developer might accidentally make a typo like `"delivred"`—we define them once:
```javascript
ORDER_STATUS = { PLACED: 'placed', SHIPPED: 'shipped', DELIVERED: 'delivered' };
USER_ROLES = { CUSTOMER: 'customer', ADMIN: 'admin' };
```
Every file imports from this single source of truth. If a status ever needs to be updated, we change it in this one file.

---

## 13. What is Stateless vs. Stateful Authentication (with real-world example)?

### 💡 Real-World Example:
- **Stateful Authentication (Sessions):**  
  *Coat Check at a Party:* You give the attendant your heavy coat. They hang it in a back room and give you a plastic claim ticket with number `#42`. The attendant **must keep a physical ledger** of who owns #42. If the back room catches fire or the ledger is lost, nobody gets their coat.
- **Stateless Authentication (JWT — Used in OmniCart):**  
  *Government Passport or Concert Wristband:* The authority gives you a digitally signed, tamper-proof passport. Wherever you travel, the border officer inspects the digital signature and holographic seal. **The officer does not need to call headquarters** to verify your identity; the passport proves it by itself.

### 🔍 Technical Difference:
- **Stateful:** Server stores session ID in server RAM or Redis. Hard to scale across multiple servers because they must share a session store.
- **Stateless (JWT):** The client stores the signed token. The server only needs its secret key (`JWT_SECRET`) to verify the token signature. Extremely fast, lightweight, and scales easily across multiple backend servers.

---

## 14. What does `error.middleware.js` do?

### 💡 Simple Answer:
It is the **global safety net** for the backend.

### 🔍 How it works:
- If any database query fails or code throws an error anywhere in our controllers or services, it gets caught by [`error.middleware.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/middleware/error.middleware.js).
- Instead of crashing the server or displaying raw SQL errors to users, it:
  1. Logs the error on the server console for developers.
  2. Sends a clean, user-friendly JSON response to the browser:
     ```json
     { "success": false, "message": "Product out of stock or database busy" }
     ```
  3. Hides database passwords and internal file paths in production for security.

---

## 15. What are "pessimistic row-level locks" in `createOrder` (with real-world example)?

### 💡 Real-World Example:
Think of an **ATM or a single-person fitting room**.  
When you step inside, you lock the door (**pessimistic lock**). The person waiting outside cannot enter until you finish and unlock the door. This guarantees that two people never try on the same dress or withdraw the same ₹500 note at once.

### 🔍 Technical Explanation:
- In [`order.service.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/services/order.service.js):
  ```sql
  SELECT id, stock_quantity, price FROM products WHERE id = ? FOR UPDATE;
  ```
- **"Pessimistic"** means the system assumes competition will happen: *"Someone else might try to buy this exact item at this exact second."*
- **"Row-Level Lock"** means MySQL locks **only the row for that specific product** (e.g. iPhone 15), leaving all other products unlocked so other shoppers can buy laptops and shoes with zero delay.
- The lock is automatically released as soon as the transaction commits (`connection.commit()`) or rolls back.

---

## 16. What does eliminating race conditions and stock overselling mean?

### 💡 Simple Answer:
- **Race Condition:** When two actions happen at the same time and the final outcome depends on which one finished a fraction of a millisecond earlier.
- **Stock Overselling:** Selling an item you don't actually have in inventory.

### 🔍 The Problem (Without Locking):
1. There is **1 laptop** remaining in stock (`stock_quantity = 1`).
2. Customer A and Customer B both click "Buy Now" at 12:00:00.000.
3. Server checks for Customer A: `stock is 1` ➔ Approved.
4. Server checks for Customer B: `stock is 1` ➔ Approved.
5. Both orders get placed. Stock drops to `-1`.
6. **Result:** You sold 2 laptops when you only had 1. Customer B gets an angry cancellation email.

### 🌟 The Solution (In OmniCart):
With **`SELECT ... FOR UPDATE` row locking**, Customer A's checkout locks the laptop row. Customer B's request is forced to wait 5 milliseconds until Customer A's order finishes and stock becomes `0`. Customer B's request then reads `stock = 0` and is cleanly rejected with *"Sorry, this item is out of stock!"*

---

## 17. What does "parameter-sanitized SQL LIKE clauses" mean in `product.service.js`?

### 💡 Simple Answer:
It means two things:
1. **Multi-word search (`LIKE`):** Searching for partial text matches (e.g., searching `"pro"` matches `"MacBook Pro"`).
2. **Parameter-Sanitization (Security):** Using question marks `?` so user input can never trigger a **SQL Injection attack**.

### 🔍 Technical Explanation:
- **Unsafe (Vulnerable to hacking):**
  ```javascript
  // Dangerous: Attacker can input " ' OR 1=1 -- " and steal all data!
  const query = "SELECT * FROM products WHERE name LIKE '%" + req.query.q + "%'";
  ```
- **Safe (Used in OmniCart):**
  ```javascript
  // mysql2 automatically escapes and sanitizes the parameter!
  const query = "SELECT * FROM products WHERE name LIKE ?";
  const [rows] = await pool.execute(query, [`%${keyword}%`]);
  ```

---

## 18. File-by-File & Folder-by-Folder Guide

Here is a complete breakdown of every file and folder in the project, explaining **what it does, the business logic it contains, and the main work behind it in 1–2 simple lines**:

---

### 📂 Backend Architecture

#### 🗄️ Database Files
- **[`Backend/schema.sql`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/schema.sql):** Creates the 14-table MySQL database in 3NF with foreign keys, cascading deletes, and unique SKU indexes.
- **[`Backend/seed.sql`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/seed.sql):** Fills the database with pre-hashed demo accounts (admin/customer), categories, realistic products, and sample orders for immediate testing.

#### ⚙️ Root Server Files
- **[`Backend/src/server.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/server.js):** The main entry file; starts the HTTP server on port 5001, verifies database connectivity, and handles clean server shutdown.
- **[`Backend/src/app.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/app.js):** Configures Express middleware (CORS, Helmet security headers, rate limiting) and mounts all `/api/*` routes.
- **[`Backend/src/constants.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/constants.js):** Central dictionary for fixed system enums (order statuses, payment methods, user roles) to eliminate typos.
- **[`Backend/src/db/connection.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/db/connection.js):** Initializes the `mysql2/promise` connection pool (limit 10) to reuse database connections and prevent server exhaustion.

#### 🛡️ Middleware (`Backend/src/middleware/`)
- **[`auth.middleware.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/middleware/auth.middleware.js):** Verifies the customer's JWT token and enforces Role-Based Access Control (`requireRole('admin')`).
- **[`error.middleware.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/middleware/error.middleware.js):** Centralized error handler that catches unhandled errors and returns uniform `{ success: false, message }` JSON responses.
- **[`validate.middleware.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/middleware/validate.middleware.js):** Validates incoming request body fields (e.g. checking email format and required checkout fields) before hitting controllers.

#### 🧠 Business Logic Services (`Backend/src/services/`)
- **[`order.service.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/services/order.service.js):** Executes ACID transactions with `SELECT ... FOR UPDATE` row locks, calculates taxes/shipping, writes price snapshots, and decrements stock.
- **[`product.service.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/services/product.service.js):** Executes multi-keyword search, category filtering, price range matching, and inventory pagination using sanitized SQL.
- **[`cart.service.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/services/cart.service.js):** Manages the user's active shopping cart in MySQL, updating quantities and calculating subtotals.
- **[`payment.service.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/services/payment.service.js):** Records payment transactions across Cards, UPI, Net Banking, and COD, and updates payment statuses.

#### 🎮 Controllers (`Backend/src/controllers/`)
- **[`auth.controller.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/controllers/auth.controller.js):** Handles user registration with bcrypt password hashing and login with JWT generation.
- **[`order.controller.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/controllers/order.controller.js):** Receives HTTP order placement, fetches user order history with images, and serves public order tracking data.
- **[`product.controller.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/controllers/product.controller.js):** Receives search and filter parameters from the frontend and returns matching products.
- **[`admin.controller.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Backend/src/controllers/admin.controller.js):** Runs SQL aggregate queries (`SUM`, `COUNT`) to supply real-time Gross Revenue, Order counts, and inventory KPIs for the admin dashboard.

#### 🚦 Route Dispatchers (`Backend/src/routes/`)
- **`auth.routes.js`, `order.routes.js`, `product.routes.js`, `cart.routes.js`, `admin.routes.js`, `payment.routes.js`:** Map incoming URL endpoints (like `POST /api/orders`) to their corresponding controller functions and security middleware.

---

### 💻 Frontend Architecture

#### 🌐 Core Setup
- **[`Frontend/src/main.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/main.jsx):** Mounts the React app into `#root` and wraps it in React Router (`BrowserRouter`).
- **[`Frontend/src/App.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/App.jsx):** Declares all application routes and nests the global state providers (`AuthProvider`, `CartProvider`, `WishlistProvider`).
- **[`Frontend/src/App.css`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/App.css):** Global design system; fluid full-width layout (no side margins), 18px base typography, responsive Grid/Flexbox, and button gradients.
- **[`Frontend/src/services/api.js`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/services/api.js):** Axios HTTP client with request interceptors (attaches JWT Bearer token) and response interceptors (redirects on 401 token expiry).

#### 🔄 State Management (`Frontend/src/context/`)
- **[`AuthContext.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/context/AuthContext.jsx):** Manages user session, login state, admin role verification, and logout across the application.
- **[`CartContext.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/context/CartContext.jsx):** Manages active cart items and persists a `cartHistory` list in `localStorage` for 1-click reordering even after checkout.
- **[`WishlistContext.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/context/WishlistContext.jsx):** Stores customer favorite products in `localStorage` and synchronizes the header wishlist heart badge.

#### 🛍️ Customer Pages (`Frontend/src/pages/`)
- **[`Home.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/Home.jsx):** Homepage featuring a 4-slide auto-rotating deals carousel, Deal of the Day timer, and category grid.
- **[`Products.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/Products.jsx):** Catalog page with left filter sidebar (categories, dual price slider, in-stock toggle) and responsive product cards.
- **[`Cart.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/Cart.jsx):** Shopping cart page showing active items, order cost calculation, and a persistent past-orders repurchase section.
- **[`Checkout.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/Checkout.jsx):** Multi-step checkout with delivery address selection, dynamic 3D virtual card preview, instant UPI VPA verification, and bank 3D-Secure OTP modal.
- **[`Orders.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/Orders.jsx) & [`OrderDetails.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/OrderDetails.jsx):** Displays order history with product photos, 5-stage visual delivery tracker (`Placed` ➔ `Delivered`), and return request options.
- **[`TrackOrder.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/TrackOrder.jsx):** Public tracking tool where customers enter an Order ID to view courier delivery milestones without logging in.

#### 📊 Admin Portal (`Frontend/src/pages/admin/`)
- **[`AdminLayout.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/admin/AdminLayout.jsx):** Admin navigation sidebar layout with role-based access protection.
- **[`AdminDashboard.jsx`](file:///Users/atharv/Desktop/Technology/E-commerce/Frontend/src/pages/admin/AdminDashboard.jsx):** Executive dashboard displaying live Gross Revenue KPIs, inventory CRUD, warehouse fulfillment pipeline, carrier dispatching, and customer returns approval.

---

### 🏆 How to Use This in Your Interview:
1. **Keep it open:** Review Questions 1 through 17 before entering your presentation.
2. **Refer to Question 18:** Whenever the interviewer asks, *"What does this specific file do?"*, read the exact 1-2 line summary.
3. **Use the real-world examples:** When explaining tricky concepts like **pessimistic locking** or **stateless tokens**, use the ATM and Passport examples to instantly make the mentor understand.
