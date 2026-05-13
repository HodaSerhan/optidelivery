const bcrypt = require('bcryptjs');
const db = require('../config/db');

// GET /api/users  (manager: all users, courier: own profile)
const getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    let query = 'SELECT id, full_name, email, role, phone, is_active, created_at FROM users WHERE 1=1';
    const params = [];

    if (role) {
      query += ' AND role = ?';
      params.push(role);
    }

    query += ' ORDER BY full_name';
    const [users] = await db.query(query, params);
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    // Courier can only view their own profile
    if (req.user.role === 'courier' && parseInt(id) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const [rows] = await db.query(
      'SELECT id, full_name, email, role, phone, is_active, created_at FROM users WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/users/:id  (manager: any, courier: own profile only)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, phone, is_active } = req.body;

    if (req.user.role === 'courier' && parseInt(id) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    await db.query(
      'UPDATE users SET full_name = ?, phone = ?, is_active = ? WHERE id = ?',
      [full_name, phone || null, is_active !== undefined ? is_active : true, id]
    );

    res.json({ success: true, message: 'User updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/users/:id/password
const changePassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { current_password, new_password } = req.body;

    if (parseInt(id) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });

    const isMatch = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Current password is incorrect.' });

    const newHash = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, id]);

    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// DELETE /api/users/:id  (manager only, soft delete)
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
    res.json({ success: true, message: 'User deactivated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/users/couriers  (list of couriers for assignment)
const getCouriers = async (req, res) => {
  try {
    const [couriers] = await db.query(`
      SELECT u.id, u.full_name, u.email, u.phone,
             COUNT(CASE WHEN o.status IN ('assigned', 'in_transit') THEN 1 END) as active_orders
      FROM users u
      LEFT JOIN orders o ON u.id = o.courier_id
      WHERE u.role = 'courier' AND u.is_active = 1
      GROUP BY u.id
      ORDER BY u.full_name
    `);
    res.json({ success: true, data: couriers });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getUsers, getUserById, updateUser, changePassword, deleteUser, getCouriers };
