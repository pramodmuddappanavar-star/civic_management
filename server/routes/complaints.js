import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { queryAll, queryOne, execute, getDbMode } from '../db/database.js';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  canViewCitizenPii
} from '../middleware/auth.js';
import {
  classifyComplaintText,
  detectDuplicateComplaints,
  analyzeUploadedImage
} from '../services/aiService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/webm',
      'video/quicktime'
    ];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Unsupported media type. Upload JPG, PNG, WebP, MP4, WebM, or MOV.'));
  }
});

const router = express.Router();

const VALID_TRANSITIONS = {
  Submitted: ['Verified', 'Assigned', 'In Progress'],
  Verified: ['Assigned', 'In Progress', 'Resolved'],
  Assigned: ['In Progress', 'Resolved'],
  'In Progress': ['Resolved'],
  Resolved: ['Citizen Verified', 'Reopened'],
  Reopened: ['Verified', 'Assigned', 'In Progress', 'Resolved'],
  'Citizen Verified': ['Reopened']
};

function generateTrackingId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `KA-CC-2026-${randomDigits}`;
}

function formatComplaint(row, viewer, mediaRows = [], historyRows = []) {
  const showPii = canViewCitizenPii(viewer, row);
  const parseJson = (val) => {
    if (!val) return null;
    if (typeof val === 'object') return val;
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  };

  return {
    id: row.id,
    trackingId: row.tracking_id,
    title: row.title,
    description: row.description,
    category: row.category,
    departmentId: row.department_id,
    departmentName: row.department_name || null,
    departmentCode: row.department_code || null,
    priority: row.priority,
    status: row.status,
    areaType: row.area_type,
    districtId: row.district_id,
    districtName: row.district_name || null,
    taluk: row.taluk,
    hobli: row.hobli,
    localityName: row.locality_name,
    localBody: row.local_body,
    ward: row.ward,
    addressLandmark: showPii ? row.address_landmark : row.locality_name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    aiClassification: parseJson(row.ai_classification),
    aiImageAnalysis: parseJson(row.ai_image_analysis),
    duplicateOfId: row.duplicate_of_id,
    citizenName: showPii ? row.citizen_name : 'Verified Citizen (Protected)',
    citizenEmail: showPii ? row.citizen_email : null,
    citizenPhone: showPii ? row.citizen_phone : null,
    citizenId: showPii ? row.citizen_id : null,
    assignedOfficerId: row.assigned_officer_id,
    assignedOfficerName: row.officer_name || null,
    fieldWorkerName: row.field_worker_name,
    fieldWorkerPhone: showPii ? row.field_worker_phone : null,
    resolutionNotes: row.resolution_notes,
    citizenRating: row.citizen_rating ? Number(row.citizen_rating) : null,
    citizenFeedback: row.citizen_feedback,
    reopenReason: row.reopen_reason,
    isEscalated: Boolean(row.is_escalated),
    escalatedReason: row.escalated_reason,
    slaDeadline: row.sla_deadline,
    isOverdue: !['Resolved', 'Citizen Verified'].includes(row.status) && new Date(row.sla_deadline).getTime() < Date.now(),
    resolvedAt: row.resolved_at,
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    media: mediaRows.map((m) => ({
      id: m.id,
      mediaStage: m.media_stage,
      mediaType: m.media_type,
      originalName: m.original_name,
      mimeType: m.mime_type,
      sizeBytes: Number(m.size_bytes),
      url: `/api/complaints/media/${m.id}`,
      createdAt: m.created_at
    })),
    history: historyRows.map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      remarks: h.remarks,
      changedByName: showPii ? h.changed_by_name : 'Governance Officer',
      createdAt: h.created_at
    }))
  };
}

// Protected media delivery (protects citizen uploaded evidence images/videos)
router.get('/media/:mediaId', optionalAuth, async (req, res, next) => {
  try {
    // Allow auth header or token query parameter for <img> / <video> playback by authorized viewer
    let viewer = req.user;
    if (!viewer && req.query.token) {
      req.headers.authorization = `Bearer ${req.query.token}`;
      await optionalAuth(req, res, () => {
        viewer = req.user;
      });
    }

    const media = await queryOne(
      `SELECT m.*, c.citizen_id, c.department_id
       FROM complaint_media m
       JOIN complaints c ON c.id = m.complaint_id
       WHERE m.id = $1`,
      [req.params.mediaId]
    );
    if (!media) {
      return res.status(404).json({ error: 'Media file not found.' });
    }

    // Evidence photos are protected for the submitting citizen, department officers, and admins.
    // Officer 'after' resolution photos are viewable for public transparency too.
    if (media.media_stage === 'evidence' && !canViewCitizenPii(viewer, media)) {
      return res.status(403).json({
        error: 'Citizen evidence images are privacy-protected. Sign in as the complaint owner, assigned officer, or admin.'
      });
    }

    const safePath = path.resolve(UPLOADS_DIR, path.basename(media.file_path));
    if (!fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'Uploaded file missing from storage.' });
    }

    res.setHeader('Content-Type', media.mime_type);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.sendFile(safePath);
  } catch (err) {
    next(err);
  }
});

// List complaints with filters
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      districtId,
      departmentId,
      status,
      priority,
      areaType,
      dateFrom,
      dateTo,
      q,
      mine,
      assignedToMe,
      overdueOnly
    } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    if (districtId) {
      conditions.push(`c.district_id = $${idx++}`);
      params.push(districtId);
    }
    if (departmentId) {
      conditions.push(`c.department_id = $${idx++}`);
      params.push(departmentId);
    }
    if (status) {
      conditions.push(`c.status = $${idx++}`);
      params.push(status);
    }
    if (priority) {
      conditions.push(`c.priority = $${idx++}`);
      params.push(priority);
    }
    if (areaType) {
      conditions.push(`c.area_type = $${idx++}`);
      params.push(areaType);
    }
    if (dateFrom) {
      conditions.push(`c.created_at >= $${idx++}`);
      params.push(new Date(dateFrom).toISOString());
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      conditions.push(`c.created_at <= $${idx++}`);
      params.push(end.toISOString());
    }
    if (q) {
      conditions.push(`(LOWER(c.title) LIKE $${idx} OR LOWER(c.tracking_id) LIKE $${idx} OR LOWER(c.locality_name) LIKE $${idx})`);
      params.push(`%${String(q).trim().toLowerCase()}%`);
      idx += 1;
    }
    if (mine === 'true') {
      if (!req.user) return res.status(401).json({ error: 'Login required to view your complaints.' });
      conditions.push(`c.citizen_id = $${idx++}`);
      params.push(req.user.id);
    }
    if (assignedToMe === 'true') {
      if (!req.user || !['officer', 'admin'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Officer or admin role required.' });
      }
      if (req.user.role === 'officer' && req.user.department_id) {
        conditions.push(`c.department_id = $${idx++}`);
        params.push(req.user.department_id);
      }
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await queryAll(
      `SELECT c.*,
              d.name_en AS district_name,
              dept.name_en AS department_name,
              dept.code AS department_code,
              u.full_name AS citizen_name,
              u.email AS citizen_email,
              u.phone AS citizen_phone,
              off.full_name AS officer_name
       FROM complaints c
       JOIN districts d ON d.id = c.district_id
       JOIN departments dept ON dept.id = c.department_id
       LEFT JOIN users u ON u.id = c.citizen_id
       LEFT JOIN users off ON off.id = c.assigned_officer_id
       ${whereClause}
       ORDER BY c.is_escalated DESC, c.created_at DESC
       LIMIT 200`,
      params
    );

    let formatted = rows.map((r) => formatComplaint(r, req.user));
    if (overdueOnly === 'true') {
      formatted = formatted.filter((c) => c.isOverdue);
    }

    res.json({ complaints: formatted, total: formatted.length });
  } catch (err) {
    next(err);
  }
});

// Track complaint by trackingId or UUID
router.get('/:idOrTracking', optionalAuth, async (req, res, next) => {
  try {
    const key = req.params.idOrTracking.trim();
    const row = await queryOne(
      `SELECT c.*,
              d.name_en AS district_name,
              dept.name_en AS department_name,
              dept.code AS department_code,
              u.full_name AS citizen_name,
              u.email AS citizen_email,
              u.phone AS citizen_phone,
              off.full_name AS officer_name
       FROM complaints c
       JOIN districts d ON d.id = c.district_id
       JOIN departments dept ON dept.id = c.department_id
       LEFT JOIN users u ON u.id = c.citizen_id
       LEFT JOIN users off ON off.id = c.assigned_officer_id
       WHERE UPPER(c.tracking_id) = UPPER($1) OR c.id = $1`,
      [key]
    );
    if (!row) {
      return res.status(404).json({ error: `No complaint found matching "${key}".` });
    }

    const media = await queryAll(
      'SELECT * FROM complaint_media WHERE complaint_id = $1 ORDER BY created_at ASC',
      [row.id]
    );
    const history = await queryAll(
      `SELECT h.*, u.full_name AS changed_by_name
       FROM complaint_status_history h
       LEFT JOIN users u ON u.id = h.changed_by
       WHERE h.complaint_id = $1
       ORDER BY h.created_at ASC`,
      [row.id]
    );

    res.json({ complaint: formatComplaint(row, req.user, media, history) });
  } catch (err) {
    next(err);
  }
});

// Raise a new complaint (Citizen / Officer / Admin)
router.post('/', requireAuth, upload.array('media', 5), async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      departmentId,
      priority,
      areaType = 'urban',
      districtId,
      taluk,
      hobli,
      localityName,
      localBody,
      ward,
      addressLandmark = '',
      latitude,
      longitude,
      duplicateOfId = null
    } = req.body || {};

    if (!title || String(title).trim().length < 5) {
      return res.status(400).json({ error: 'Complaint title must be at least 5 characters.' });
    }
    if (!description || String(description).trim().length < 10) {
      return res.status(400).json({ error: 'Please provide a clear description (at least 10 characters).' });
    }
    if (!districtId || !taluk || !hobli || !localityName || !localBody || !ward) {
      return res.status(400).json({ error: 'Complete Karnataka location hierarchy is required.' });
    }

    const district = await queryOne('SELECT * FROM districts WHERE id = $1', [districtId]);
    if (!district) {
      return res.status(400).json({ error: 'Invalid Karnataka district selected.' });
    }

    const aiClass = classifyComplaintText({ title, description, areaType });
    const chosenDeptId = departmentId || aiClass.suggestedDepartmentId;
    const dept = await queryOne('SELECT * FROM departments WHERE id = $1', [chosenDeptId]);
    if (!dept) {
      return res.status(400).json({ error: 'Invalid government department selected.' });
    }

    let imageAnalysis = null;
    const files = req.files || [];
    const firstImage = files.find((f) => f.mimetype.startsWith('image/'));
    if (firstImage) {
      imageAnalysis = await analyzeUploadedImage(firstImage.path, firstImage.originalname, firstImage.mimetype);
    }

    const lat = latitude ? Number(latitude) : Number(district.latitude);
    const lng = longitude ? Number(longitude) : Number(district.longitude);
    const chosenPriority = ['Low', 'Medium', 'High', 'Critical'].includes(priority)
      ? priority
      : aiClass.suggestedPriority;

    const duplicates = await detectDuplicateComplaints({
      title,
      description,
      latitude: lat,
      longitude: lng,
      departmentId: dept.id
    });

    const id = crypto.randomUUID();
    const trackingId = generateTrackingId();
    const slaDeadline = new Date(Date.now() + Number(dept.sla_hours || 48) * 3600 * 1000).toISOString();

    // Auto-assign department officer in same district if available
    const matchingOfficer = await queryOne(
      `SELECT id FROM users
       WHERE role = 'officer' AND department_id = $1 AND is_active = TRUE
       ORDER BY CASE WHEN district_id = $2 THEN 0 ELSE 1 END
       LIMIT 1`,
      [dept.id, district.id]
    );

    if (getDbMode() === 'postgres') {
      await execute(
        `INSERT INTO complaints (
          id, tracking_id, citizen_id, title, description, category, department_id,
          priority, status, area_type, district_id, taluk, hobli, locality_name, local_body, ward,
          address_landmark, latitude, longitude, geom, ai_classification, ai_image_analysis,
          duplicate_of_id, assigned_officer_id, sla_deadline, is_demo
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,'Submitted',$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,
          ST_SetSRID(ST_MakePoint($18,$17),4326)::geography,$19::jsonb,$20::jsonb,$21,$22,$23,FALSE
        )`,
        [
          id, trackingId, req.user.id, String(title).trim(), String(description).trim(),
          category || aiClass.predictedCategory, dept.id, chosenPriority,
          areaType === 'rural' ? 'rural' : 'urban', district.id, taluk, hobli, localityName, localBody, ward,
          addressLandmark, lat, lng, JSON.stringify(aiClass), imageAnalysis ? JSON.stringify(imageAnalysis) : null,
          duplicateOfId || null, matchingOfficer?.id || null, slaDeadline
        ]
      );
    } else {
      await execute(
        `INSERT INTO complaints (
          id, tracking_id, citizen_id, title, description, category, department_id,
          priority, status, area_type, district_id, taluk, hobli, locality_name, local_body, ward,
          address_landmark, latitude, longitude, ai_classification, ai_image_analysis,
          duplicate_of_id, assigned_officer_id, sla_deadline, is_demo
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,'Submitted',$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,0
        )`,
        [
          id, trackingId, req.user.id, String(title).trim(), String(description).trim(),
          category || aiClass.predictedCategory, dept.id, chosenPriority,
          areaType === 'rural' ? 'rural' : 'urban', district.id, taluk, hobli, localityName, localBody, ward,
          addressLandmark, lat, lng, JSON.stringify(aiClass), imageAnalysis ? JSON.stringify(imageAnalysis) : null,
          duplicateOfId || null, matchingOfficer?.id || null, slaDeadline
        ]
      );
    }

    for (const file of files) {
      await execute(
        `INSERT INTO complaint_media (id, complaint_id, uploaded_by, media_stage, media_type, file_path, original_name, mime_type, size_bytes)
         VALUES ($1,$2,$3,'evidence',$4,$5,$6,$7,$8)`,
        [
          crypto.randomUUID(),
          id,
          req.user.id,
          file.mimetype.startsWith('video/') ? 'video' : 'image',
          file.filename,
          file.originalname,
          file.mimetype,
          file.size
        ]
      );
    }

    await execute(
      `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks)
       VALUES ($1,$2,NULL,'Submitted',$3,$4)`,
      [crypto.randomUUID(), id, req.user.id, `Filed for ${localityName} (${localBody})`]
    );

    // Notify citizen & assigned officer
    await execute(
      `INSERT INTO notifications (id, user_id, complaint_id, title, message)
       VALUES ($1,$2,$3,$4,$5)`,
      [crypto.randomUUID(), req.user.id, id, `Complaint Registered: ${trackingId}`, `Your grievance has been routed to ${dept.name_en}.`]
    );
    if (matchingOfficer) {
      await execute(
        `INSERT INTO notifications (id, user_id, complaint_id, title, message)
         VALUES ($1,$2,$3,$4,$5)`,
        [crypto.randomUUID(), matchingOfficer.id, id, `New ${chosenPriority} Grievance: ${trackingId}`, `${title} — ${localityName}, ${district.name_en}`]
      );
    }

    const created = await queryOne(
      `SELECT c.*, d.name_en AS district_name, dept.name_en AS department_name, dept.code AS department_code,
              u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone
       FROM complaints c
       JOIN districts d ON d.id = c.district_id
       JOIN departments dept ON dept.id = c.department_id
       LEFT JOIN users u ON u.id = c.citizen_id
       WHERE c.id = $1`,
      [id]
    );
    const mediaRows = await queryAll('SELECT * FROM complaint_media WHERE complaint_id = $1', [id]);
    const historyRows = await queryAll('SELECT * FROM complaint_status_history WHERE complaint_id = $1', [id]);

    res.status(201).json({
      complaint: formatComplaint(created, req.user, mediaRows, historyRows),
      potentialDuplicates: duplicates
    });
  } catch (err) {
    next(err);
  }
});

// Officer / Admin action: update status, assign field worker, upload before/after photos, add resolution notes
router.patch(
  '/:id/officer',
  requireAuth,
  requireRole('officer', 'admin'),
  upload.fields([
    { name: 'beforePhoto', maxCount: 2 },
    { name: 'afterPhoto', maxCount: 2 }
  ]),
  async (req, res, next) => {
    try {
      const complaint = await queryOne('SELECT * FROM complaints WHERE id = $1', [req.params.id]);
      if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

      if (
        req.user.role === 'officer' &&
        req.user.department_id &&
        req.user.department_id !== complaint.department_id
      ) {
        return res.status(403).json({ error: 'You can only manage complaints for your assigned department.' });
      }

      const { status, fieldWorkerName, fieldWorkerPhone, resolutionNotes } = req.body || {};
      const nextStatus = status || complaint.status;

      if (status && status !== complaint.status) {
        const allowed = VALID_TRANSITIONS[complaint.status] || [];
        if (!allowed.includes(status)) {
          return res.status(400).json({
            error: `Invalid transition from ${complaint.status} to ${status}. Allowed: ${allowed.join(', ')}`
          });
        }
      }

      const resolvedAt =
        nextStatus === 'Resolved' ? new Date().toISOString() : complaint.resolved_at;

      await execute(
        `UPDATE complaints
         SET status = $1,
             assigned_officer_id = COALESCE(assigned_officer_id, $2),
             field_worker_name = COALESCE($3, field_worker_name),
             field_worker_phone = COALESCE($4, field_worker_phone),
             resolution_notes = COALESCE($5, resolution_notes),
             resolved_at = $6,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $7`,
        [
          nextStatus,
          req.user.id,
          fieldWorkerName || null,
          fieldWorkerPhone || null,
          resolutionNotes || null,
          resolvedAt,
          complaint.id
        ]
      );

      const beforeFiles = req.files?.beforePhoto || [];
      const afterFiles = req.files?.afterPhoto || [];
      for (const f of beforeFiles) {
        await execute(
          `INSERT INTO complaint_media (id, complaint_id, uploaded_by, media_stage, media_type, file_path, original_name, mime_type, size_bytes)
           VALUES ($1,$2,$3,'before','image',$4,$5,$6,$7)`,
          [crypto.randomUUID(), complaint.id, req.user.id, f.filename, f.originalname, f.mimetype, f.size]
        );
      }
      for (const f of afterFiles) {
        await execute(
          `INSERT INTO complaint_media (id, complaint_id, uploaded_by, media_stage, media_type, file_path, original_name, mime_type, size_bytes)
           VALUES ($1,$2,$3,'after','image',$4,$5,$6,$7)`,
          [crypto.randomUUID(), complaint.id, req.user.id, f.filename, f.originalname, f.mimetype, f.size]
        );
      }

      if (status && status !== complaint.status || resolutionNotes || fieldWorkerName) {
        const remarkParts = [];
        if (fieldWorkerName) remarkParts.push(`Field Worker: ${fieldWorkerName}`);
        if (resolutionNotes) remarkParts.push(resolutionNotes);
        await execute(
          `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            crypto.randomUUID(),
            complaint.id,
            complaint.status,
            nextStatus,
            req.user.id,
            remarkParts.join(' — ') || `Status updated to ${nextStatus}`
          ]
        );
      }

      if (complaint.citizen_id) {
        await execute(
          `INSERT INTO notifications (id, user_id, complaint_id, title, message)
           VALUES ($1,$2,$3,$4,$5)`,
          [
            crypto.randomUUID(),
            complaint.citizen_id,
            complaint.id,
            `Status Update (${complaint.tracking_id}): ${nextStatus}`,
            resolutionNotes || `Your complaint moved to ${nextStatus}.`
          ]
        );
      }

      const updated = await queryOne(
        `SELECT c.*, d.name_en AS district_name, dept.name_en AS department_name, dept.code AS department_code,
                u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone, off.full_name AS officer_name
         FROM complaints c
         JOIN districts d ON d.id = c.district_id
         JOIN departments dept ON dept.id = c.department_id
         LEFT JOIN users u ON u.id = c.citizen_id
         LEFT JOIN users off ON off.id = c.assigned_officer_id
         WHERE c.id = $1`,
        [complaint.id]
      );
      const mediaRows = await queryAll('SELECT * FROM complaint_media WHERE complaint_id = $1', [complaint.id]);
      const historyRows = await queryAll('SELECT * FROM complaint_status_history WHERE complaint_id = $1 ORDER BY created_at ASC', [complaint.id]);

      res.json({ complaint: formatComplaint(updated, req.user, mediaRows, historyRows) });
    } catch (err) {
      next(err);
    }
  }
);

// Citizen verifies and rates a Resolved complaint -> Citizen Verified
router.post('/:id/rate', requireAuth, async (req, res, next) => {
  try {
    const { rating, feedback = '' } = req.body || {};
    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    }

    const complaint = await queryOne('SELECT * FROM complaints WHERE id = $1', [req.params.id]);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });
    if (complaint.citizen_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the reporting citizen can rate this complaint.' });
    }
    if (!['Resolved', 'Citizen Verified'].includes(complaint.status)) {
      return res.status(400).json({ error: 'Only resolved complaints can be rated.' });
    }

    await execute(
      `UPDATE complaints
       SET status = 'Citizen Verified', citizen_rating = $1, citizen_feedback = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [numRating, String(feedback).trim(), complaint.id]
    );

    await execute(
      `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks)
       VALUES ($1,$2,$3,'Citizen Verified',$4,$5)`,
      [crypto.randomUUID(), complaint.id, complaint.status, req.user.id, `Citizen rated ${numRating}/5: ${feedback || 'Verified resolved'}`]
    );

    res.json({ success: true, status: 'Citizen Verified', rating: numRating });
  } catch (err) {
    next(err);
  }
});

// Citizen reopens unsatisfactory complaint -> Reopened
router.post('/:id/reopen', requireAuth, async (req, res, next) => {
  try {
    const { reason } = req.body || {};
    if (!reason || String(reason).trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a reason for reopening (min 5 characters).' });
    }

    const complaint = await queryOne('SELECT * FROM complaints WHERE id = $1', [req.params.id]);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });
    if (complaint.citizen_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the reporting citizen can reopen this complaint.' });
    }
    if (!['Resolved', 'Citizen Verified'].includes(complaint.status)) {
      return res.status(400).json({ error: 'Only resolved complaints can be reopened.' });
    }

    await execute(
      `UPDATE complaints
       SET status = 'Reopened', reopen_reason = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [String(reason).trim(), complaint.id]
    );

    await execute(
      `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks)
       VALUES ($1,$2,$3,'Reopened',$4,$5)`,
      [crypto.randomUUID(), complaint.id, complaint.status, req.user.id, `Reopened by citizen: ${String(reason).trim()}`]
    );

    if (complaint.assigned_officer_id) {
      await execute(
        `INSERT INTO notifications (id, user_id, complaint_id, title, message)
         VALUES ($1,$2,$3,$4,$5)`,
        [crypto.randomUUID(), complaint.assigned_officer_id, complaint.id, `Complaint Reopened: ${complaint.tracking_id}`, String(reason).trim()]
      );
    }

    res.json({ success: true, status: 'Reopened' });
  } catch (err) {
    next(err);
  }
});

export default router;
