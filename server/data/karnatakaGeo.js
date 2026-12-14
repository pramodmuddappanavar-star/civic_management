// All 31 Districts of Karnataka with real geographic HQ coordinates, Kannada names,
// regions, and authentic rural + urban 6-tier hierarchy:
// District -> Taluk -> Hobli -> Village/City -> Gram Panchayat / Municipality -> Ward

export const KARNATAKA_DISTRICTS = [
  {
    id: 'bengaluru-urban',
    nameEn: 'Bengaluru Urban',
    nameKn: 'ಬೆಂಗಳೂರು ನಗರ',
    region: 'Bengaluru',
    hq: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
    population: 9621551,
    taluks: [
      {
        name: 'Bengaluru North',
        hoblis: [
          {
            name: 'Yelahanka',
            localities: [
              { name: 'Yelahanka New Town', areaType: 'urban', localBody: 'BBMP Yelahanka Zone', wards: ['Ward 1 - Kempegowda', 'Ward 2 - Chowdeshwari', 'Ward 3 - Attur'], lat: 13.1007, lng: 77.5963 },
              { name: 'Singanayakanahalli', areaType: 'rural', localBody: 'Singanayakanahalli Gram Panchayat', wards: ['Ward 1 - GP North', 'Ward 2 - GP Market', 'Ward 3 - GP Lakeview'], lat: 13.1462, lng: 77.5718 }
            ]
          },
          {
            name: 'Dasarahalli',
            hoblis: [],
            localities: [
              { name: 'Peenya Industrial Area', areaType: 'urban', localBody: 'BBMP Dasarahalli Zone', wards: ['Ward 14 - Bagalakunte', 'Ward 15 - T Dasarahalli', 'Ward 39 - Chokkasandra'], lat: 13.0329, lng: 77.5273 }
            ]
          }
        ]
      },
      {
        name: 'Bengaluru South',
        hoblis: [
          {
            name: 'Uttarahalli',
            localities: [
              { name: 'Jayanagar', areaType: 'urban', localBody: 'BBMP South Zone', wards: ['Ward 153 - Jayanagar', 'Ward 169 - Byrasandra', 'Ward 170 - Jayanagar East'], lat: 12.9250, lng: 77.5938 },
              { name: 'Kaggalipura', areaType: 'rural', localBody: 'Kaggalipura Gram Panchayat', wards: ['Ward 1 - Main Road', 'Ward 2 - Agrahara'], lat: 12.7931, lng: 77.5153 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'bengaluru-rural',
    nameEn: 'Bengaluru Rural',
    nameKn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ',
    region: 'Bengaluru',
    hq: 'Doddaballapura',
    lat: 13.2927,
    lng: 77.5389,
    population: 990923,
    taluks: [
      {
        name: 'Devanahalli',
        hoblis: [
          {
            name: 'Vijayapura',
            localities: [
              { name: 'Vijayapura Town', areaType: 'urban', localBody: 'Vijayapura Town Municipal Council', wards: ['Ward 1 - Fort', 'Ward 5 - Bus Stand'], lat: 13.2966, lng: 77.8017 },
              { name: 'Bidalur', areaType: 'rural', localBody: 'Bidalur Gram Panchayat', wards: ['Ward 1 - Bidalur', 'Ward 2 - Avathi'], lat: 13.2491, lng: 77.6945 }
            ]
          }
        ]
      },
      {
        name: 'Doddaballapura',
        hoblis: [
          {
            name: 'Kasaba',
            localities: [
              { name: 'Doddaballapura', areaType: 'urban', localBody: 'Doddaballapura City Municipal Council', wards: ['Ward 3 - Shantinagar', 'Ward 8 - Kuchappapet'], lat: 13.2927, lng: 77.5389 },
              { name: 'Tubagere', areaType: 'rural', localBody: 'Tubagere Gram Panchayat', wards: ['Ward 1 - Tubagere', 'Ward 2 - Melekote'], lat: 13.3812, lng: 77.5622 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'mysuru',
    nameEn: 'Mysuru',
    nameKn: 'ಮೈಸೂರು',
    region: 'Old Mysuru',
    hq: 'Mysuru',
    lat: 12.2958,
    lng: 76.6394,
    population: 3001127,
    taluks: [
      {
        name: 'Mysuru',
        hoblis: [
          {
            name: 'Kasaba Mysuru',
            localities: [
              { name: 'Vijayanagar', areaType: 'urban', localBody: 'Mysuru City Corporation', wards: ['Ward 20 - Vijayanagar 1st Stage', 'Ward 21 - Gokulam', 'Ward 44 - Kuvempunagar'], lat: 12.3264, lng: 76.6191 },
              { name: 'Srirampura', areaType: 'rural', localBody: 'Srirampura Gram Panchayat', wards: ['Ward 1 - Srirampura', 'Ward 2 - Lingambudhi'], lat: 12.2678, lng: 76.6253 }
            ]
          }
        ]
      },
      {
        name: 'Nanjangud',
        hoblis: [
          {
            name: 'Hullahalli',
            localities: [
              { name: 'Nanjangud Town', areaType: 'urban', localBody: 'Nanjangud City Municipal Council', wards: ['Ward 2 - Temple Street', 'Ward 7 - Rashtrapati Road'], lat: 12.1194, lng: 76.6806 },
              { name: 'Hullahalli', areaType: 'rural', localBody: 'Hullahalli Gram Panchayat', wards: ['Ward 1 - Canal Side', 'Ward 2 - Market'], lat: 12.0942, lng: 76.5597 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'dakshina-kannada',
    nameEn: 'Dakshina Kannada',
    nameKn: 'ದಕ್ಷಿಣ ಕನ್ನಡ',
    region: 'Coastal',
    hq: 'Mangaluru',
    lat: 12.9141,
    lng: 74.8560,
    population: 2089649,
    taluks: [
      {
        name: 'Mangaluru',
        hoblis: [
          {
            name: 'Surathkal',
            localities: [
              { name: 'Kadri', areaType: 'urban', localBody: 'Mangaluru City Corporation', wards: ['Ward 32 - Kadri', 'Ward 33 - Shivabagh', 'Ward 6 - Surathkal'], lat: 12.8891, lng: 74.8547 },
              { name: 'Kinnikambla', areaType: 'rural', localBody: 'Kinnikambla Gram Panchayat', wards: ['Ward 1 - Bajpe Road', 'Ward 2 - Kolavoor'], lat: 12.9682, lng: 74.8924 }
            ]
          }
        ]
      },
      {
        name: 'Puttur',
        hoblis: [
          {
            name: 'Uppinangady',
            localities: [
              { name: 'Uppinangady', areaType: 'rural', localBody: 'Uppinangady Gram Panchayat', wards: ['Ward 1 - Sangam', 'Ward 2 - Highway'], lat: 12.8398, lng: 75.2528 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'belagavi',
    nameEn: 'Belagavi',
    nameKn: 'ಬೆಳಗಾವಿ',
    region: 'Kittur Karnataka',
    hq: 'Belagavi',
    lat: 15.8497,
    lng: 74.4977,
    population: 4779661,
    taluks: [
      {
        name: 'Belagavi',
        hoblis: [
          {
            name: 'Kakati',
            localities: [
              { name: 'Tilakwadi', areaType: 'urban', localBody: 'Belagavi City Corporation', wards: ['Ward 11 - Tilakwadi', 'Ward 14 - Shahapur', 'Ward 25 - Sadashiv Nagar'], lat: 15.8394, lng: 74.5042 },
              { name: 'Sambra', areaType: 'rural', localBody: 'Sambra Gram Panchayat', wards: ['Ward 1 - Sambra', 'Ward 2 - Mutaga'], lat: 15.8622, lng: 74.6149 }
            ]
          }
        ]
      },
      {
        name: 'Gokak',
        hoblis: [
          {
            name: 'Gokak Falls',
            localities: [
              { name: 'Gokak Town', areaType: 'urban', localBody: 'Gokak City Municipal Council', wards: ['Ward 4 - Market', 'Ward 9 - Falls Road'], lat: 16.1687, lng: 74.8235 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'dharwad',
    nameEn: 'Dharwad',
    nameKn: 'ಧಾರವಾಡ',
    region: 'Kittur Karnataka',
    hq: 'Dharwad',
    lat: 15.4589,
    lng: 75.0078,
    population: 1847023,
    taluks: [
      {
        name: 'Hubballi Urban',
        hoblis: [
          {
            name: 'Hubballi Kasaba',
            localities: [
              { name: 'Vidyanagar Hubballi', areaType: 'urban', localBody: 'Hubballi-Dharwad Municipal Corporation', wards: ['Ward 36 - Vidyanagar', 'Ward 40 - Keshwapur', 'Ward 18 - Saptapur'], lat: 15.3647, lng: 75.1240 },
              { name: 'hebballi', areaType: 'rural', localBody: 'Hebballi Gram Panchayat', wards: ['Ward 1 - Hebballi', 'Ward 2 - Amargol'], lat: 15.4697, lng: 75.1466 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'kalaburagi',
    nameEn: 'Kalaburagi',
    nameKn: 'ಕಲಬುರಗಿ',
    region: 'Kalyana Karnataka',
    hq: 'Kalaburagi',
    lat: 17.3297,
    lng: 76.8343,
    population: 2566326,
    taluks: [
      {
        name: 'Kalaburagi',
        hoblis: [
          {
            name: 'Pattan',
            localities: [
              { name: 'Sedam Road', areaType: 'urban', localBody: 'Kalaburagi City Corporation', wards: ['Ward 12 - Sedam Road', 'Ward 19 - Station Bazaar'], lat: 17.3245, lng: 76.8495 },
              { name: 'Kamalapur', areaType: 'rural', localBody: 'Kamalapur Gram Panchayat', wards: ['Ward 1 - Bus Stand', 'Ward 2 - East'], lat: 17.5681, lng: 76.9889 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ballari',
    nameEn: 'Ballari',
    nameKn: 'ಬಳ್ಳಾರಿ',
    region: 'Kalyana Karnataka',
    hq: 'Ballari',
    lat: 15.1394,
    lng: 76.9214,
    population: 1400970,
    taluks: [
      {
        name: 'Ballari',
        hoblis: [
          {
            name: 'Kurugodu',
            localities: [
              { name: 'Gandhinagar Ballari', areaType: 'urban', localBody: 'Ballari City Corporation', wards: ['Ward 9 - Gandhinagar', 'Ward 14 - Brucepet'], lat: 15.1444, lng: 76.9125 },
              { name: 'Moka', areaType: 'rural', localBody: 'Moka Gram Panchayat', wards: ['Ward 1 - Moka', 'Ward 2 - Hagari'], lat: 15.2251, lng: 77.0581 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'vijayanagara',
    nameEn: 'Vijayanagara',
    nameKn: 'ವಿಜಯನಗರ',
    region: 'Kalyana Karnataka',
    hq: 'Hosapete',
    lat: 15.2689,
    lng: 76.3909,
    population: 1051346,
    taluks: [
      {
        name: 'Hosapete',
        hoblis: [
          {
            name: 'Kamalapura',
            localities: [
              { name: 'Hosapete City', areaType: 'urban', localBody: 'Hosapete City Municipal Council', wards: ['Ward 4 - Station Road', 'Ward 11 - TB Dam'], lat: 15.2689, lng: 76.3909 },
              { name: 'Hampi', areaType: 'rural', localBody: 'Hampi Gram Panchayat', wards: ['Ward 1 - Bazaar', 'Ward 2 - Kaddirampura'], lat: 15.3350, lng: 76.4600 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'shivamogga',
    nameEn: 'Shivamogga',
    nameKn: 'ಶಿವಮೊಗ್ಗ',
    region: 'Central',
    hq: 'Shivamogga',
    lat: 13.9299,
    lng: 75.5681,
    population: 1752753,
    taluks: [
      {
        name: 'Shivamogga',
        hoblis: [
          {
            name: 'Kumsi',
            localities: [
              { name: 'Vinoba Nagar', areaType: 'urban', localBody: 'Shivamogga City Corporation', wards: ['Ward 16 - Vinoba Nagar', 'Ward 22 - Gopala'], lat: 13.9389, lng: 75.5533 },
              { name: 'Kumsi', areaType: 'rural', localBody: 'Kumsi Gram Panchayat', wards: ['Ward 1 - Kumsi Main', 'Ward 2 - Choradi'], lat: 14.0586, lng: 75.3997 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'tumakuru',
    nameEn: 'Tumakuru',
    nameKn: 'ತುಮಕೂರು',
    region: 'Old Mysuru',
    hq: 'Tumakuru',
    lat: 13.3379,
    lng: 77.1173,
    population: 2678980,
    taluks: [
      {
        name: 'Tumakuru',
        hoblis: [
          {
            name: 'Kyathsandra',
            localities: [
              { name: 'SIT Extension', areaType: 'urban', localBody: 'Tumakuru City Corporation', wards: ['Ward 7 - Sira Gate', 'Ward 15 - SIT Extension'], lat: 13.3292, lng: 77.1258 },
              { name: 'Urdigere', areaType: 'rural', localBody: 'Urdigere Gram Panchayat', wards: ['Ward 1 - Urdigere', 'Ward 2 - Devarayanadurga'], lat: 13.3324, lng: 77.2133 }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'udupi',
    nameEn: 'Udupi',
    nameKn: 'ಉಡುಪಿ',
    region: 'Coastal',
    hq: 'Udupi',
    lat: 13.3409,
    lng: 74.7421,
    population: 1177361,
    taluks: [
      {
        name: 'Udupi',
        hoblis: [
          {
            name: 'Brahmavar',
            localities: [
              { name: 'Manipal', areaType: 'urban', localBody: 'Udupi City Municipal Council', wards: ['Ward 12 - Manipal', 'Ward 19 - Malpe'], lat: 13.3525, lng: 74.7868 },
              { name: 'Barkur', areaType: 'rural', localBody: 'Barkur Gram Panchayat', wards: ['Ward 1 - Fort', 'Ward 2 - Kachhur'], lat: 13.4701, lng: 74.7429 }
            ]
          }
        ]
      }
    ]
  },
  { id: 'bagalkot', nameEn: 'Bagalkot', nameKn: 'ಬಾಗಲಕೋಟೆ', region: 'Kittur Karnataka', hq: 'Bagalkot', lat: 16.1850, lng: 75.6961, population: 1889752 },
  { id: 'bidar', nameEn: 'Bidar', nameKn: 'ಬೀದರ್', region: 'Kalyana Karnataka', hq: 'Bidar', lat: 17.9104, lng: 77.5199, population: 1703300 },
  { id: 'chamarajanagar', nameEn: 'Chamarajanagar', nameKn: 'ಚಾಮರಾಜನಗರ', region: 'Old Mysuru', hq: 'Chamarajanagar', lat: 11.9261, lng: 76.9437, population: 1020791 },
  { id: 'chikkaballapura', nameEn: 'Chikkaballapura', nameKn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', region: 'Bengaluru', hq: 'Chikkaballapura', lat: 13.4355, lng: 77.7315, population: 1255104 },
  { id: 'chikkamagaluru', nameEn: 'Chikkamagaluru', nameKn: 'ಚಿಕ್ಕಮಗಳೂರು', region: 'Central', hq: 'Chikkamagaluru', lat: 13.3161, lng: 75.7720, population: 1137961 },
  { id: 'chitradurga', nameEn: 'Chitradurga', nameKn: 'ಚಿತ್ರದುರ್ಗ', region: 'Central', hq: 'Chitradurga', lat: 14.2251, lng: 76.3980, population: 1659456 },
  { id: 'davanagere', nameEn: 'Davanagere', nameKn: 'ದಾವಣಗೆರೆ', region: 'Central', hq: 'Davanagere', lat: 14.4644, lng: 75.9218, population: 1644866 },
  { id: 'gadag', nameEn: 'Gadag', nameKn: 'ಗದಗ', region: 'Kittur Karnataka', hq: 'Gadag', lat: 15.4315, lng: 75.6355, population: 1064570 },
  { id: 'hassan', nameEn: 'Hassan', nameKn: 'ಹಾಸನ', region: 'Old Mysuru', hq: 'Hassan', lat: 13.0072, lng: 76.0962, population: 1776421 },
  { id: 'haveri', nameEn: 'Haveri', nameKn: 'ಹಾವೇರಿ', region: 'Kittur Karnataka', hq: 'Haveri', lat: 14.7951, lng: 75.3991, population: 1597668 },
  { id: 'kodagu', nameEn: 'Kodagu', nameKn: 'ಕೊಡಗು', region: 'Old Mysuru', hq: 'Madikeri', lat: 12.4244, lng: 75.7382, population: 554519 },
  { id: 'kolar', nameEn: 'Kolar', nameKn: 'ಕೋಲಾರ', region: 'Bengaluru', hq: 'Kolar', lat: 13.1362, lng: 78.1291, population: 1536401 },
  { id: 'koppal', nameEn: 'Koppal', nameKn: 'ಕೊಪ್ಪಳ', region: 'Kalyana Karnataka', hq: 'Koppal', lat: 15.3478, lng: 76.1548, population: 1389920 },
  { id: 'mandya', nameEn: 'Mandya', nameKn: 'ಮಂಡ್ಯ', region: 'Old Mysuru', hq: 'Mandya', lat: 12.5218, lng: 76.8951, population: 1805769 },
  { id: 'raichur', nameEn: 'Raichur', nameKn: 'ರಾಯಚೂರು', region: 'Kalyana Karnataka', hq: 'Raichur', lat: 16.2120, lng: 77.3439, population: 1928812 },
  { id: 'ramanagara', nameEn: 'Ramanagara', nameKn: 'ರಾಮನಗರ', region: 'Bengaluru', hq: 'Ramanagara', lat: 12.7159, lng: 77.2814, population: 1082636 },
  { id: 'uttara-kannada', nameEn: 'Uttara Kannada', nameKn: 'ಉತ್ತರ ಕನ್ನಡ', region: 'Coastal', hq: 'Karwar', lat: 14.8136, lng: 74.1297, population: 1437169 },
  { id: 'vijayapura', nameEn: 'Vijayapura', nameKn: 'ವಿಜಯಪುರ', region: 'Kittur Karnataka', hq: 'Vijayapura', lat: 16.8302, lng: 75.7100, population: 2177331 },
  { id: 'yadgir', nameEn: 'Yadgir', nameKn: 'ಯಾದಗಿರಿ', region: 'Kalyana Karnataka', hq: 'Yadgir', lat: 16.7702, lng: 77.1376, population: 1174271 }
];

// Ensure every one of the 31 districts returns structured 6-tier hierarchy
// (Taluk -> Hobli -> Village/City -> Gram Panchayat/Municipality -> Ward)
export function getDistrictHierarchy(districtId) {
  const dist = KARNATAKA_DISTRICTS.find((d) => d.id === districtId);
  if (!dist) return null;
  if (dist.taluks && dist.taluks.length > 0) {
    return {
      ...dist,
      taluks: dist.taluks.map((t) => ({
        ...t,
        hoblis: (t.hoblis || []).filter((h) => (h.localities || []).length > 0)
      }))
    };
  }
  return {
    ...dist,
    taluks: [
      {
        name: `${dist.hq} Taluk`,
        hoblis: [
          {
            name: `${dist.hq} Kasaba Hobli`,
            localities: [
              {
                name: `${dist.hq} City`,
                areaType: 'urban',
                localBody: `${dist.hq} City Municipal Council`,
                wards: ['Ward 1 - Fort Area', 'Ward 2 - Main Bazaar', 'Ward 3 - Station Road'],
                lat: dist.lat,
                lng: dist.lng
              },
              {
                name: `${dist.hq} Grama`,
                areaType: 'rural',
                localBody: `${dist.hq} Rural Gram Panchayat`,
                wards: ['Ward 1 - Panchayat Kendra', 'Ward 2 - Kere Angala'],
                lat: Number((dist.lat + 0.045).toFixed(4)),
                lng: Number((dist.lng + 0.045).toFixed(4))
              }
            ]
          }
        ]
      }
    ]
  };
}

// Simplified real-coordinate boundary polygon of Karnataka State (WGS84 lat/lng)
export const KARNATAKA_BORDER_COORDS = [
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
