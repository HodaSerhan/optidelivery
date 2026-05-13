const db = require('../config/db');

// Helper: generate order number
const generateOrderNumber = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `ORD-${timestamp}-${random}`;
};

// Helper: create notification in DB
const createNotification = async (userId, orderId, title, message, type = 'status_update') => {
  await db.query(
    'INSERT INTO notifications (user_id, order_id, title, message, type) VALUES (?, ?, ?, ?, ?)',
    [userId, orderId, title, message, type]
  );
};

// GET /api/orders  (manager: all, courier: his own)
const getOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT o.*, 
             c.name as customer_name, c.phone as customer_phone,
             u.full_name as courier_name,
             v.plate_number as vehicle_plate
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN users u ON o.courier_id = u.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE 1=1
    `;
    const params = [];

    // Courier sees only his orders
    if (req.user.role === 'courier') {
      query += ' AND o.courier_id = ?';
      params.push(req.user.id);
    }

    if (status) {
      query += ' AND o.status = ?';
      params.push(status);
    }

    query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [orders] = await db.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM orders WHERE 1=1';
    const countParams = [];
    if (req.user.role === 'courier') {
      countQuery += ' AND courier_id = ?';
      countParams.push(req.user.id);
    }
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }
    const [countResult] = await db.query(countQuery, countParams);

    res.json({
      success: true,
      data: orders,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult[0].total / limit)
      }
    });
  } catch (err) {
    console.error('getOrders error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(`
      SELECT o.*, 
             c.name as customer_name, c.phone as customer_phone, c.email as customer_email,
             u.full_name as courier_name, u.phone as courier_phone,
             v.plate_number as vehicle_plate, v.model as vehicle_model
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN users u ON o.courier_id = u.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE o.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const order = rows[0];

    // Courier can only view his own orders
    if (req.user.role === 'courier' && order.courier_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Get status history
    const [history] = await db.query(`
      SELECT sh.*, u.full_name as changed_by_name
      FROM status_history sh
      LEFT JOIN users u ON sh.changed_by = u.id
      WHERE sh.order_id = ?
      ORDER BY sh.changed_at DESC
    `, [id]);

    res.json({ success: true, data: { ...order, history } });
  } catch (err) {
    console.error('getOrderById error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/orders  (manager only)
const createOrder = async (req, res) => {
  try {
    const {
      customer_id, courier_id, vehicle_id, weight, description,
      pickup_address, delivery_address, delivery_latitude, delivery_longitude,
      time_window_start, time_window_end, priority, notes
    } = req.body;

    if (!customer_id || !weight || !pickup_address || !delivery_address) {
      return res.status(400).json({ success: false, message: 'Required fields missing.' });
    }

    const order_number = generateOrderNumber();

    const [result] = await db.query(`
      INSERT INTO orders 
        (order_number, customer_id, courier_id, vehicle_id, weight, description,
         pickup_address, delivery_address, delivery_latitude, delivery_longitude,
         time_window_start, time_window_end, priority, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      order_number, customer_id, courier_id || null, vehicle_id || null,
      weight, description || null, pickup_address, delivery_address,
      delivery_latitude || null, delivery_longitude || null,
      time_window_start || null, time_window_end || null,
      priority || 'normal', notes || null, req.user.id
    ]);

    const orderId = result.insertId;

    // Log initial status
    await db.query(
      'INSERT INTO status_history (order_id, new_status, changed_by, note) VALUES (?, ?, ?, ?)',
      [orderId, 'pending', req.user.id, 'Order created']
    );

    // Notify assigned courier if any
    if (courier_id) {
      await createNotification(
        courier_id, orderId,
        'New Order Assigned',
        `Order ${order_number} has been assigned to you.`,
        'new_order'
      );
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully.',
      orderId,
      order_number
    });
  } catch (err) {
    console.error('createOrder error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PATCH /api/orders/:id/status  (courier updates his own, manager updates any)
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const validStatuses = ['pending', 'assigned', 'in_transit', 'delivered', 'cancelled', 'failed'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    // Get current order
    const [rows] = await db.query(
      'SELECT id, status, courier_id, order_number, customer_id FROM orders WHERE id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const order = rows[0];
    const oldStatus = order.status;

    // Courier can only update his own orders
    if (req.user.role === 'courier' && order.courier_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only update your own orders.' });
    }

    // Courier can only set specific statuses
    if (req.user.role === 'courier' && !['in_transit', 'delivered', 'failed'].includes(status)) {
      return res.status(403).json({ success: false, message: 'Couriers can only set: in_transit, delivered, failed.' });
    }

    // Update order status
    const deliveredAt = status === 'delivered' ? new Date() : null;
    await db.query(
      'UPDATE orders SET status = ?, delivered_at = COALESCE(?, delivered_at) WHERE id = ?',
      [status, deliveredAt, id]
    );

    // Log status change
    await db.query(
      'INSERT INTO status_history (order_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)',
      [id, oldStatus, status, req.user.id, note || null]
    );

    // Send notification to manager(s)
    const [managers] = await db.query(
      'SELECT id FROM users WHERE role = "manager" AND is_active = 1'
    );
    for (const manager of managers) {
      await createNotification(
        manager.id, id,
        `Order Status Updated`,
        `Order #${order.order_number} status changed from "${oldStatus}" to "${status}" by ${req.user.full_name}.`,
        'status_update'
      );
    }

    // Also notify courier (if different from updater)
    if (order.courier_id && order.courier_id !== req.user.id) {
      await createNotification(
        order.courier_id, id,
        `Order Status Updated`,
        `Your order #${order.order_number} status changed to "${status}".`,
        'status_update'
      );
    }

    res.json({
      success: true,
      message: `Order status updated to "${status}".`,
      orderId: id,
      oldStatus,
      newStatus: status
    });
  } catch (err) {
    console.error('updateOrderStatus error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/orders/:id  (manager only - full update)
const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      courier_id, vehicle_id, weight, description,
      pickup_address, delivery_address, time_window_start,
      time_window_end, priority, notes
    } = req.body;

    await db.query(`
      UPDATE orders SET
        courier_id = ?, vehicle_id = ?, weight = ?, description = ?,
        pickup_address = ?, delivery_address = ?,
        time_window_start = ?, time_window_end = ?,
        priority = ?, notes = ?
      WHERE id = ?
    `, [
      courier_id || null, vehicle_id || null, weight, description || null,
      pickup_address, delivery_address,
      time_window_start || null, time_window_end || null,
      priority || 'normal', notes || null, id
    ]);

    res.json({ success: true, message: 'Order updated successfully.' });
  } catch (err) {
    console.error('updateOrder error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// DELETE /api/orders/:id  (manager only)
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM orders WHERE id = ?', [id]);
    res.json({ success: true, message: 'Order deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/orders/stats  (manager: dashboard stats)
const getStats = async (req, res) => {
  try {
    const [statusCounts] = await db.query(`
      SELECT status, COUNT(*) as count FROM orders GROUP BY status
    `);

    const [todayOrders] = await db.query(`
      SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURDATE()
    `);

    const [activeCouriers] = await db.query(`
      SELECT COUNT(DISTINCT courier_id) as count FROM orders 
      WHERE status IN ('assigned', 'in_transit') AND courier_id IS NOT NULL
    `);

    const [deliveredToday] = await db.query(`
      SELECT COUNT(*) as count FROM orders 
      WHERE status = 'delivered' AND DATE(delivered_at) = CURDATE()
    `);

    res.json({
      success: true,
      data: {
        statusCounts,
        todayOrders: todayOrders[0].count,
        activeCouriers: activeCouriers[0].count,
        deliveredToday: deliveredToday[0].count
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  getOrders, getOrderById, createOrder,
  updateOrderStatus, updateOrder, deleteOrder, getStats
};
