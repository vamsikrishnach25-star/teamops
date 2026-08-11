const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// Builds a valid JWT the same way authController does, without touching a
// real database — `protect` only verifies the signature, it never re-fetches
// the user, so this is enough to exercise every RBAC path.
function makeToken({ id, role = 'admin' } = {}) {
  const userId = id || new mongoose.Types.ObjectId().toString();
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function authHeader(opts) {
  return `Bearer ${makeToken(opts)}`;
}

module.exports = { makeToken, authHeader };
