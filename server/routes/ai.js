import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import {
  classifyComplaintText,
  detectDuplicateComplaints,
  analyzeUploadedImage
} from '../services/aiService.js';

const router = express.Router();
const JAVA_URL = process.env.JAVA_SERVICE_URL || 'http://127.0.0.1:8085';

const TMP_DIR = path.join(process.cwd(), 'uploads', 'ai-temp');
fs.mkdirSync(TMP_DIR, { recursive: true });

const upload = multer({
  dest: TMP_DIR,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) return cb(null, true);
    cb(new Error('Only image files are supported for AI visual analysis.'));
  }
});

async function callJavaService(endpoint, payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${JAVA_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

router.post('/classify', async (req, res, next) => {
  try {
    const { title = '', description = '', areaType = 'urban', latitude, longitude } = req.body || {};

    const javaResult = await callJavaService('/java/ai/classify', { title, description, areaType });
    const classification = javaResult?.suggestedDepartmentId
      ? javaResult
      : classifyComplaintText({ title, description, areaType });

    const duplicates = await detectDuplicateComplaints({
      title,
      description,
      latitude,
      longitude,
      departmentId: classification.suggestedDepartmentId
    });

    res.json({ classification, duplicates });
  } catch (err) {
    next(err);
  }
});

router.post('/analyze-image', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach an image to analyze.' });
    }

    const base64 = fs.readFileSync(req.file.path).toString('base64');
    const javaAnalysis = await callJavaService('/java/ai/analyze-image', {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      base64
    });

    const analysis = javaAnalysis?.detectedIssue
      ? javaAnalysis
      : await analyzeUploadedImage(req.file.path, req.file.originalname, req.file.mimetype);

    fs.unlink(req.file.path, () => {});
    res.json({ analysis });
  } catch (err) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    next(err);
  }
});

export default router;
