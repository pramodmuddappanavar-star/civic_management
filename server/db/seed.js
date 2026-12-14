import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { initDatabase, queryOne, execute, getDbMode } from './database.js';
import { KARNATAKA_DISTRICTS } from '../data/karnatakaGeo.js';
import { DEPARTMENTS } from '../data/departments.js';

function uid() {
  return crypto.randomUUID();
}

export async function seedDatabaseIfEmpty() {
  await initDatabase();

  // Upsert all 31 Karnataka districts
  for (const d of KARNATAKA_DISTRICTS) {
    const existing = await queryOne('SELECT id FROM districts WHERE id = $1', [d.id]);
    if (!existing) {
      if (getDbMode() === 'postgres') {
        await execute(
          `INSERT INTO districts (id, name_en, name_kn, region, hq_name, latitude, longitude, geom, population, is_active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,ST_SetSRID(ST_MakePoint($7,$6),4326)::geography,$8,TRUE)`,
          [d.id, d.nameEn, d.nameKn, d.region, d.hq, d.lat, d.lng, d.population]
        );
      } else {
        await execute(
          `INSERT INTO districts (id, name_en, name_kn, region, hq_name, latitude, longitude, population, is_active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1)`,
          [d.id, d.nameEn, d.nameKn, d.region, d.hq, d.lat, d.lng, d.population]
        );
      }
    }
  }

  // Upsert all 17 Government Departments
  for (const dept of DEPARTMENTS) {
    const existing = await queryOne('SELECT id FROM departments WHERE id = $1', [dept.id]);
    if (!existing) {
      await execute(
        `INSERT INTO departments (id, code, name_en, name_kn, description_en, description_kn, category, sla_hours, helpline, icon, accent_color, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          dept.id,
          dept.code,
          dept.nameEn,
          dept.nameKn,
          dept.descriptionEn,
          dept.descriptionKn,
          dept.category,
          dept.slaHours,
          dept.helpline,
          dept.icon,
          dept.accentColor,
          getDbMode() === 'postgres' ? true : 1
        ]
      );
    }
  }

  // Check if users already seeded
  const existingUsers = await queryOne('SELECT COUNT(*) as cnt FROM users');
  if (Number(existingUsers?.cnt || 0) > 0) {
    return;
  }

  const demoPass = bcrypt.hashSync('Karnataka@2026', 10);
  const citizenId = uid();
  const citizenRuralId = uid();
  const officerPwdId = uid();
  const officerWaterId = uid();
  const officerMunicipalId = uid();
  const officerRdprId = uid();
  const adminId = uid();

  const users = [
    [citizenId, 'Ananya Gowda (Demo Citizen)', 'citizen@civicconnect.ka.demo', '+91-98450-11223', demoPass, 'citizen', 'en', null, 'bengaluru-urban'],
    [citizenRuralId, 'Basavaraj Patil (Demo Rural Citizen)', 'rural.citizen@civicconnect.ka.demo', '+91-94480-55667', demoPass, 'citizen', 'kn', null, 'belagavi'],
    [officerPwdId, 'Er. Mahesh Kulkarni (PWD Officer)', 'officer.pwd@civicconnect.ka.demo', '+91-80-2221-4001', demoPass, 'officer', 'en', 'pwd', 'bengaluru-urban'],
    [officerWaterId, 'Kavitha Rao (Water Supply Officer)', 'officer.water@civicconnect.ka.demo', '+91-821-244-2200', demoPass, 'officer', 'en', 'water', 'mysuru'],
    [officerMunicipalId, 'Suresh Shetty (Municipal Officer)', 'officer.municipal@civicconnect.ka.demo', '+91-824-222-3300', demoPass, 'officer', 'en', 'municipal', 'dakshina-kannada'],
    [officerRdprId, 'Sharanappa Desai (RDPR Officer)', 'officer.rdpr@civicconnect.ka.demo', '+91-8472-220-110', demoPass, 'officer', 'kn', 'rdpr', 'kalaburagi'],
    [adminId, 'Dr. Nandini Murthy (State Admin Demo)', 'admin@civicconnect.ka.demo', '+91-80-2225-9900', demoPass, 'admin', 'en', null, null]
  ];

  for (const u of users) {
    await execute(
      `INSERT INTO users (id, full_name, email, phone, password_hash, role, preferred_language, department_id, district_id, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [...u, getDbMode() === 'postgres' ? true : 1]
    );
  }

  const now = Date.now();
  const hoursFromNow = (h) => new Date(now + h * 3600 * 1000).toISOString();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

  const demoComplaints = [
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100101',
      citizenId,
      title: 'Deep crater pothole near Yelahanka New Town Bus Terminus',
      description: 'Multiple water-filled potholes along the 80ft road causing two-wheeler skids and heavy morning congestion.',
      category: 'Road & Pothole',
      departmentId: 'pwd',
      priority: 'High',
      status: 'In Progress',
      areaType: 'urban',
      districtId: 'bengaluru-urban',
      taluk: 'Bengaluru North',
      hobli: 'Yelahanka',
      localityName: 'Yelahanka New Town',
      localBody: 'BBMP Yelahanka Zone',
      ward: 'Ward 1 - Kempegowda',
      addressLandmark: 'Opposite Yelahanka Mother Dairy Circle',
      lat: 13.1007,
      lng: 77.5963,
      assignedOfficerId: officerPwdId,
      fieldWorkerName: 'Ramesh Naik (Junior Engineer)',
      fieldWorkerPhone: '+91-99001-33445',
      resolutionNotes: 'Cold-mix patching crew mobilized; milling scheduled tonight.',
      isEscalated: false,
      slaDeadline: hoursFromNow(18),
      createdAt: hoursAgo(30)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100102',
      citizenId: citizenRuralId,
      title: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಕುಡಿಯುವ ನೀರಿನ ಪೈಪ್‌ಲೈನ್ ಸೋರಿಕೆ (Drinking water pipeline burst in Sambra village)',
      description: 'Main overhead tank feeder pipe ruptured near Sambra primary school road, wasting clean water and flooding lane.',
      category: 'Water Leakage',
      departmentId: 'water',
      priority: 'Critical',
      status: 'Assigned',
      areaType: 'rural',
      districtId: 'belagavi',
      taluk: 'Belagavi',
      hobli: 'Kakati',
      localityName: 'Sambra',
      localBody: 'Sambra Gram Panchayat',
      ward: 'Ward 1 - Sambra',
      addressLandmark: 'Near Government Higher Primary School, Sambra',
      lat: 15.8622,
      lng: 74.6149,
      assignedOfficerId: officerWaterId,
      fieldWorkerName: 'Mallikarjun Hosamani',
      fieldWorkerPhone: '+91-98455-77889',
      resolutionNotes: null,
      isEscalated: true,
      escalatedReason: 'SLA overdue (>24h critical water leakage in rural ward)',
      slaDeadline: hoursAgo(6),
      createdAt: hoursAgo(34)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100103',
      citizenId,
      title: 'Overflowing solid waste bin & clogged stormwater drain at Kadri Park',
      description: 'Uncollected segregated waste for 3 days near Kadri Kambala crossroad causing foul odour before monsoon showers.',
      category: 'Garbage & Sanitation',
      departmentId: 'municipal',
      priority: 'High',
      status: 'Resolved',
      areaType: 'urban',
      districtId: 'dakshina-kannada',
      taluk: 'Mangaluru',
      hobli: 'Surathkal',
      localityName: 'Kadri',
      localBody: 'Mangaluru City Corporation',
      ward: 'Ward 32 - Kadri',
      addressLandmark: 'Kadri Park East Gate',
      lat: 12.8891,
      lng: 74.8547,
      assignedOfficerId: officerMunicipalId,
      fieldWorkerName: 'Prakash Poojary (Sanitation Supervisor)',
      fieldWorkerPhone: '+91-97412-88990',
      resolutionNotes: 'Cleared accumulated waste, jetted stormwater culvert and deployed twin smart bins.',
      citizenRating: 5,
      citizenFeedback: 'Resolved within 14 hours. Area is clean now.',
      isEscalated: false,
      slaDeadline: hoursFromNow(10),
      resolvedAt: hoursAgo(5),
      createdAt: hoursAgo(22)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100104',
      citizenId: citizenRuralId,
      title: 'Rural solar streetlights non-functional on Kamalapur Panchayat road',
      description: '12 LED solar streetlight poles along Kamalapur village approach road have dead batteries for two weeks.',
      category: 'Electricity & Streetlight',
      departmentId: 'rdpr',
      priority: 'Medium',
      status: 'Verified',
      areaType: 'rural',
      districtId: 'kalaburagi',
      taluk: 'Kalaburagi',
      hobli: 'Pattan',
      localityName: 'Kamalapur',
      localBody: 'Kamalapur Gram Panchayat',
      ward: 'Ward 1 - Bus Stand',
      addressLandmark: 'Kamalapur Bus Stand to PHC Road',
      lat: 17.5681,
      lng: 76.9889,
      assignedOfficerId: officerRdprId,
      fieldWorkerName: null,
      fieldWorkerPhone: null,
      resolutionNotes: null,
      isEscalated: false,
      slaDeadline: hoursFromNow(28),
      createdAt: hoursAgo(20)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100105',
      citizenId,
      title: 'Transformer spark & frequent voltage drop in Vijayanagar 1st Stage',
      description: 'Distribution transformer near Water Tank Circle sparks during evening peak hours.',
      category: 'Electricity & Streetlight',
      departmentId: 'electricity',
      priority: 'Critical',
      status: 'Submitted',
      areaType: 'urban',
      districtId: 'mysuru',
      taluk: 'Mysuru',
      hobli: 'Kasaba Mysuru',
      localityName: 'Vijayanagar',
      localBody: 'Mysuru City Corporation',
      ward: 'Ward 20 - Vijayanagar 1st Stage',
      addressLandmark: 'High Tension Line Road, Vijayanagar',
      lat: 12.3264,
      lng: 76.6191,
      assignedOfficerId: null,
      isEscalated: true,
      escalatedReason: 'Critical fire/electrical hazard exceeding 12h ESCOM SLA',
      slaDeadline: hoursAgo(3),
      createdAt: hoursAgo(16)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100106',
      citizenId: citizenRuralId,
      title: 'Damaged culvert bridge connecting Hampi-Kaddirampura farmers road',
      description: 'Heavy rain washed away side retaining wall of village culvert; tractors unable to cross safely.',
      category: 'Road & Pothole',
      departmentId: 'pwd',
      priority: 'High',
      status: 'Citizen Verified',
      areaType: 'rural',
      districtId: 'vijayanagara',
      taluk: 'Hosapete',
      hobli: 'Kamalapura',
      localityName: 'Hampi',
      localBody: 'Hampi Gram Panchayat',
      ward: 'Ward 2 - Kaddirampura',
      addressLandmark: 'Kaddirampura Canal Culvert',
      lat: 15.3350,
      lng: 76.4600,
      assignedOfficerId: officerPwdId,
      fieldWorkerName: 'Venkatesh Reddy',
      fieldWorkerPhone: '+91-94482-99100',
      resolutionNotes: 'Concrete wing wall reconstructed and safety barricades installed.',
      citizenRating: 5,
      citizenFeedback: 'Excellent repair before harvest transport.',
      isEscalated: false,
      slaDeadline: hoursFromNow(12),
      resolvedAt: hoursAgo(10),
      createdAt: hoursAgo(72)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100107',
      citizenId,
      title: 'Primary Health Centre vaccine cold-chain backup generator fault',
      description: 'PHC backup DG set in Kumsi is failing auto-start during grid outages.',
      category: 'Healthcare Facility',
      departmentId: 'health',
      priority: 'High',
      status: 'In Progress',
      areaType: 'rural',
      districtId: 'shivamogga',
      taluk: 'Shivamogga',
      hobli: 'Kumsi',
      localityName: 'Kumsi',
      localBody: 'Kumsi Gram Panchayat',
      ward: 'Ward 1 - Kumsi Main',
      addressLandmark: 'Kumsi Government PHC',
      lat: 14.0586,
      lng: 75.3997,
      assignedOfficerId: null,
      fieldWorkerName: 'Biomedical Tech Team',
      fieldWorkerPhone: '+91-94490-12121',
      resolutionNotes: 'Battery bank replaced, load testing underway.',
      isEscalated: false,
      slaDeadline: hoursFromNow(8),
      createdAt: hoursAgo(18)
    },
    {
      id: uid(),
      trackingId: 'KA-CC-2026-100108',
      citizenId,
      title: 'Government school roof leakage in Urdigere village',
      description: 'Classroom ceiling leaks during rain; students shifted temporarily.',
      category: 'Education Infrastructure',
      departmentId: 'education',
      priority: 'Medium',
      status: 'Submitted',
      areaType: 'rural',
      districtId: 'tumakuru',
      taluk: 'Tumakuru',
      hobli: 'Kyathsandra',
      localityName: 'Urdigere',
      localBody: 'Urdigere Gram Panchayat',
      ward: 'Ward 1 - Urdigere',
      addressLandmark: 'GHPS Urdigere',
      lat: 13.3324,
      lng: 77.2133,
      isEscalated: false,
      slaDeadline: hoursFromNow(48),
      createdAt: hoursAgo(10)
    }
  ];

  for (const c of demoComplaints) {
    const aiClass = JSON.stringify({
      suggestedDepartment: c.departmentId,
      predictedCategory: c.category,
      suggestedPriority: c.priority,
      confidence: 0.92,
      source: 'Demo Seed Classification'
    });

    if (getDbMode() === 'postgres') {
      await execute(
        `INSERT INTO complaints (
          id, tracking_id, citizen_id, title, description, category, department_id,
          priority, status, area_type, district_id, taluk, hobli, locality_name, local_body, ward,
          address_landmark, latitude, longitude, geom, ai_classification,
          assigned_officer_id, field_worker_name, field_worker_phone, resolution_notes,
          citizen_rating, citizen_feedback, is_escalated, escalated_reason,
          sla_deadline, resolved_at, is_demo, created_at, updated_at
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,
          ST_SetSRID(ST_MakePoint($19,$18),4326)::geography,$20::jsonb,
          $21,$22,$23,$24,$25,$26,$27,$28,$29,$30,TRUE,$31,$31
        )`,
        [
          c.id, c.trackingId, c.citizenId, c.title, c.description, c.category, c.departmentId,
          c.priority, c.status, c.areaType, c.districtId, c.taluk, c.hobli, c.localityName, c.localBody, c.ward,
          c.addressLandmark, c.lat, c.lng, aiClass,
          c.assignedOfficerId || null, c.fieldWorkerName || null, c.fieldWorkerPhone || null, c.resolutionNotes || null,
          c.citizenRating || null, c.citizenFeedback || null, c.isEscalated, c.escalatedReason || null,
          c.slaDeadline, c.resolvedAt || null, c.createdAt
        ]
      );
    } else {
      await execute(
        `INSERT INTO complaints (
          id, tracking_id, citizen_id, title, description, category, department_id,
          priority, status, area_type, district_id, taluk, hobli, locality_name, local_body, ward,
          address_landmark, latitude, longitude, ai_classification,
          assigned_officer_id, field_worker_name, field_worker_phone, resolution_notes,
          citizen_rating, citizen_feedback, is_escalated, escalated_reason,
          sla_deadline, resolved_at, is_demo, created_at, updated_at
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
          $21,$22,$23,$24,$25,$26,$27,$28,$29,$30,1,$31,$31
        )`,
        [
          c.id, c.trackingId, c.citizenId, c.title, c.description, c.category, c.departmentId,
          c.priority, c.status, c.areaType, c.districtId, c.taluk, c.hobli, c.localityName, c.localBody, c.ward,
          c.addressLandmark, c.lat, c.lng, aiClass,
          c.assignedOfficerId || null, c.fieldWorkerName || null, c.fieldWorkerPhone || null, c.resolutionNotes || null,
          c.citizenRating || null, c.citizenFeedback || null, c.isEscalated ? 1 : 0, c.escalatedReason || null,
          c.slaDeadline, c.resolvedAt || null, c.createdAt
        ]
      );
    }

    await execute(
      `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [uid(), c.id, null, 'Submitted', c.citizenId, 'Complaint submitted via Karnataka CivicConnect portal', c.createdAt]
    );
    if (c.status !== 'Submitted') {
      await execute(
        `INSERT INTO complaint_status_history (id, complaint_id, from_status, to_status, changed_by, remarks, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [uid(), c.id, 'Submitted', c.status, c.assignedOfficerId || adminId, c.resolutionNotes || `Transitioned to ${c.status}`, hoursAgo(4)]
      );
    }
  }

  // Completed Public Development Projects (shown on Live Map)
  const demoProjects = [
    [uid(), 'Kaveri Smart Drinking Water Micro-Grid (Demo)', 'ಕಾವೇರಿ ಸ್ಮಾರ್ಟ್ ಕುಡಿಯುವ ನೀರು ಯೋಜನೆ', 'water', 'mysuru', 'Nanjangud Town', 'urban', 142.5, '2026-09-15', 12.1194, 76.6806, '24x7 pressurized SCADA-monitored drinking water supply serving 14,500 households.'],
    [uid(), 'Solar Microgrid & Rural Smart Streetlights (Demo)', 'ಗ್ರಾಮೀಣ ಸೌರ ಬೀದಿ ದೀಪ ಯೋಜನೆ', 'rdpr', 'kalaburagi', 'Kamalapur', 'rural', 48.0, '2026-10-02', 17.5612, 76.9791, '180 IoT-enabled solar streetlights installed across 6 Gram Panchayat wards.'],
    [uid(), 'Coastal Stormwater Resilience Drain (Demo)', 'ಕರಾವಳಿ ಮಳೆನೀರು ಚರಂಡಿ ಯೋಜನೆ', 'municipal', 'udupi', 'Manipal', 'urban', 210.0, '2026-08-22', 13.3525, 74.7868, 'Flood-mitigation reinforced box culvert with silt traps and sensor telemetry.'],
    [uid(), 'Malnad Rural All-Weather Bridge (Demo)', 'ಮಲೆನಾಡು ಗ್ರಾಮೀಣ ಸೇತುವೆ', 'pwd', 'shivamogga', 'Kumsi', 'rural', 185.0, '2026-11-05', 14.0411, 75.4122, 'All-weather RCC bridge connecting 4 villages to Taluk headquarters.'],
    [uid(), 'Hampi Heritage Eco-Sanitation Hub (Demo)', 'ಹಂಪಿ ಪರಿಸರ ನೈರ್ಮಲ್ಯ ಕೇಂದ್ರ', 'environment', 'vijayanagara', 'Hampi', 'rural', 64.0, '2026-07-19', 15.3372, 76.4621, 'Zero-discharge solar waste recovery and clean water kiosk near Hampi Bazaar.']
  ];

  for (const p of demoProjects) {
    if (getDbMode() === 'postgres') {
      await execute(
        `INSERT INTO public_projects (id, title_en, title_kn, department_id, district_id, locality_name, area_type, budget_lakhs, completion_date, latitude, longitude, geom, summary_en, is_demo)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,ST_SetSRID(ST_MakePoint($11,$10),4326)::geography,$12,TRUE)`,
        p
      );
    } else {
      await execute(
        `INSERT INTO public_projects (id, title_en, title_kn, department_id, district_id, locality_name, area_type, budget_lakhs, completion_date, latitude, longitude, summary_en, is_demo)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,1)`,
        p
      );
    }
  }

  // Notifications
  await execute(
    `INSERT INTO notifications (id, user_id, complaint_id, title, message, is_read)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [uid(), citizenId, demoComplaints[0].id, 'Complaint In Progress: KA-CC-2026-100101', 'PWD Junior Engineer Ramesh Naik assigned to repair pothole near Yelahanka Circle.', getDbMode() === 'postgres' ? false : 0]
  );
  await execute(
    `INSERT INTO notifications (id, user_id, complaint_id, title, message, is_read)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [uid(), officerPwdId, demoComplaints[0].id, 'New Assignment: KA-CC-2026-100101', 'High priority PWD road repair assigned in Bengaluru North.', getDbMode() === 'postgres' ? false : 0]
  );
  await execute(
    `INSERT INTO notifications (id, user_id, complaint_id, title, message, is_read)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [uid(), adminId, demoComplaints[1].id, 'SLA Escalation Alert: KA-CC-2026-100102', 'Critical water leakage in Belagavi rural ward exceeded 24h SLA.', getDbMode() === 'postgres' ? false : 0]
  );

  console.log('[DB] Demo Karnataka CivicConnect data seeded.');
}
