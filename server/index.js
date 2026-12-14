import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { seedDatabaseIfEmpty } from './db/seed.js';
import { getDbMode } from './db/database.js';
import authRoutes from './routes/auth.js';
import metaRoutes from './routes/meta.js';
import complaintRoutes from './routes/complaints.js';
import aiRoutes from './routes/ai.js';
import adminRoutes from './routes/admin.js';
import notificationRoutes from './routes/notifications.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', apiLimiter);

app.get('/api/health', async (_req, res) => {
  const javaUrl = process.env.JAVA_SERVICE_URL || 'http://127.0.0.1:8085';
  let javaEngine = { status: 'offline' };
  try {
    const resp = await fetch(`${javaUrl}/java/health`);
    if (resp.ok) javaEngine = await resp.json();
  } catch {
    javaEngine = { status: 'offline' };
  }

  res.json({
    status: 'ok',
    service: 'Karnataka CivicConnect API',
    databaseMode: getDbMode(),
    javaEngine,
    disclaimer: 'Independent Civic Technology Project — Not an official government portal',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Serve built frontend in production if client/dist exists
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({
    error: err.message || 'Internal server error'
  });
});

await seedDatabaseIfEmpty();

app.listen(PORT, () => {
  console.log(`[Server] Karnataka CivicConnect running on http://localhost:${PORT} (DB: ${getDbMode()})`);
});
