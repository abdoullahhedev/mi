const jwt = require('jsonwebtoken');
const { getTokenFromHeader, verifyToken } = require('../utils/authUtils');
const User = require('../models/User');

// Protect routes - requires authentication
const protect = async (req, res, next) => {
  let token;
  
  // Get token from header
  token = getTokenFromHeader(req);
  
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token provided'
    });
  }
  
  try {
    // Verify token
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed verification'
      });
    }
    
    // Get user from token
    req.user = await User.findById(decoded.id);
    
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, user not found'
      });
    }
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token failed',
      error: error.message
    });
  }
};

// Admin middleware - requires admin role
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Not authorized as admin'
    });
  }
};

// Check if user has specific role
const hasRole = (role) => (req, res, next) => {
  if (req.user && req.user.role === role) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: `Not authorized as ${role}`
    });
  }
};

// Optional auth - sets req.user if token is valid, but doesn't require it
const optionalAuth = async (req, res, next) => {
  try {
    const token = getTokenFromHeader(req);
    
    if (token) {
      const decoded = verifyToken(token);
      if (decoded) {
        req.user = await User.findById(decoded.id);
      }
    }
    
    next();
  } catch (error) {
    // If there's an error with the token, just continue without user
    next();
  }
};

module.exports = {
  protect,
  admin,
  hasRole,
  optionalAuth
};
