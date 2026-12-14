import jwt from 'jsonwebtoken';
import { queryOne } from '../db/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'karnataka-civicconnect-dev-secret-change-in-prod';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      departmentId: user.department_id || null,
      districtId: user.district_id || null
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await queryOne(
      'SELECT id, full_name, email, phone, role, preferred_language, department_id, district_id, is_active FROM users WHERE id = $1',
      [payload.sub]
    );
    if (user && user.is_active) {
      req.user = user;
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  return next();
}

export async function requireAuth(req, res, next) {
  await optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    return next();
  });
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}.` });
    }
    return next();
  };
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferred_language,
    departmentId: user.department_id,
    districtId: user.district_id,
    isActive: Boolean(user.is_active),
    createdAt: user.created_at
  };
}

// Protect citizen personal information on public/map endpoints
export function canViewCitizenPii(viewer, complaintRow) {
  if (!viewer) return false;
  if (viewer.role === 'admin') return true;
  if (viewer.id === complaintRow.citizen_id) return true;
  if (viewer.role === 'officer' && (!viewer.department_id || viewer.department_id === complaintRow.department_id)) {
    return true;
  }
  return false;
}
