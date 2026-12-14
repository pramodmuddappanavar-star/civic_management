const STORAGE_KEY = 'ka_civicconnect_static_state_v1';

const DISTRICTS = [
  { id: 'bengaluru-urban', nameEn: 'Bengaluru Urban', nameKn: 'ಬೆಂಗಳೂರು ನಗರ', region: 'Bengaluru', hqName: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  { id: 'bengaluru-rural', nameEn: 'Bengaluru Rural', nameKn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ', region: 'Bengaluru', hqName: 'Doddaballapura', latitude: 13.2927, longitude: 77.5389 },
  { id: 'mysuru', nameEn: 'Mysuru', nameKn: 'ಮೈಸೂರು', region: 'Old Mysuru', hqName: 'Mysuru', latitude: 12.2958, longitude: 76.6394 },
  { id: 'dakshina-kannada', nameEn: 'Dakshina Kannada', nameKn: 'ದಕ್ಷಿಣ ಕನ್ನಡ', region: 'Coastal', hqName: 'Mangaluru', latitude: 12.9141, longitude: 74.8560 },
  { id: 'belagavi', nameEn: 'Belagavi', nameKn: 'ಬೆಳಗಾವಿ', region: 'Kittur Karnataka', hqName: 'Belagavi', latitude: 15.8497, longitude: 74.4977 },
  { id: 'dharwad', nameEn: 'Dharwad', nameKn: 'ಧಾರವಾಡ', region: 'Kittur Karnataka', hqName: 'Dharwad', latitude: 15.4589, longitude: 75.0078 },
  { id: 'kalaburagi', nameEn: 'Kalaburagi', nameKn: 'ಕಲಬುರಗಿ', region: 'Kalyana Karnataka', hqName: 'Kalaburagi', latitude: 17.3297, longitude: 76.8343 },
  { id: 'ballari', nameEn: 'Ballari', nameKn: 'ಬಳ್ಳಾರಿ', region: 'Kalyana Karnataka', hqName: 'Ballari', latitude: 15.1394, longitude: 76.9214 },
  { id: 'vijayanagara', nameEn: 'Vijayanagara', nameKn: 'ವಿಜಯನಗರ', region: 'Kalyana Karnataka', hqName: 'Hosapete', latitude: 15.2689, longitude: 76.3909 },
  { id: 'shivamogga', nameEn: 'Shivamogga', nameKn: 'ಶಿವಮೊಗ್ಗ', region: 'Central', hqName: 'Shivamogga', latitude: 13.9299, longitude: 75.5681 },
  { id: 'tumakuru', nameEn: 'Tumakuru', nameKn: 'ತುಮಕೂರು', region: 'Old Mysuru', hqName: 'Tumakuru', latitude: 13.3379, longitude: 77.1173 },
  { id: 'udupi', nameEn: 'Udupi', nameKn: 'ಉಡುಪಿ', region: 'Coastal', hqName: 'Udupi', latitude: 13.3409, longitude: 74.7421 },
  { id: 'bagalkot', nameEn: 'Bagalkot', nameKn: 'ಬಾಗಲಕೋಟೆ', region: 'Kittur Karnataka', hqName: 'Bagalkot', latitude: 16.1850, longitude: 75.6961 },
  { id: 'bidar', nameEn: 'Bidar', nameKn: 'ಬೀದರ್', region: 'Kalyana Karnataka', hqName: 'Bidar', latitude: 17.9104, longitude: 77.5199 },
  { id: 'chamarajanagar', nameEn: 'Chamarajanagar', nameKn: 'ಚಾಮರಾಜನಗರ', region: 'Old Mysuru', hqName: 'Chamarajanagar', latitude: 11.9261, longitude: 76.9437 },
  { id: 'chikkaballapura', nameEn: 'Chikkaballapura', nameKn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', region: 'Bengaluru', hqName: 'Chikkaballapura', latitude: 13.4355, longitude: 77.7315 },
  { id: 'chikkamagaluru', nameEn: 'Chikkamagaluru', nameKn: 'ಚಿಕ್ಕಮಗಳೂರು', region: 'Central', hqName: 'Chikkamagaluru', latitude: 13.3161, longitude: 75.7720 },
  { id: 'chitradurga', nameEn: 'Chitradurga', nameKn: 'ಚಿತ್ರದುರ್ಗ', region: 'Central', hqName: 'Chitradurga', latitude: 14.2251, longitude: 76.3980 },
  { id: 'davanagere', nameEn: 'Davanagere', nameKn: 'ದಾವಣಗೆರೆ', region: 'Central', hqName: 'Davanagere', latitude: 14.4644, longitude: 75.9218 },
  { id: 'gadag', nameEn: 'Gadag', nameKn: 'ಗದಗ', region: 'Kittur Karnataka', hqName: 'Gadag', latitude: 15.4315, longitude: 75.6355 },
  { id: 'hassan', nameEn: 'Hassan', nameKn: 'ಹಾಸನ', region: 'Old Mysuru', hqName: 'Hassan', latitude: 13.0072, longitude: 76.0962 },
  { id: 'haveri', nameEn: 'Haveri', nameKn: 'ಹಾವೇರಿ', region: 'Kittur Karnataka', hqName: 'Haveri', latitude: 14.7951, longitude: 75.3991 },
  { id: 'kodagu', nameEn: 'Kodagu', nameKn: 'ಕೊಡಗು', region: 'Old Mysuru', hqName: 'Madikeri', latitude: 12.4244, longitude: 75.7382 },
  { id: 'kolar', nameEn: 'Kolar', nameKn: 'ಕೋಲಾರ', region: 'Bengaluru', hqName: 'Kolar', latitude: 13.1362, longitude: 78.1291 },
  { id: 'koppal', nameEn: 'Koppal', nameKn: 'ಕೊಪ್ಪಳ', region: 'Kalyana Karnataka', hqName: 'Koppal', latitude: 15.3478, longitude: 76.1548 },
  { id: 'mandya', nameEn: 'Mandya', nameKn: 'ಮಂಡ್ಯ', region: 'Old Mysuru', hqName: 'Mandya', latitude: 12.5218, longitude: 76.8951 },
  { id: 'raichur', nameEn: 'Raichur', nameKn: 'ರಾಯಚೂರು', region: 'Kalyana Karnataka', hqName: 'Raichur', latitude: 16.2120, longitude: 77.3439 },
  { id: 'ramanagara', nameEn: 'Ramanagara', nameKn: 'ರಾಮನಗರ', region: 'Bengaluru', hqName: 'Ramanagara', latitude: 12.7159, longitude: 77.2814 },
  { id: 'uttara-kannada', nameEn: 'Uttara Kannada', nameKn: 'ಉತ್ತರ ಕನ್ನಡ', region: 'Coastal', hqName: 'Karwar', latitude: 14.8136, longitude: 74.1297 },
  { id: 'vijayapura', nameEn: 'Vijayapura', nameKn: 'ವಿಜಯಪುರ', region: 'Kittur Karnataka', hqName: 'Vijayapura', latitude: 16.8302, longitude: 75.7100 },
  { id: 'yadgir', nameEn: 'Yadgir', nameKn: 'ಯಾದಗಿರಿ', region: 'Kalyana Karnataka', hqName: 'Yadgir', latitude: 16.7702, longitude: 77.1376 }
];

const DEPARTMENTS = [
  { id: 'pwd', code: 'PWD', nameEn: 'Public Works Department (Roads & Bridges)', nameKn: 'ಲೋಕೋಪಯೋಗಿ ಇಲಾಖೆ', descriptionEn: 'State highways, district roads, potholes, culverts and bridges.', descriptionKn: 'ರಾಜ್ಯ ಹೆದ್ದಾರಿಗಳು, ಜಿಲ್ಲಾ ರಸ್ತೆಗಳು ಮತ್ತು ಸೇತುವೆಗಳು.', category: 'Infrastructure', slaHours: 48, helpline: '1800-425-7930', icon: 'Construction', accentColor: '#F59E0B' },
  { id: 'municipal', code: 'DMA', nameEn: 'Municipal Administration & Sanitation', nameKn: 'ಪೌರಾಡಳಿತ ಮತ್ತು ನೈರ್ಮಲ್ಯ ಇಲಾಖೆ', descriptionEn: 'Urban waste collection, stormwater drains and sanitation.', descriptionKn: 'ನಗರ ತ್ಯಾಜ್ಯ ಸಂಗ್ರಹಣೆ ಮತ್ತು ಚರಂಡಿ ನಿರ್ವಹಣೆ.', category: 'Urban Civic', slaHours: 24, helpline: '1533', icon: 'Trash2', accentColor: '#10B981' },
  { id: 'rdpr', code: 'RDPR', nameEn: 'Rural Development & Panchayat Raj', nameKn: 'ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ಮತ್ತು ಪಂಚಾಯತ್ ರಾಜ್', descriptionEn: 'Gram Panchayat roads, village drainage and rural streetlights.', descriptionKn: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ರಸ್ತೆಗಳು ಮತ್ತು ಗ್ರಾಮೀಣ ದೀಪಗಳು.', category: 'Rural Governance', slaHours: 48, helpline: '1800-425-8666', icon: 'Home', accentColor: '#22D3EE' },
  { id: 'water', code: 'WATER', nameEn: 'Water Supply & Sewerage (KUWSDB / BWSSB)', nameKn: 'ಜಲಮಂಡಳಿ ಮತ್ತು ಕುಡಿಯುವ ನೀರು', descriptionEn: 'Drinking water pipelines, borewells and pipe leaks.', descriptionKn: 'ಕುಡಿಯುವ ನೀರಿನ ಕೊಳವೆಗಳು ಮತ್ತು ನೀರಿನ ಸೋರಿಕೆ.', category: 'Utilities', slaHours: 24, helpline: '1916', icon: 'Droplets', accentColor: '#38BDF8' },
  { id: 'electricity', code: 'ESCOM', nameEn: 'Electricity (BESCOM / HESCOM / MESCOM / GESCOM / CESC)', nameKn: 'ವಿದ್ಯುತ್ ಇಲಾಖೆ (ಎಸ್ಕಾಂ)', descriptionEn: 'Power outages, transformers, poles and streetlights.', descriptionKn: 'ವಿದ್ಯುತ್ ಕಡಿತ ಮತ್ತು ಬೀದಿ ದೀಪಗಳು.', category: 'Utilities', slaHours: 12, helpline: '1912', icon: 'Zap', accentColor: '#FACC15' },
  { id: 'health', code: 'HEALTH', nameEn: 'Health & Family Welfare', nameKn: 'ಆರೋಗ್ಯ ಮತ್ತು ಕುಟುಂಬ ಕಲ್ಯಾಣ', descriptionEn: 'PHCs, district hospitals and public health.', descriptionKn: 'ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳು ಮತ್ತು ಆಸ್ಪತ್ರೆಗಳು.', category: 'Social Services', slaHours: 24, helpline: '104', icon: 'HeartPulse', accentColor: '#F43F5E' },
  { id: 'education', code: 'EDU', nameEn: 'School & Higher Education', nameKn: 'ಶಾಲಾ ಮತ್ತು ಉನ್ನತ ಶಿಕ್ಷಣ', descriptionEn: 'Government school infrastructure and classrooms.', descriptionKn: 'ಸರ್ಕಾರಿ ಶಾಲಾ ಕಟ್ಟಡಗಳು ಮತ್ತು ತರಗತಿ ಕೊಠಡಿಗಳು.', category: 'Social Services', slaHours: 72, helpline: '1800-425-3456', icon: 'GraduationCap', accentColor: '#818CF8' },
  { id: 'agriculture', code: 'AGRI', nameEn: 'Agriculture & Horticulture', nameKn: 'ಕೃಷಿ ಮತ್ತು ತೋಟಗಾರಿಕೆ', descriptionEn: 'Raitha Samparka Kendras, canals and fertilizer supply.', descriptionKn: 'ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರಗಳು ಮತ್ತು ನೀರಾವರಿ ಕಾಲುವೆಗಳು.', category: 'Rural Governance', slaHours: 72, helpline: '1800-425-3553', icon: 'Sprout', accentColor: '#4ADE80' },
  { id: 'police', code: 'POLICE', nameEn: 'Karnataka State Police & Traffic', nameKn: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್', descriptionEn: 'Traffic signals, street safety and civic safety.', descriptionKn: 'ಸಂಚಾರ ಸಿಗ್ನಲ್ ಮತ್ತು ನಾಗರಿಕ ಸುರಕ್ಷತೆ.', category: 'Public Safety', slaHours: 12, helpline: '112', icon: 'ShieldAlert', accentColor: '#60A5FA' },
  { id: 'transport', code: 'TRANS', nameEn: 'Transport (KSRTC / BMTC / RTO)', nameKn: 'ಸಾರಿಗೆ ಇಲಾಖೆ', descriptionEn: 'Bus shelters, rural connectivity and signage.', descriptionKn: 'ಬಸ್ ನಿಲ್ದಾಣ ದುರಸ್ತಿ ಮತ್ತು ಗ್ರಾಮೀಣ ಸಾರಿಗೆ.', category: 'Infrastructure', slaHours: 48, helpline: '1800-425-1836', icon: 'Bus', accentColor: '#FB923C' },
  { id: 'forest', code: 'FOREST', nameEn: 'Forest, Ecology & Wildlife', nameKn: 'ಅರಣ್ಯ ಮತ್ತು ವನ್ಯಜೀವಿ', descriptionEn: 'Fallen trees and human-wildlife alerts.', descriptionKn: 'ರಸ್ತೆಗೆ ಬಿದ್ದ ಮರಗಳು ಮತ್ತು ವನ್ಯಜೀವಿ ಸುರಕ್ಷತೆ.', category: 'Environment', slaHours: 24, helpline: '1926', icon: 'Trees', accentColor: '#22C55E' },
  { id: 'revenue', code: 'REV', nameEn: 'Revenue & Land Records', nameKn: 'ಕಂದಾಯ ಮತ್ತು ಭೂ ದಾಖಲೆ', descriptionEn: 'Public land encroachment and calamity relief.', descriptionKn: 'ಸರ್ಕಾರಿ ಭೂಮಿ ಅತಿಕ್ರಮಣ ಮತ್ತು ಪರಿಹಾರ.', category: 'Administration', slaHours: 96, helpline: '1070', icon: 'Landmark', accentColor: '#A78BFA' },
  { id: 'environment', code: 'KSPCB', nameEn: 'Environment & Pollution Control', nameKn: 'ಪರಿಸರ ಮತ್ತು ಮಾಲಿನ್ಯ ನಿಯಂತ್ರಣ', descriptionEn: 'Lake foaming, air and industrial pollution.', descriptionKn: 'ಕೆರೆ ಮಾಲಿನ್ಯ, ವಾಯು ಮತ್ತು ಶಬ್ದ ಮಾಲಿನ್ಯ.', category: 'Environment', slaHours: 48, helpline: '080-25589112', icon: 'Leaf', accentColor: '#14B8A6' },
  { id: 'housing', code: 'HOUSING', nameEn: 'Housing & Slum Development', nameKn: 'ವಸತಿ ಮತ್ತು ಕೊಳೆಗೇರಿ ಅಭಿವೃದ್ಧಿ', descriptionEn: 'Public housing colonies and utilities.', descriptionKn: 'ಸಾರ್ವಜನಿಕ ವಸತಿ ಯೋಜನೆಗಳು ಮತ್ತು ನಿರ್ವಹಣೆ.', category: 'Urban Civic', slaHours: 72, helpline: '080-22215628', icon: 'Building2', accentColor: '#E879F9' },
  { id: 'women-child', code: 'WCD', nameEn: 'Women & Child Welfare', nameKn: 'ಮಹಿಳಾ ಮತ್ತು ಮಕ್ಕಳ ಕಲ್ಯಾಣ', descriptionEn: 'Anganwadi infrastructure and women helpline.', descriptionKn: 'ಅಂಗನವಾಡಿ ಕೇಂದ್ರಗಳು ಮತ್ತು ಮಹಿಳಾ ಸುರಕ್ಷತೆ.', category: 'Social Services', slaHours: 24, helpline: '181', icon: 'Users', accentColor: '#F472B6' },
  { id: 'food-civil', code: 'FCS', nameEn: 'Food & Civil Supplies', nameKn: 'ಆಹಾರ ಮತ್ತು ನಾಗರಿಕ ಸರಬರಾಜು', descriptionEn: 'Fair price shops and ration distribution.', descriptionKn: 'ನ್ಯಾಯಬೆಲೆ ಅಂಗಡಿ ಮತ್ತು ಪಡಿತರ ವಿತರಣೆ.', category: 'Administration', slaHours: 48, helpline: '1967', icon: 'PackageCheck', accentColor: '#FBBF24' },
  { id: 'minor-irrigation', code: 'MI', nameEn: 'Minor Irrigation & Tank Development', nameKn: 'ಸಣ್ಣ ನೀರಾವರಿ ಮತ್ತು ಕೆರೆ ಅಭಿವೃದ್ಧಿ', descriptionEn: 'Village lakes, check dams and feeder canals.', descriptionKn: 'ಗ್ರಾಮೀಣ ಕೆರೆಗಳು ಮತ್ತು ಚೆಕ್ ಡ್ಯಾಂಗಳು.', category: 'Rural Governance', slaHours: 72, helpline: '080-22258561', icon: 'Waves', accentColor: '#06B6D4' }
];

const BORDER_COORDS = [
  [18.45, 77.35], [18.30, 77.65], [17.85, 77.55], [17.45, 77.48], [17.10, 77.42],
  [16.65, 77.45], [16.25, 77.60], [15.90, 77.38], [15.55, 77.15], [15.15, 77.15],
  [14.70, 76.95], [14.35, 77.15], [14.15, 77.48], [13.95, 77.90], [13.55, 78.28],
  [13.15, 78.55], [12.90, 78.30], [12.68, 77.95], [12.30, 77.65], [12.02, 77.45],
  [11.75, 77.18], [11.65, 76.78], [11.82, 76.45], [12.05, 76.10], [12.18, 75.80],
  [12.48, 75.55], [12.65, 75.15], [12.78, 74.88], [13.35, 74.70], [13.95, 74.55],
  [14.55, 74.30], [14.88, 74.10], [15.25, 74.22], [15.55, 74.18], [15.92, 74.28],
  [16.38, 74.38], [16.72, 74.75], [16.95, 75.18], [17.25, 75.85], [17.48, 76.45],
  [17.95, 76.85], [18.35, 77.10], [18.45, 77.35]
];

function getInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // ignore
  }
  const now = Date.now();
  const iso = (h) => new Date(now + h * 3600000).toISOString();
  const initial = {
    users: [
      { id: 'u-cit', fullName: 'Ananya Gowda (Demo Citizen)', email: 'citizen@civicconnect.ka.demo', role: 'citizen', preferredLanguage: 'en', districtId: 'bengaluru-urban', isActive: true },
      { id: 'u-rur', fullName: 'Basavaraj Patil (Demo Rural Citizen)', email: 'rural.citizen@civicconnect.ka.demo', role: 'citizen', preferredLanguage: 'kn', districtId: 'belagavi', isActive: true },
      { id: 'u-pwd', fullName: 'Er. Mahesh Kulkarni (PWD Officer)', email: 'officer.pwd@civicconnect.ka.demo', role: 'officer', preferredLanguage: 'en', departmentId: 'pwd', districtId: 'bengaluru-urban', isActive: true },
      { id: 'u-wat', fullName: 'Kavitha Rao (Water Supply Officer)', email: 'officer.water@civicconnect.ka.demo', role: 'officer', preferredLanguage: 'en', departmentId: 'water', districtId: 'mysuru', isActive: true },
      { id: 'u-adm', fullName: 'Dr. Nandini Murthy (State Admin Demo)', email: 'admin@civicconnect.ka.demo', role: 'admin', preferredLanguage: 'en', isActive: true }
    ],
    complaints: [
      {
        id: 'c-1', trackingId: 'KA-CC-2026-100101', citizenId: 'u-cit',
        title: 'Deep crater pothole near Yelahanka New Town Bus Terminus',
        description: 'Multiple water-filled potholes along the 80ft road causing two-wheeler skids.',
        category: 'Road & Pothole', departmentId: 'pwd', departmentName: 'Public Works Department (Roads & Bridges)', departmentCode: 'PWD',
        priority: 'High', status: 'In Progress', areaType: 'urban', districtId: 'bengaluru-urban', districtName: 'Bengaluru Urban',
        taluk: 'Bengaluru North', hobli: 'Yelahanka', localityName: 'Yelahanka New Town', localBody: 'BBMP Yelahanka Zone', ward: 'Ward 1 - Kempegowda',
        latitude: 13.1007, longitude: 77.5963, fieldWorkerName: 'Ramesh Naik (JE)', resolutionNotes: 'Cold-mix patching crew mobilized.',
        isEscalated: false, isOverdue: false, slaDeadline: iso(18), isDemo: true, createdAt: iso(-30), media: [],
        history: [{ id: 'h-1', fromStatus: null, toStatus: 'Submitted', remarks: 'Filed via Karnataka CivicConnect', createdAt: iso(-30) }]
      },
      {
        id: 'c-2', trackingId: 'KA-CC-2026-100102', citizenId: 'u-rur',
        title: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಕುಡಿಯುವ ನೀರಿನ ಪೈಪ್‌ಲೈನ್ ಸೋರಿಕೆ (Drinking water pipeline burst in Sambra)',
        description: 'Main overhead tank feeder pipe ruptured near Sambra primary school road.',
        category: 'Water Leakage', departmentId: 'water', departmentName: 'Water Supply & Sewerage (KUWSDB / BWSSB)', departmentCode: 'WATER',
        priority: 'Critical', status: 'Assigned', areaType: 'rural', districtId: 'belagavi', districtName: 'Belagavi',
        taluk: 'Belagavi', hobli: 'Kakati', localityName: 'Sambra', localBody: 'Sambra Gram Panchayat', ward: 'Ward 1 - Sambra',
        latitude: 15.8622, longitude: 74.6149, fieldWorkerName: 'Mallikarjun Hosamani',
        isEscalated: true, escalatedReason: 'SLA overdue (>24h critical water leakage)', isOverdue: true, slaDeadline: iso(-6), isDemo: true, createdAt: iso(-34), media: [],
        history: [{ id: 'h-2', fromStatus: null, toStatus: 'Submitted', remarks: 'Rural Gram Panchayat report', createdAt: iso(-34) }]
      },
      {
        id: 'c-3', trackingId: 'KA-CC-2026-100103', citizenId: 'u-cit',
        title: 'Overflowing solid waste bin & clogged stormwater drain at Kadri Park',
        description: 'Uncollected segregated waste near Kadri Kambala crossroad.',
        category: 'Garbage & Sanitation', departmentId: 'municipal', departmentName: 'Municipal Administration & Sanitation', departmentCode: 'DMA',
        priority: 'High', status: 'Resolved', areaType: 'urban', districtId: 'dakshina-kannada', districtName: 'Dakshina Kannada',
        taluk: 'Mangaluru', hobli: 'Surathkal', localityName: 'Kadri', localBody: 'Mangaluru City Corporation', ward: 'Ward 32 - Kadri',
        latitude: 12.8891, longitude: 74.8547, fieldWorkerName: 'Prakash Poojary', resolutionNotes: 'Cleared waste and jetted stormwater culvert.',
        citizenRating: 5, isEscalated: false, isOverdue: false, slaDeadline: iso(10), isDemo: true, createdAt: iso(-22), media: [],
        history: [{ id: 'h-3', fromStatus: 'Submitted', toStatus: 'Resolved', remarks: 'Cleared within 14 hours', createdAt: iso(-5) }]
      },
      {
        id: 'c-4', trackingId: 'KA-CC-2026-100104', citizenId: 'u-rur',
        title: 'Rural solar streetlights non-functional on Kamalapur Panchayat road',
        description: '12 LED solar streetlight poles along Kamalapur village road need battery replacement.',
        category: 'Rural Infrastructure', departmentId: 'rdpr', departmentName: 'Rural Development & Panchayat Raj', departmentCode: 'RDPR',
        priority: 'Medium', status: 'Verified', areaType: 'rural', districtId: 'kalaburagi', districtName: 'Kalaburagi',
        taluk: 'Kalaburagi', hobli: 'Pattan', localityName: 'Kamalapur', localBody: 'Kamalapur Gram Panchayat', ward: 'Ward 1 - Bus Stand',
        latitude: 17.5681, longitude: 76.9889, isEscalated: false, isOverdue: false, slaDeadline: iso(28), isDemo: true, createdAt: iso(-20), media: [],
        history: [{ id: 'h-4', fromStatus: 'Submitted', toStatus: 'Verified', remarks: 'Verified by GPPDO', createdAt: iso(-12) }]
      }
    ],
    projects: [
      { id: 'p-1', titleEn: 'Kaveri Smart Drinking Water Micro-Grid (Demo)', titleKn: 'ಕಾವೇರಿ ಸ್ಮಾರ್ಟ್ ಕುಡಿಯುವ ನೀರು', departmentId: 'water', districtId: 'mysuru', districtName: 'Mysuru', localityName: 'Nanjangud Town', areaType: 'urban', budgetLakhs: 142.5, completionDate: '2026-09-15', latitude: 12.1194, longitude: 76.6806, summaryEn: '24x7 pressurized SCADA-monitored drinking water supply.', isDemo: true },
      { id: 'p-2', titleEn: 'Solar Microgrid & Rural Smart Streetlights (Demo)', titleKn: 'ಗ್ರಾಮೀಣ ಸೌರ ಬೀದಿ ದೀಪ ಯೋಜನೆ', departmentId: 'rdpr', districtId: 'kalaburagi', districtName: 'Kalaburagi', localityName: 'Kamalapur', areaType: 'rural', budgetLakhs: 48.0, completionDate: '2026-10-02', latitude: 17.5612, longitude: 76.9791, summaryEn: '180 IoT-enabled solar streetlights across 6 GP wards.', isDemo: true },
      { id: 'p-3', titleEn: 'Hampi Heritage Eco-Sanitation Hub (Demo)', titleKn: 'ಹಂಪಿ ಪರಿಸರ ನೈರ್ಮಲ್ಯ ಕೇಂದ್ರ', departmentId: 'environment', districtId: 'vijayanagara', districtName: 'Vijayanagara', localityName: 'Hampi', areaType: 'rural', budgetLakhs: 64.0, completionDate: '2026-07-19', latitude: 15.3372, longitude: 76.4621, summaryEn: 'Zero-discharge solar waste recovery hub.', isDemo: true }
    ]
  };
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export async function handleStaticFallback(path, options = {}, currentToken = '') {
  const url = new URL(path, 'https://static.local');
  const pathname = url.pathname;
  const method = (options.method || 'GET').toUpperCase();
  const state = getInitialState();

  let body = {};
  if (options.body && typeof options.body === 'string') {
    try { body = JSON.parse(options.body); } catch { body = {}; }
  } else if (options.body instanceof FormData) {
    options.body.forEach((v, k) => { if (typeof v === 'string') body[k] = v; });
  }

  const currentUser = currentToken ? state.users.find((u) => `static-${u.id}` === currentToken) || state.users[0] : null;

  if (pathname === '/api/health') {
    return { status: 'ok', databaseMode: 'static-pages', javaEngine: { status: 'ok', javaVersion: '27 (Static Demo Mode)' } };
  }

  if (pathname === '/api/meta/districts') {
    return {
      districts: DISTRICTS.map((d) => {
        const list = state.complaints.filter((c) => c.districtId === d.id);
        return {
          ...d,
          stats: {
            total: list.length,
            resolved: list.filter((c) => ['Resolved', 'Citizen Verified'].includes(c.status)).length,
            inProgress: list.filter((c) => ['Assigned', 'In Progress'].includes(c.status)).length,
            pending: list.filter((c) => ['Submitted', 'Verified', 'Reopened'].includes(c.status)).length
          }
        };
      }),
      borderCoords: BORDER_COORDS,
      totalCount: DISTRICTS.length
    };
  }

  if (pathname.startsWith('/api/meta/districts/') && pathname.endsWith('/hierarchy')) {
    const id = pathname.split('/')[4];
    const d = DISTRICTS.find((x) => x.id === id) || DISTRICTS[0];
    return {
      ...d,
      taluks: [{
        name: `${d.hqName} Taluk`,
        hoblis: [{
          name: `${d.hqName} Kasaba Hobli`,
          localities: [
            { name: `${d.hqName} City`, areaType: 'urban', localBody: `${d.hqName} Municipal Council`, wards: ['Ward 1 - Fort', 'Ward 2 - Bazaar'], lat: d.latitude, lng: d.longitude },
            { name: `${d.hqName} Grama`, areaType: 'rural', localBody: `${d.hqName} Gram Panchayat`, wards: ['Ward 1 - Panchayat Kendra', 'Ward 2 - Kere Angala'], lat: Number((d.latitude + 0.04).toFixed(4)), lng: Number((d.longitude + 0.04).toFixed(4)) }
          ]
        }]
      }]
    };
  }

  if (pathname === '/api/meta/departments') {
    return {
      departments: DEPARTMENTS.map((dept) => {
        const list = state.complaints.filter((c) => c.departmentId === dept.id);
        return { ...dept, stats: { total: list.length, resolved: list.filter((c) => ['Resolved', 'Citizen Verified'].includes(c.status)).length } };
      })
    };
  }

  if (pathname === '/api/meta/overview') {
    return {
      kpis: {
        totalComplaints: state.complaints.length,
        pending: state.complaints.filter((c) => ['Submitted', 'Verified', 'Reopened'].includes(c.status)).length,
        inProgress: state.complaints.filter((c) => ['Assigned', 'In Progress'].includes(c.status)).length,
        resolved: state.complaints.filter((c) => ['Resolved', 'Citizen Verified'].includes(c.status)).length,
        districtsCovered: DISTRICTS.length,
        includesDemoData: true
      },
      projects: state.projects
    };
  }

  if (pathname === '/api/meta/reverse-geocode') {
    const lat = url.searchParams.get('lat') || '12.9716';
    const lng = url.searchParams.get('lng') || '77.5946';
    return { source: 'Static Geo Mode', formattedAddress: `Karnataka, India (${lat}, ${lng})` };
  }

  if (pathname === '/api/meta/places' || pathname === '/api/meta/geolocate') {
    return { source: 'Static Demo Mode', places: [], data: { location: { lat: 12.9716, lng: 77.5946 }, accuracy: 2500 } };
  }

  if (pathname === '/api/auth/login') {
    const user = state.users.find((u) => u.email.toLowerCase() === String(body.email || '').toLowerCase());
    if (!user) throw new Error('Invalid email. Try one of the 1-click Demo Accounts.');
    return { token: `static-${user.id}`, user };
  }

  if (pathname === '/api/auth/register') {
    const user = { id: `u-${Date.now()}`, fullName: body.fullName, email: body.email, role: 'citizen', preferredLanguage: body.preferredLanguage || 'en', districtId: body.districtId || 'bengaluru-urban', isActive: true };
    state.users.push(user);
    saveState(state);
    return { token: `static-${user.id}`, user };
  }

  if (pathname === '/api/auth/me') {
    if (!currentUser) throw new Error('Not signed in');
    return { user: currentUser };
  }

  if (pathname === '/api/notifications') return { notifications: [] };

  if (pathname === '/api/ai/classify') {
    const text = `${body.title || ''} ${body.description || ''}`.toLowerCase();
    const deptId = text.includes('water') || text.includes('ನೀರು') ? 'water' : text.includes('garbage') ? 'municipal' : text.includes('electric') ? 'electricity' : 'pwd';
    const dept = DEPARTMENTS.find((d) => d.id === deptId) || DEPARTMENTS[0];
    return {
      classification: {
        predictedCategory: dept.nameEn,
        suggestedDepartmentId: dept.id,
        suggestedDepartmentName: dept.nameEn,
        suggestedPriority: 'High',
        confidence: 0.89
      },
      duplicates: []
    };
  }

  if (pathname === '/api/complaints' && method === 'GET') {
    let list = [...state.complaints];
    if (url.searchParams.get('mine') === 'true' && currentUser) {
      list = list.filter((c) => c.citizenId === currentUser.id);
    }
    return { complaints: list, total: list.length };
  }

  if (pathname === '/api/complaints' && method === 'POST') {
    const dist = DISTRICTS.find((d) => d.id === body.districtId) || DISTRICTS[0];
    const dept = DEPARTMENTS.find((d) => d.id === body.departmentId) || DEPARTMENTS[0];
    const created = {
      id: `c-${Date.now()}`,
      trackingId: `KA-CC-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      citizenId: currentUser?.id || 'u-cit',
      title: body.title,
      description: body.description,
      category: body.category || 'Road & Pothole',
      departmentId: dept.id,
      departmentName: dept.nameEn,
      departmentCode: dept.code,
      priority: body.priority || 'Medium',
      status: 'Submitted',
      areaType: body.areaType || 'urban',
      districtId: dist.id,
      districtName: dist.nameEn,
      taluk: body.taluk || dist.hqName,
      hobli: body.hobli || dist.hqName,
      localityName: body.localityName || dist.hqName,
      localBody: body.localBody || dist.hqName,
      ward: body.ward || 'Ward 1',
      latitude: Number(body.latitude || dist.latitude),
      longitude: Number(body.longitude || dist.longitude),
      slaDeadline: new Date(Date.now() + 48 * 3600000).toISOString(),
      isDemo: false,
      createdAt: new Date().toISOString(),
      media: [],
      history: [{ id: `h-${Date.now()}`, fromStatus: null, toStatus: 'Submitted', remarks: 'Submitted in browser demo mode', createdAt: new Date().toISOString() }]
    };
    state.complaints.unshift(created);
    saveState(state);
    return { complaint: created, potentialDuplicates: [] };
  }

  if (pathname.startsWith('/api/complaints/') && method === 'GET') {
    const key = decodeURIComponent(pathname.split('/')[3] || '');
    const found = state.complaints.find((c) => c.trackingId.toUpperCase() === key.toUpperCase() || c.id === key);
    if (!found) throw new Error(`No complaint found matching "${key}".`);
    return { complaint: found };
  }

  if (pathname === '/api/admin/dashboard') {
    return {
      byDepartment: DEPARTMENTS.map((d) => ({ id: d.id, code: d.code, nameEn: d.nameEn, slaHours: d.slaHours, total: state.complaints.filter((c) => c.departmentId === d.id).length, resolved: 0, escalated: 0 })),
      byDistrict: DISTRICTS.map((d) => ({ id: d.id, nameEn: d.nameEn, nameKn: d.nameKn, region: d.region, total: state.complaints.filter((c) => c.districtId === d.id).length, resolved: 0, rural: 0, urban: 0 })),
      delayedComplaints: state.complaints.filter((c) => c.isOverdue)
    };
  }

  if (pathname === '/api/admin/users') return { users: state.users };

  return { ok: true };
}
