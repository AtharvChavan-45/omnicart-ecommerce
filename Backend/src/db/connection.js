const mysql = require('mysql2/promise');
require('dotenv').config();

// Optional SSL config for cloud MySQL providers (e.g. Aiven, TiDB Cloud)
const useSSL = String(process.env.DB_SSL || '').toLowerCase() === 'true';

// Create a connection pool to MySQL database
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
  database: process.env.DB_NAME || 'Ecommerce',
  ...(useSSL ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } } : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper function to test the database connection on start
const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('Successfully connected to the MySQL database.');
    connection.release();
    return true;
  } catch (error) {
    console.error('Error connecting to the database:', error.message);
    return false;
  }
};

module.exports = {
  pool,
  testConnection
};
