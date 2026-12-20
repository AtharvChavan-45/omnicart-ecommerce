const { pool } = require('../db/connection');

/**
 * Get customer profile details including user account info
 */
const getCustomerProfile = async (userId) => {
  const [rows] = await pool.query(`
    SELECT u.id AS user_id, u.name, u.email, u.phone, u.role, u.created_at,
           c.id AS customer_id, c.first_name, c.last_name, c.date_of_birth, c.gender
    FROM users u
    LEFT JOIN customers c ON c.user_id = u.id
    WHERE u.id = ?
  `, [userId]);

  if (rows.length === 0) {
    const error = new Error('Customer profile not found.');
    error.statusCode = 404;
    throw error;
  }

  return rows[0];
};

/**
 * Update customer profile
 */
const updateCustomerProfile = async (userId, { name, phone, first_name, last_name, date_of_birth, gender }) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Update users table
    if (name !== undefined || phone !== undefined) {
      const userUpdates = [];
      const userParams = [];
      if (name !== undefined && String(name).trim() !== '') {
        userUpdates.push('name = ?');
        userParams.push(String(name).trim());
      }
      if (phone !== undefined) {
        userUpdates.push('phone = ?');
        userParams.push(phone && String(phone).trim() !== '' ? String(phone).trim() : null);
      }
      if (userUpdates.length > 0) {
        userParams.push(userId);
        await connection.query(`UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`, userParams);
      }
    }

    // Ensure customer row exists and update
    const [existingCustomer] = await connection.query('SELECT id FROM customers WHERE user_id = ?', [userId]);
    let customerId;

    if (existingCustomer.length === 0) {
      const [insertRes] = await connection.query(
        'INSERT INTO customers (user_id, first_name, last_name, date_of_birth, gender) VALUES (?, ?, ?, ?, ?)',
        [userId, first_name || '', last_name || '', date_of_birth || null, gender || null]
      );
      customerId = insertRes.insertId;
    } else {
      customerId = existingCustomer[0].id;
      const custUpdates = [];
      const custParams = [];
      if (first_name !== undefined) {
        custUpdates.push('first_name = ?');
        custParams.push(first_name.trim());
      }
      if (last_name !== undefined) {
        custUpdates.push('last_name = ?');
        custParams.push(last_name.trim());
      }
      if (date_of_birth !== undefined) {
        custUpdates.push('date_of_birth = ?');
        custParams.push(date_of_birth || null);
      }
      if (gender !== undefined) {
        custUpdates.push('gender = ?');
        custParams.push(gender || null);
      }
      if (custUpdates.length > 0) {
        custParams.push(customerId);
        await connection.query(`UPDATE customers SET ${custUpdates.join(', ')} WHERE id = ?`, custParams);
      }
    }

    await connection.commit();
    return getCustomerProfile(userId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Get all addresses for a customer
 */
const getCustomerAddresses = async (customerId) => {
  const [addresses] = await pool.query(
    'SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_default DESC, created_at DESC',
    [customerId]
  );
  return addresses;
};

/**
 * Add a new address for a customer
 */
const addAddress = async (customerId, data) => {
  const {
    type = 'shipping',
    full_name,
    address_line1,
    address_line2,
    city,
    state,
    pincode,
    country = 'India',
    phone,
    is_default = false
  } = data;

  if (!full_name || !address_line1 || !city || !state || !pincode || !phone) {
    const error = new Error('Full name, address line 1, city, state, pincode, and phone are required.');
    error.statusCode = 400;
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // If this address is set as default, unset other default addresses for this customer
    if (is_default) {
      await connection.query('UPDATE addresses SET is_default = 0 WHERE customer_id = ?', [customerId]);
    } else {
      // Check if this is the customer's first address; if so, make it default automatically
      const [countRes] = await connection.query('SELECT COUNT(*) AS count FROM addresses WHERE customer_id = ?', [customerId]);
      if (countRes[0].count === 0) {
        data.is_default = true;
      }
    }

    const [result] = await connection.query(`
      INSERT INTO addresses 
        (customer_id, type, full_name, address_line1, address_line2, city, state, pincode, country, phone, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      customerId,
      type,
      full_name.trim(),
      address_line1.trim(),
      address_line2 ? address_line2.trim() : null,
      city.trim(),
      state.trim(),
      pincode.trim(),
      country.trim(),
      phone.trim(),
      data.is_default ? 1 : 0
    ]);

    await connection.commit();

    const [newAddress] = await pool.query('SELECT * FROM addresses WHERE id = ?', [result.insertId]);
    return newAddress[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Update an existing customer address
 */
const updateAddress = async (addressId, customerId, data) => {
  const [existing] = await pool.query('SELECT * FROM addresses WHERE id = ? AND customer_id = ?', [addressId, customerId]);
  if (existing.length === 0) {
    const error = new Error('Address not found or does not belong to you.');
    error.statusCode = 404;
    throw error;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    if (data.is_default) {
      await connection.query('UPDATE addresses SET is_default = 0 WHERE customer_id = ?', [customerId]);
    }

    const updates = [];
    const params = [];

    const allowedFields = ['type', 'full_name', 'address_line1', 'address_line2', 'city', 'state', 'pincode', 'country', 'phone', 'is_default'];
    allowedFields.forEach((field) => {
      if (data[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(field === 'is_default' ? (data[field] ? 1 : 0) : data[field]);
      }
    });

    if (updates.length > 0) {
      params.push(addressId);
      await connection.query(`UPDATE addresses SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    await connection.commit();

    const [updated] = await pool.query('SELECT * FROM addresses WHERE id = ?', [addressId]);
    return updated[0];
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Delete a customer address
 */
const deleteAddress = async (addressId, customerId) => {
  const [existing] = await pool.query('SELECT * FROM addresses WHERE id = ? AND customer_id = ?', [addressId, customerId]);
  if (existing.length === 0) {
    const error = new Error('Address not found or does not belong to you.');
    error.statusCode = 404;
    throw error;
  }

  await pool.query('DELETE FROM addresses WHERE id = ?', [addressId]);
  return { id: Number(addressId), deleted: true };
};

module.exports = {
  getCustomerProfile,
  updateCustomerProfile,
  getCustomerAddresses,
  addAddress,
  updateAddress,
  deleteAddress
};
