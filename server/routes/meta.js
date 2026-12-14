import express from 'express';
import { queryAll, queryOne } from '../db/database.js';
import {
  KARNATAKA_DISTRICTS,
  KARNATAKA_BORDER_COORDS,
  getDistrictHierarchy
} from '../data/karnatakaGeo.js';

const router = express.Router();

router.get('/districts', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM districts ORDER BY name_en ASC');
    const counts = await queryAll(
      `SELECT district_id,
              COUNT(*) AS total,
              SUM(CASE WHEN status IN ('Resolved','Citizen Verified') THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN status IN ('Assigned','In Progress','Verified') THEN 1 ELSE 0 END) AS in_progress,
              SUM(CASE WHEN status IN ('Submitted','Reopened') THEN 1 ELSE 0 END) AS pending
       FROM complaints
       GROUP BY district_id`
    );
    const countMap = new Map(counts.map((c) => [c.district_id, c]));

    const enriched = rows.map((r) => {
      const c = countMap.get(r.id) || {};
      return {
        id: r.id,
        nameEn: r.name_en,
        nameKn: r.name_kn,
        region: r.region,
        hqName: r.hq_name,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        population: Number(r.population || 0),
        isActive: Boolean(r.is_active),
        stats: {
          total: Number(c.total || 0),
          resolved: Number(c.resolved || 0),
          inProgress: Number(c.in_progress || 0),
          pending: Number(c.pending || 0)
        }
      };
    });

    res.json({
      districts: enriched,
      borderCoords: KARNATAKA_BORDER_COORDS,
      totalCount: enriched.length
    });
  } catch (err) {
    next(err);
  }
});

router.get('/districts/:id/hierarchy', (req, res) => {
  const hierarchy = getDistrictHierarchy(req.params.id);
  if (!hierarchy) {
    return res.status(404).json({ error: 'District not found.' });
  }
  res.json(hierarchy);
});

router.get('/departments', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM departments ORDER BY name_en ASC');
    const counts = await queryAll(
      `SELECT department_id,
              COUNT(*) AS total,
              SUM(CASE WHEN status IN ('Resolved','Citizen Verified') THEN 1 ELSE 0 END) AS resolved
       FROM complaints
       GROUP BY department_id`
    );
    const countMap = new Map(counts.map((c) => [c.department_id, c]));

    const departments = rows.map((d) => {
      const c = countMap.get(d.id) || {};
      return {
        id: d.id,
        code: d.code,
        nameEn: d.name_en,
        nameKn: d.name_kn,
        descriptionEn: d.description_en,
        descriptionKn: d.description_kn,
        category: d.category,
        slaHours: Number(d.sla_hours),
        helpline: d.helpline,
        icon: d.icon,
        accentColor: d.accent_color,
        isActive: Boolean(d.is_active),
        stats: {
          total: Number(c.total || 0),
          resolved: Number(c.resolved || 0)
        }
      };
    });

    res.json({ departments });
  } catch (err) {
    next(err);
  }
});

router.get('/overview', async (_req, res, next) => {
  try {
    const totals = await queryOne(
      `SELECT
        COUNT(*) AS total_complaints,
        SUM(CASE WHEN status IN ('Submitted', 'Verified', 'Reopened') THEN 1 ELSE 0 END) AS pending_count,
        SUM(CASE WHEN status IN ('Assigned', 'In Progress') THEN 1 ELSE 0 END) AS in_progress_count,
        SUM(CASE WHEN status IN ('Resolved', 'Citizen Verified') THEN 1 ELSE 0 END) AS resolved_count,
        SUM(CASE WHEN area_type = 'rural' THEN 1 ELSE 0 END) AS rural_count,
        SUM(CASE WHEN area_type = 'urban' THEN 1 ELSE 0 END) AS urban_count,
        SUM(CASE WHEN is_escalated = TRUE THEN 1 ELSE 0 END) AS escalated_count,
        SUM(CASE WHEN is_demo = TRUE THEN 1 ELSE 0 END) AS demo_count
       FROM complaints`
    );

    const distCount = await queryOne('SELECT COUNT(*) AS cnt FROM districts WHERE is_active = TRUE');
    const projects = await queryAll(
      `SELECT p.*, d.name_en AS district_name, dept.name_en AS department_name
       FROM public_projects p
       JOIN districts d ON d.id = p.district_id
       JOIN departments dept ON dept.id = p.department_id
       ORDER BY p.completion_date DESC`
    );

    res.json({
      kpis: {
        totalComplaints: Number(totals?.total_complaints || 0),
        pending: Number(totals?.pending_count || 0),
        inProgress: Number(totals?.in_progress_count || 0),
        resolved: Number(totals?.resolved_count || 0),
        ruralCount: Number(totals?.rural_count || 0),
        urbanCount: Number(totals?.urban_count || 0),
        escalatedCount: Number(totals?.escalated_count || 0),
        districtsCovered: Number(distCount?.cnt || KARNATAKA_DISTRICTS.length),
        includesDemoData: Number(totals?.demo_count || 0) > 0
      },
      projects: projects.map((p) => ({
        id: p.id,
        titleEn: p.title_en,
        titleKn: p.title_kn,
        departmentId: p.department_id,
        departmentName: p.department_name,
        districtId: p.district_id,
        districtName: p.district_name,
        localityName: p.locality_name,
        areaType: p.area_type,
        budgetLakhs: Number(p.budget_lakhs),
        completionDate: p.completion_date,
        latitude: Number(p.latitude),
        longitude: Number(p.longitude),
        summaryEn: p.summary_en,
        isDemo: Boolean(p.is_demo)
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reverse-geocode', async (req, res) => {
  const { lat = '12.9716', lng = '77.5946' } = req.query;
  const javaUrl = process.env.JAVA_SERVICE_URL || 'http://127.0.0.1:8085';
  try {
    const resp = await fetch(`${javaUrl}/java/geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
    if (resp.ok) {
      return res.json(await resp.json());
    }
  } catch {
    // fallback below
  }
  return res.json({
    source: 'Local Coordinate Resolver',
    formattedAddress: `Karnataka, India (${lat}, ${lng})`,
    lat: Number(lat),
    lng: Number(lng)
  });
});

router.get('/places', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const javaUrl = process.env.JAVA_SERVICE_URL || 'http://127.0.0.1:8085';
  try {
    const resp = await fetch(`${javaUrl}/java/geo/places?q=${encodeURIComponent(q)}`);
    if (resp.ok) {
      const data = await resp.json();
      if (data.raw?.places) {
        return res.json({
          source: data.source,
          places: data.raw.places.map((p) => ({
            name: p.displayName?.text || p.formattedAddress,
            address: p.formattedAddress,
            lat: p.location?.latitude,
            lng: p.location?.longitude
          }))
        });
      }
      return res.json(data);
    }
  } catch {
    // fallback below
  }
  return res.json({ source: 'Local Fallback', places: [] });
});

router.post('/geolocate', async (_req, res) => {
  const javaUrl = process.env.JAVA_SERVICE_URL || 'http://127.0.0.1:8085';
  try {
    const resp = await fetch(`${javaUrl}/java/geo/geolocate`, { method: 'POST' });
    if (resp.ok) return res.json(await resp.json());
  } catch {
    // fallback below
  }
  return res.json({ source: 'Local Fallback', data: { location: { lat: 12.9716, lng: 77.5946 }, accuracy: 5000 } });
});

router.get('/maps-config', (_req, res) => {
  const key = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  res.json({
    googleMapsConfigured: Boolean(key),
    googleMapsApiKey: key || null
  });
});

export default router;
