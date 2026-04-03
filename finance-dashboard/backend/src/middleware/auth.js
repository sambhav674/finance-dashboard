import jwt from 'jsonwebtoken';

const ROLE_LEVEL = { viewer: 1, analyst: 2, admin: 3 };

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized', details: ['Missing or invalid token'] });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      name: payload.name,
    };
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized', details: ['Invalid or expired token'] });
  }
}

/** @param {...string} roles User must meet the highest listed role (e.g. analyst → analyst+; admin → admin only) */
export function requireRole(...roles) {
  const requiredLevel = Math.max(...roles.map((r) => ROLE_LEVEL[r] ?? 0));
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const userLevel = ROLE_LEVEL[req.user.role] ?? 0;
    if (userLevel < requiredLevel) {
      return res.status(403).json({ error: 'Forbidden', details: ['Insufficient permissions'] });
    }
    next();
  };
}

export { ROLE_LEVEL };
