import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { queryAll, queryOne, execute, getDbMode } from '../db/database.js';
import { requireAuth, requireRole, sanitizeUser } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

// State-level analytics & overdue/delayed breakdown
router.get('/dashboard', async (_req, res, next) => {
  try {
    const byDepartment = await queryAll(
      `SELECT dept.id, dept.code, dept.name_en, dept.sla_hours,
              COUNT(c.id) AS total,
              SUM(CASE WHEN c.status IN ('Resolved', 'Citizen Verified') THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN c.is_escalated = TRUE THEN 1 ELSE 0 END) AS escalated
       FROM departments dept
       LEFT JOIN complaints c ON c.department_id = dept.id
       GROUP BY dept.id, dept.code, dept.name_en, dept.sla_hours
       ORDER BY total DESC, dept.name_en ASC`
    );

    const byDistrict = await queryAll(
      `SELECT d.id, d.name_en, d.name_kn, d.region,
              COUNT(c.id) AS total,
              SUM(CASE WHEN c.status IN ('Resolved', 'Citizen Verified') THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN c.area_type = 'rural' THEN 1 ELSE 0 END) AS rural,
              SUM(CASE WHEN c.area_type = 'urban' THEN 1 ELSE 0 END) AS urban
       FROM districts d
       LEFT JOIN complaints c ON c.district_id = d.id
       GROUP BY d.id, d.name_en, d.name_kn, d.region
       ORDER BY total DESC, d.name_en ASC`
    );

    const allComplaints = await queryAll(
      `SELECT c.*, d.name_en AS district_name, dept.name_en AS department_name
       FROM complaints c
       JOIN districts d ON d.id = c.district_id
       JOIN departments dept ON dept.id = c.department_id
       ORDER BY c.created_at DESC`
    );

    const now = Date.now();
    const delayed = allComplaints
      .filter((c) => !['Resolved', 'Citizen Verified'].includes(c.status) && new Date(c.sla_deadline).getTime() < now)
      .map((c) => ({
        id: c.id,
        trackingId: c.tracking_id,
        title: c.title,
        districtName: c.district_name,
        departmentName: c.department_name,
        priority: c.priority,
        status: c.status,
        slaDeadline: c.sla_deadline,
        hoursOverdue: Math.max(1, Math.round((now - new Date(c.sla_deadline).getTime()) / 3600000)),
        isEscalated: Boolean(c.is_escalated),
        escalatedReason: c.escalated_reason
      }));

    res.json({
      byDepartment: byDepartment.map((d) => ({
        id: d.id,
        code: d.code,
        nameEn: d.name_en,
        slaHours: Number(d.sla_hours),
        total: Number(d.total || 0),
        resolved: Number(d.resolved || 0),
        escalated: Number(d.escalated || 0)
      })),
      byDistrict: byDistrict.map((d) => ({
        id: d.id,
        nameEn: d.name_en,
        nameKn: d.name_kn,
        region: d.region,
        total: Number(d.total || 0),
        resolved: Number(d.resolved || 0),
        rural: Number(d.rural || 0),
        urban: Number(d.urban || 0)
      })),
      delayedComplaints: delayed
    });
  } catch (err) {
    next(err);
  }
});

// Escalate an overdue complaint
router.post('/complaints/:id/escalate', async (req, res, next) => {
  try {
    const { reason = 'SLA deadline breached — State Command escalation' } = req.body || {};
    const complaint = await queryOne('SELECT * FROM complaints WHERE id = $1', [req.params.id]);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const escalatedVal = getDbMode() === 'postgres' ? true : 1;
    await execute(
      `UPDATE complaints
       SET is_escalated = $1,
           escalated_reason = $2,
           priority = 'Critical',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [escalatedVal, String(reason).trim(), complaint.id]
    );

    await execute(
      `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [crypto.randomUUID(), complaint.id, complaint.status, complaint.status, req.user.id, `ESCALATED BY STATE ADMIN: ${reason}`]
    );

    await execute(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata)
       VALUES ($1,$2,'ESCALATE_COMPLAINT','complaint',$3,$4)`,
      [crypto.randomUUID(), req.user.id, complaint.id, JSON.stringify({ reason })]
    );

    if (complaint.assigned_officer_id) {
      await execute(
        `INSERT INTO notifications (id, user_id, complaint_id, title, message)
         VALUES ($1,$2,$3,$4,$5)`,
        [crypto.randomUUID(), complaint.assigned_officer_id, complaint.id, `URGENT ESCALATION: ${complaint.tracking_id}`, String(reason)]
      );
    }

    res.json({ success: true, trackingId: complaint.tracking_id, escalatedReason: reason });
  } catch (err) {
    next(err);
  }
});

// Manage users (citizens & officers)
router.get('/users', async (req, res, next) => {
  try {
    const { role } = req.query;
    const rows = role
      ? await queryAll('SELECT * FROM users WHERE role = $1 ORDER BY created_at DESC', [role])
      : await queryAll('SELECT * FROM users ORDER BY created_at DESC');
    res.json({ users: rows.map(sanitizeUser) });
  } catch (err) {
    next(err);
  }
});

router.post('/users/officers', async (req, res, next) => {
  try {
    const { fullName, email, phone, password, departmentId, districtId } = req.body || {};
    if (!fullName || !email || !password || !departmentId || !districtId) {
      return res.status(400).json({ error: 'Name, email, password, department and district are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const exists = await queryOne('SELECT id FROM users WHERE email = $1', [cleanEmail]);
    if (exists) return res.status(409).json({ error: 'Email already registered.' });

    const id = crypto.randomUUID();
    const hash = await bcrypt.hash(String(password), 10);
    await execute(
      `INSERT INTO users (id, full_name, email, phone, password_hash, role, preferred_language, department_id, district_id)
       VALUES ($1,$2,$3,$4,$5,'officer','en',$6,$7)`,
      [id, String(fullName).trim(), cleanEmail, phone || null, hash, departmentId, districtId]
    );

    const created = await queryOne('SELECT * FROM users WHERE id = $1', [id]);
    res.status(201).json({ user: sanitizeUser(created) });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const { isActive, departmentId, districtId } = req.body || {};
    const user = await queryOne('SELECT * FROM users WHERE id = $1', [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const nextActive =
      typeof isActive === 'boolean'
        ? (getDbMode() === 'postgres' ? isActive : isActive ? 1 : 0)
        : user.is_active;

    await execute(
      `UPDATE users
       SET is_active = $1,
           department_id = COALESCE($2, department_id),
           district_id = COALESCE($3, district_id),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [nextActive, departmentId ?? null, districtId ?? null, user.id]
    );
    const updated = await queryOne('SELECT * FROM users WHERE id = $1', [user.id]);
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

// Manage departments & districts
router.patch('/departments/:id', async (req, res, next) => {
  try {
    const { slaHours, isActive } = req.body || {};
    const dept = await queryOne('SELECT * FROM departments WHERE id = $1', [req.params.id]);
    if (!dept) return res.status(404).json({ error: 'Department not found.' });

    const nextActive =
      typeof isActive === 'boolean'
        ? (getDbMode() === 'postgres' ? isActive : isActive ? 1 : 0)
        : dept.is_active;

    await execute(
      `UPDATE departments SET sla_hours = COALESCE($1, sla_hours), is_active = $2 WHERE id = $3`,
      [slaHours ? Number(slaHours) : null, nextActive, dept.id]
    );
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/districts/:id', async (req, res, next) => {
  try {
    const { isActive } = req.body || {};
    const dist = await queryOne('SELECT * FROM districts WHERE id = $1', [req.params.id]);
    if (!dist) return res.status(404).json({ error: 'District not found.' });

    const nextActive =
      typeof isActive === 'boolean'
        ? (getDbMode() === 'postgres' ? isActive : isActive ? 1 : 0)
        : dist.is_active;

    await execute('UPDATE districts SET is_active = $1 WHERE id = $2', [nextActive, dist.id]);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Generate Analytical Report (CSV or JSON)
router.get('/reports/export', async (req, res, next) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const rows = await queryAll(
      `SELECT c.tracking_id, c.title, c.category, c.priority, c.status, c.area_type,
              d.name_en AS district, c.taluk, c.locality_name, c.local_body, c.ward,
              dept.code AS department_code, dept.name_en AS department,
              c.is_escalated, c.citizen_rating, c.sla_deadline, c.created_at, c.resolved_at
       FROM complaints c
       JOIN districts d ON d.id = c.district_id
       JOIN departments dept ON dept.id = c.department_id
       ORDER BY c.created_at DESC`
    );

    if (format === 'csv') {
      const headers = [
        'Tracking ID', 'Title', 'Category', 'Priority', 'Status', 'Area Type',
        'District', 'Taluk', 'Locality', 'Local Body', 'Ward', 'Department Code',
        'Department', 'Escalated', 'Citizen Rating', 'SLA Deadline', 'Created At', 'Resolved At'
      ];
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [
        headers.join(','),
        ...rows.map((r) =>
          [
            r.tracking_id, r.title, r.category, r.priority, r.status, r.area_type,
            r.district, r.taluk, r.locality_name, r.local_body, r.ward, r.department_code,
            r.department, Boolean(r.is_escalated), r.citizen_rating ?? '', r.sla_deadline,
            r.created_at, r.resolved_at ?? ''
          ]
            .map(esc)
            .join(',')
        )
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="karnataka-civicconnect-report.csv"');
      return res.send(lines.join('\n'));
    }

    res.json({
      generatedAt: new Date().toISOString(),
      totalRecords: rows.length,
      records: rows
    });
  } catch (err) {
    next(err);
  }
});

export default router;
