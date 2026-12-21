const jwt = require('jsonwebtoken');
const { getStore, persist, makeId } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'cardioguard_ai_dev_secret_change_in_production';

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const store = getStore();
    const user = store.users.find((u) => u.id === decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied for this role.' });
    }
    next();
  };
}

function logAudit(actorId, actorRole, action, target) {
  try {
    const store = getStore();
    store.auditLogs.unshift({
      id: makeId('aud'),
      actorId,
      actorRole,
      action,
      target,
      timestamp: new Date().toISOString(),
    });
    if (store.auditLogs.length > 200) store.auditLogs.length = 200;
    persist();
  } catch (_) {}
}

function sanitizeUser(u) {
  if (!u) return null;
  const { passwordHash, ...rest } = u;
  return rest;
}

module.exports = { signToken, authenticate, authorize, logAudit, sanitizeUser };
