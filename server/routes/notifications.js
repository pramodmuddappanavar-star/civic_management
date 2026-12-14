import express from 'express';
import { queryAll, execute, getDbMode } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const rows = await queryAll(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 40`,
      [req.user.id]
    );
    res.json({
      notifications: rows.map((n) => ({
        id: n.id,
        complaintId: n.complaint_id,
        title: n.title,
        message: n.message,
        isRead: Boolean(n.is_read),
        createdAt: n.created_at
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const val = getDbMode() === 'postgres' ? true : 1;
    await execute(
      'UPDATE notifications SET is_read = $1 WHERE id = $2 AND user_id = $3',
      [val, req.params.id, req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post('/read-all', async (req, res, next) => {
  try {
    const val = getDbMode() === 'postgres' ? true : 1;
    await execute('UPDATE notifications SET is_read = $1 WHERE user_id = $2', [val, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
