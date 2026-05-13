const db = require('../config/db');

// GET /api/customers
const getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    query += ' ORDER BY name';
    const [customers] = await db.query(query, params);
    res.json({ success: true, data: customers });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/customers/:id
const getCustomerById = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM customers WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Customer not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/customers
const createCustomer = async (req, res) => {
  try {
    const { name, email, phone, address, latitude, longitude } = req.body;
    if (!name || !phone || !address) {
      return res.status(400).json({ success: false, message: 'Name, phone, and address are required.' });
    }

    const [result] = await db.query(
      'INSERT INTO customers (name, email, phone, address, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email || null, phone, address, latitude || null, longitude || null]
    );

    res.status(201).json({ success: true, message: 'Customer created.', customerId: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/customers/:id
const updateCustomer = async (req, res) => {
  try {
    const { name, email, phone, address, latitude, longitude } = req.body;
    await db.query(
      'UPDATE customers SET name=?, email=?, phone=?, address=?, latitude=?, longitude=? WHERE id=?',
      [name, email || null, phone, address, latitude || null, longitude || null, req.params.id]
    );
    res.json({ success: true, message: 'Customer updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// DELETE /api/customers/:id
const deleteCustomer = async (req, res) => {
  try {
    await db.query('DELETE FROM customers WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Customer deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };
