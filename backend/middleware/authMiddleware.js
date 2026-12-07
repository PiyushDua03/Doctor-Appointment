const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_doctor_appointment_key_2026';

async function verifyRequestToken(req, allowQueryToken = false) {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (allowQueryToken && req.query && typeof req.query.token === 'string' && req.query.token.trim()) {
    token = req.query.token.trim();
  }

  if (!token) {
    return { status: 401, message: 'Not authorized to access this route. Please log in.' };
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return { status: 401, message: 'The user belonging to this token no longer exists.' };
    }

    if (user.status === 'blocked') {
      return { status: 403, message: 'Your account has been deactivated. Please contact support.' };
    }

    return { user };
  } catch {
    return { status: 401, message: 'Authentication token is invalid or has expired.' };
  }
}

const createProtectMiddleware = (allowQueryToken = false) => async (req, res, next) => {
  const result = await verifyRequestToken(req, allowQueryToken);
  if (!result.user) {
    return res.status(result.status).json({
      success: false,
      message: result.message,
    });
  }
  req.user = result.user;
  next();
};

const protect = createProtectMiddleware(false);
const protectQueryOrHeader = createProtectMiddleware(true);

module.exports = { protect, protectQueryOrHeader };
