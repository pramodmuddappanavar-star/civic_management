import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { queryOne, execute } from '../db/database.js';
import { requireAuth, signToken, sanitizeUser } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, phone, password, preferredLanguage = 'en', districtId = 'bengaluru-urban' } = req.body || {};

    if (!fullName || String(fullName).trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await queryOne('SELECT id FROM users WHERE email = $1', [cleanEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const id = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(String(password), 10);
    const lang = preferredLanguage === 'kn' ? 'kn' : 'en';

    await execute(
      `INSERT INTO users (id, full_name, email, phone, password_hash, role, preferred_language, district_id)
       VALUES ($1,$2,$3,$4,$5,'citizen',$6,$7)`,
      [id, String(fullName).trim(), cleanEmail, phone ? String(phone).trim() : null, passwordHash, lang, districtId || null]
    );

    const user = await queryOne('SELECT * FROM users WHERE id = $1', [id]);
    const token = signToken(user);

    res.status(201).json({
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const user = await queryOne('SELECT * FROM users WHERE email = $1', [cleanEmail]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated. Contact state administrator.' });
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.patch('/preferences', requireAuth, async (req, res, next) => {
  try {
    const { preferredLanguage, districtId } = req.body || {};
    const lang = preferredLanguage === 'kn' ? 'kn' : 'en';
    await execute(
      `UPDATE users SET preferred_language = $1, district_id = COALESCE($2, district_id), updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [lang, districtId || null, req.user.id]
    );
    const updated = await queryOne('SELECT * FROM users WHERE id = $1', [req.user.id]);
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
