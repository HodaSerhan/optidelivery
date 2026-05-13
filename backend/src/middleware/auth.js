const jwt = require('jsonwebtoken');

// Verify JWT token
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
  }
};

// Only allow managers
const isManager = (req, res, next) => {
  if (req.user.role !== 'manager') {
    return res.status(403).json({ success: false, message: 'Access denied. Managers only.' });
  }
  next();
};

// Only allow couriers
const isCourier = (req, res, next) => {
  if (req.user.role !== 'courier') {
    return res.status(403).json({ success: false, message: 'Access denied. Couriers only.' });
  }
  next();
};

// Allow both but differentiate
const isManagerOrCourier = (req, res, next) => {
  if (!['manager', 'courier'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  next();
};

module.exports = { authenticate, isManager, isCourier, isManagerOrCourier };
