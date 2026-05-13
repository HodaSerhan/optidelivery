const express = require('express');
const router = express.Router();

const { authenticate, isManager } = require('../middleware/auth');
const authCtrl = require('../controllers/authController');
const ordersCtrl = require('../controllers/ordersController');
const usersCtrl = require('../controllers/usersController');
const notifCtrl = require('../controllers/notificationsController');
const custCtrl = require('../controllers/customersController');

// ============ AUTH ============
router.post('/auth/login', authCtrl.login);
router.post('/auth/register', authenticate, isManager, authCtrl.register);
router.get('/auth/me', authenticate, authCtrl.getMe);

// ============ ORDERS ============
router.get('/orders/stats', authenticate, isManager, ordersCtrl.getStats);
router.get('/orders', authenticate, ordersCtrl.getOrders);
router.get('/orders/:id', authenticate, ordersCtrl.getOrderById);
router.post('/orders', authenticate, isManager, ordersCtrl.createOrder);
router.put('/orders/:id', authenticate, isManager, ordersCtrl.updateOrder);
router.patch('/orders/:id/status', authenticate, ordersCtrl.updateOrderStatus);
router.delete('/orders/:id', authenticate, isManager, ordersCtrl.deleteOrder);

// ============ USERS ============
router.get('/users/couriers', authenticate, usersCtrl.getCouriers);
router.get('/users', authenticate, isManager, usersCtrl.getUsers);
router.get('/users/:id', authenticate, usersCtrl.getUserById);
router.put('/users/:id', authenticate, usersCtrl.updateUser);
router.put('/users/:id/password', authenticate, usersCtrl.changePassword);
router.delete('/users/:id', authenticate, isManager, usersCtrl.deleteUser);

// ============ CUSTOMERS ============
router.get('/customers', authenticate, custCtrl.getCustomers);
router.get('/customers/:id', authenticate, custCtrl.getCustomerById);
router.post('/customers', authenticate, isManager, custCtrl.createCustomer);
router.put('/customers/:id', authenticate, isManager, custCtrl.updateCustomer);
router.delete('/customers/:id', authenticate, isManager, custCtrl.deleteCustomer);

// ============ NOTIFICATIONS ============
router.get('/notifications', authenticate, notifCtrl.getNotifications);
router.patch('/notifications/read-all', authenticate, notifCtrl.markAllAsRead);
router.patch('/notifications/:id/read', authenticate, notifCtrl.markAsRead);

module.exports = router;
