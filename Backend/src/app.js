const express = require('express');
const cors = require('cors');

const app = express();

// CORS configuration (set CORS_ORIGIN on Render to restrict to your Vercel domain, or leave unset for '*')
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : '*';

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root Route (friendly check when opening backend URL in a browser)
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'OmniCart E-Commerce API is live',
    health: '/api/health'
  });
});

// Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'E-Commerce API Server is healthy and running',
    timestamp: new Date().toISOString()
  });
});

// Import Routes
const authRoutes = require('./routes/auth.routes');
const categoryRoutes = require('./routes/category.routes');
const productRoutes = require('./routes/product.routes');
const customerRoutes = require('./routes/customer.routes');
const cartRoutes = require('./routes/cart.routes');
const orderRoutes = require('./routes/order.routes');
const paymentRoutes = require('./routes/payment.routes');
const fulfillmentRoutes = require('./routes/fulfillment.routes');
const shipmentRoutes = require('./routes/shipment.routes');
const returnRoutes = require('./routes/return.routes');
const adminRoutes = require('./routes/admin.routes');

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/fulfillments', fulfillmentRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/admin', adminRoutes);

// Catch-all for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized Error-handling Middleware
app.use((err, req, res, next) => {
  console.error('[Global Error Handler]:', err);
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

module.exports = app;
