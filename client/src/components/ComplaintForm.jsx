import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Camera,
  CheckCircle2,
  LocateFixed,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Upload
} from 'lucide-react';
import { apiRequest } from '../utils/api';

const CATEGORIES = [
  'Road & Pothole',
  'Garbage & Sanitation',
  'Water Leakage',
  'Electricity & Streetlight',
  'Rural Infrastructure',
  'Healthcare Facility',
  'Education Infrastructure',
  'Agriculture & Irrigation',
  'Traffic & Public Safety',
  'Transport & Bus Amenities',
  'Forest & Tree Hazard',
  'Environment & Pollution',
  'Food & Civil Supplies'
];

export default function ComplaintForm({
  user,
  lang,
  t,
  districts,
  departments,
  initialDepartmentId = '',
  onRequireLogin,
  onSubmitted
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [areaType, setAreaType] = useState('urban');
  const [category, setCategory] = useState('Road & Pothole');
  const [departmentId, setDepartmentId] = useState(initialDepartmentId || 'pwd');
  const [priority, setPriority] = useState('Medium');

  // 6-tier Karnataka location state
  const [districtId, setDistrictId] = useState('bengaluru-urban');
  const [hierarchy, setHierarchy] = useState(null);
  const [taluk, setTaluk] = useState('');
  const [hobli, setHobli] = useState('');
  const [localityName, setLocalityName] = useState('');
  const [localBody, setLocalBody] = useState('');
  const [ward, setWard] = useState('');
  const [addressLandmark, setAddressLandmark] = useState('');
  const [latitude, setLatitude] = useState('12.9716');
  const [longitude, setLongitude] = useState('77.5946');

  const [files, setFiles] = useState([]);
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState([]);
  const [aiResult, setAiResult] = useState(null);
  const [imageAiResult, setImageAiResult] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [duplicateOfId, setDuplicateOfId] = useState('');

  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState(lang === 'kn' ? 'kn-IN' : 'en-IN');
  const [aiLoading, setAiLoading] = useState(false);
  const [imgAiLoading, setImgAiLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialDepartmentId) setDepartmentId(initialDepartmentId);
  }, [initialDepartmentId]);

  useEffect(() => {
    setVoiceLang(lang === 'kn' ? 'kn-IN' : 'en-IN');
  }, [lang]);

  // Load 6-tier hierarchy when district changes
  useEffect(() => {
    let active = true;
    async function loadHierarchy() {
      if (!districtId) return;
      try {
        const data = await apiRequest(`/api/meta/districts/${districtId}/hierarchy`);
        if (!active) return;
        setHierarchy(data);
        const firstTaluk = data.taluks?.[0];
        const firstHobli = firstTaluk?.hoblis?.[0];
        const matchingLoc =
          firstHobli?.localities?.find((l) => l.areaType === areaType) || firstHobli?.localities?.[0];
        setTaluk(firstTaluk?.name || '');
        setHobli(firstHobli?.name || '');
        if (matchingLoc) {
          setLocalityName(matchingLoc.name);
          setLocalBody(matchingLoc.localBody);
          setWard(matchingLoc.wards?.[0] || 'Ward 1');
          setLatitude(String(matchingLoc.lat));
          setLongitude(String(matchingLoc.lng));
        }
      } catch {
        // ignore
      }
    }
    loadHierarchy();
    return () => {
      active = false;
    };
  }, [districtId]);

  const currentTalukObj = hierarchy?.taluks?.find((tk) => tk.name === taluk) || hierarchy?.taluks?.[0];
  const currentHobliObj = currentTalukObj?.hoblis?.find((h) => h.name === hobli) || currentTalukObj?.hoblis?.[0];
  const localitiesList = currentHobliObj?.localities || [];
  const currentLocalityObj = localitiesList.find((l) => l.name === localityName) || localitiesList[0];

  const handleTalukChange = (newTaluk) => {
    setTaluk(newTaluk);
    const tObj = hierarchy?.taluks?.find((x) => x.name === newTaluk);
    const hObj = tObj?.hoblis?.[0];
    const loc = hObj?.localities?.[0];
    setHobli(hObj?.name || '');
    if (loc) {
      setLocalityName(loc.name);
      setLocalBody(loc.localBody);
      setAreaType(loc.areaType);
      setWard(loc.wards?.[0] || 'Ward 1');
      setLatitude(String(loc.lat));
      setLongitude(String(loc.lng));
    }
  };

  const handleHobliChange = (newHobli) => {
    setHobli(newHobli);
    const hObj = currentTalukObj?.hoblis?.find((x) => x.name === newHobli);
    const loc = hObj?.localities?.[0];
    if (loc) {
      setLocalityName(loc.name);
      setLocalBody(loc.localBody);
      setAreaType(loc.areaType);
      setWard(loc.wards?.[0] || 'Ward 1');
      setLatitude(String(loc.lat));
      setLongitude(String(loc.lng));
    }
  };

  const handleLocalityChange = (newLocName) => {
    setLocalityName(newLocName);
    const loc = localitiesList.find((x) => x.name === newLocName);
    if (loc) {
      setLocalBody(loc.localBody);
      setAreaType(loc.areaType);
      setWard(loc.wards?.[0] || 'Ward 1');
      setLatitude(String(loc.lat));
      setLongitude(String(loc.lng));
    }
  };

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported in this browser.');
      return;
    }
    setGpsStatus('Acquiring GPS signal...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setLatitude(lat);
        setLongitude(lng);
        try {
          const geo = await apiRequest(`/api/meta/reverse-geocode?lat=${lat}&lng=${lng}`);
          setGpsStatus(`GPS locked (±${Math.round(pos.coords.accuracy)}m) • ${geo.formattedAddress}`);
          if (!addressLandmark && geo.formattedAddress) setAddressLandmark(geo.formattedAddress);
        } catch {
          setGpsStatus(`GPS locked (±${Math.round(pos.coords.accuracy)}m)`);
        }
      },
      async (err) => {
        try {
          const geoFallback = await apiRequest('/api/meta/geolocate', { method: 'POST' });
          const loc = geoFallback?.data?.location;
          if (loc?.lat && loc?.lng) {
            setLatitude(Number(loc.lat).toFixed(6));
            setLongitude(Number(loc.lng).toFixed(6));
            setGpsStatus(`Fallback via ${geoFallback.source} (±${Math.round(geoFallback.data.accuracy || 2000)}m)`);
            return;
          }
        } catch {
          // ignore
        }
        setGpsStatus(`GPS unavailable (${err.message}). Using selected locality coordinates.`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const searchPlaces = async (q) => {
    setPlaceQuery(q);
    if (q.trim().length < 3) {
      setPlaceResults([]);
      return;
    }
    try {
      const data = await apiRequest(`/api/meta/places?q=${encodeURIComponent(q)}`);
      setPlaceResults(data.places || []);
    } catch {
      setPlaceResults([]);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice-to-text requires Chrome/Edge Web Speech API support.');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);
    setError('');
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
        if (!title) setTitle(transcript.slice(0, 75));
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const runAiClassify = async () => {
    if (!title && !description) {
      setError('Enter a complaint title or description first for AI classification.');
      return;
    }
    setAiLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/ai/classify', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          areaType,
          latitude: Number(latitude),
          longitude: Number(longitude)
        })
      });
      setAiResult(data.classification);
      setDuplicates(data.duplicates || []);
      if (data.classification) {
        setDepartmentId(data.classification.suggestedDepartmentId);
        setCategory(data.classification.predictedCategory);
        setPriority(data.classification.suggestedPriority);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileChange = async (e) => {
    const picked = Array.from(e.target.files || []);
    setFiles(picked);
    const firstImg = picked.find((f) => f.type.startsWith('image/'));
    if (firstImg) {
      setImgAiLoading(true);
      try {
        const fd = new FormData();
        fd.append('image', firstImg);
        const res = await apiRequest('/api/ai/analyze-image', { method: 'POST', body: fd });
        setImageAiResult(res.analysis);
        if (res.analysis?.recommendedDepartmentId) {
          setDepartmentId(res.analysis.recommendedDepartmentId);
          setCategory(res.analysis.recommendedCategory);
          setPriority(res.analysis.suggestedPriority);
        }
      } catch {
        // ignore optional image AI error
      } finally {
        setImgAiLoading(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('description', description);
      fd.append('category', category);
      fd.append('departmentId', departmentId);
      fd.append('priority', priority);
      fd.append('areaType', areaType);
      fd.append('districtId', districtId);
      fd.append('taluk', taluk);
      fd.append('hobli', hobli);
      fd.append('localityName', localityName);
      fd.append('localBody', localBody);
      fd.append('ward', ward);
      fd.append('addressLandmark', addressLandmark);
      fd.append('latitude', latitude);
      fd.append('longitude', longitude);
      if (duplicateOfId) fd.append('duplicateOfId', duplicateOfId);
      files.forEach((f) => fd.append('media', f));

      const data = await apiRequest('/api/complaints', { method: 'POST', body: fd });
      onSubmitted(data.complaint);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="glass-panel rounded-2xl p-6 border border-cyan-400/25">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-400" />
              {lang === 'kn' ? 'ಸಾರ್ವಜನಿಕ ದೂರು ದಾಖಲಿಸಿ' : 'Raise a Civic Complaint (Rural & Urban Karnataka)'}
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              AI-assisted routing across all 31 Karnataka districts, Gram Panchayats, Municipalities & 17 Departments.
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={onRequireLogin}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300 transition"
            >
              Sign In to Submit →
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Settlement Type + Voice Input + Title & Description */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Area Type:</span>
                <button
                  type="button"
                  onClick={() => setAreaType('urban')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    areaType === 'urban'
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-white/5 text-slate-300 border-white/10'
                  }`}
                >
                  {t.urbanLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setAreaType('rural')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    areaType === 'rural'
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-white/5 text-slate-300 border-white/10'
                  }`}
                >
                  {t.ruralLabel}
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Complaint Title (English or ಕನ್ನಡ) *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Broken drinking water pipe near Gram Panchayat office / ರಸ್ತೆ ಗುಂಡಿ ಸಮಸ್ಯೆ"
                  className="w-full bg-[#06132C] border border-cyan-500/25 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Detailed Description & Impact *
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={voiceLang}
                      onChange={(e) => setVoiceLang(e.target.value)}
                      className="bg-[#06132C] border border-white/15 rounded-lg px-2 py-1 text-[11px] text-cyan-200"
                    >
                      <option value="kn-IN">ಕನ್ನಡ Voice (kn-IN)</option>
                      <option value="en-IN">English Voice (en-IN)</option>
                    </select>
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                        listening
                          ? 'bg-rose-500 text-white animate-pulse'
                          : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 hover:bg-cyan-500/30'
                      }`}
                    >
                      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {listening ? t.listening : t.voiceBtn}
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the civic issue, exact landmark, severity, and how many citizens are affected..."
                  className="w-full bg-[#06132C] border border-cyan-500/25 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={runAiClassify}
                  disabled={aiLoading}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold flex items-center gap-2 hover:opacity-95 transition disabled:opacity-50"
                >
                  <Bot className="w-4 h-4" />
                  {aiLoading ? 'Analyzing...' : t.aiClassifyBtn}
                </button>
                {aiResult && (
                  <span className="text-xs text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    AI Suggested: <strong>{aiResult.suggestedDepartmentName}</strong> ({Math.round(aiResult.confidence * 100)}% confidence)
                  </span>
                )}
              </div>

              {duplicates.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 space-y-2">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Possible Duplicate Complaints Nearby (AI Geo-Text Match)
                  </div>
                  {duplicates.map((dup) => (
                    <div key={dup.id} className="flex items-center justify-between gap-2 text-xs bg-[#06132C]/70 p-2 rounded-lg">
                      <div>
                        <span className="font-mono text-amber-300 font-bold">{dup.trackingId}</span>{' '}
                        <span className="text-white">{dup.title}</span>
                        <span className="text-slate-400 ml-2">
                          ({dup.distanceMeters != null ? `${dup.distanceMeters}m away` : dup.localityName} • {dup.status})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDuplicateOfId(dup.id === duplicateOfId ? '' : dup.id)}
                        className={`px-2 py-1 rounded text-[11px] font-semibold ${
                          duplicateOfId === dup.id ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-amber-200'
                        }`}
                      >
                        {duplicateOfId === dup.id ? 'Linked' : 'Link as Related'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Panel: Photo/Video Upload + AI Image Inspection */}
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-2xl bg-[#06132C]/80 border border-cyan-500/25 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <Camera className="w-4 h-4" />
                  Upload Photos / Videos + AI Damage Vision
                </div>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-cyan-500/35 rounded-xl p-4 cursor-pointer hover:border-cyan-400 hover:bg-cyan-500/5 transition">
                  <Upload className="w-6 h-6 text-cyan-400 mb-1.5" />
                  <span className="text-xs text-slate-200 font-medium text-center">
                    Click to attach JPG, PNG, WebP or MP4/WebM (max 25MB)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                {files.length > 0 && (
                  <div className="space-y-1.5">
                    {files.map((f, i) => (
                      <div key={i} className="text-xs text-slate-300 bg-white/5 px-2.5 py-1.5 rounded-lg flex justify-between">
                        <span className="truncate">{f.name}</span>
                        <span className="text-slate-400 shrink-0 ml-2">{Math.round(f.size / 1024)} KB</span>
                      </div>
                    ))}
                  </div>
                )}

                {imgAiLoading && <div className="text-xs text-cyan-300 animate-pulse">Running AI image detector...</div>}

                {imageAiResult && (
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 space-y-2">
                    <div className="text-xs font-bold text-cyan-200">
                      AI Detected: {imageAiResult.detectedIssue}
                    </div>
                    <div className="space-y-1">
                      {imageAiResult.candidates.slice(0, 3).map((c) => (
                        <div key={c.label} className="text-[11px]">
                          <div className="flex justify-between text-slate-300">
                            <span>{c.label}</span>
                            <span>{Math.round(c.confidence * 100)}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/10 mt-0.5">
                            <div
                              className="h-full rounded-full bg-cyan-400"
                              style={{ width: `${Math.round(c.confidence * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#06132C]/80 border border-white/10 space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Assigned Department *</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        [{d.code}] {lang === 'kn' ? d.nameKn : d.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Priority Level</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                  >
                    {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: 6-Tier Karnataka Location Hierarchy + GPS */}
          <div className="p-5 rounded-2xl bg-[#06132C]/80 border border-cyan-500/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-cyan-300">
                  Karnataka 6-Tier Location Selector (District → Taluk → Hobli → Village/City → GP/Municipality → Ward)
                </h3>
                <p className="text-xs text-slate-400">Supports all 31 districts across rural Gram Panchayats and urban corporations.</p>
              </div>
              <button
                type="button"
                onClick={captureGps}
                className="px-3.5 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-cyan-500/30"
              >
                <LocateFixed className="w-4 h-4" />
                {t.gpsBtn}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">1. District *</label>
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameEn} ({d.nameKn})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">2. Taluk *</label>
                <select
                  value={taluk}
                  onChange={(e) => handleTalukChange(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  {(hierarchy?.taluks || []).map((tk) => (
                    <option key={tk.name} value={tk.name}>{tk.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">3. Hobli *</label>
                <select
                  value={hobli}
                  onChange={(e) => handleHobliChange(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  {(currentTalukObj?.hoblis || []).map((hb) => (
                    <option key={hb.name} value={hb.name}>{hb.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">4. Village / City *</label>
                <select
                  value={localityName}
                  onChange={(e) => handleLocalityChange(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  {localitiesList.map((loc) => (
                    <option key={loc.name} value={loc.name}>
                      {loc.name} ({loc.areaType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">5. Gram Panchayat / Municipality *</label>
                <input
                  type="text"
                  required
                  value={localBody}
                  onChange={(e) => setLocalBody(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">6. Ward *</label>
                <select
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                >
                  {(currentLocalityObj?.wards || ['Ward 1']).map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-1 relative">
                <label className="block text-slate-400 mb-1">Landmark / Village Search (Google Places)</label>
                <input
                  type="text"
                  value={placeQuery || addressLandmark}
                  onChange={(e) => {
                    setAddressLandmark(e.target.value);
                    searchPlaces(e.target.value);
                  }}
                  placeholder="Search village, taluk or landmark..."
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-white"
                />
                {placeResults.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-[#071633] border border-cyan-400/40 rounded-xl shadow-xl max-h-44 overflow-y-auto">
                    {placeResults.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setAddressLandmark(p.address || p.name);
                          setPlaceQuery(p.address || p.name);
                          if (p.lat && p.lng) {
                            setLatitude(Number(p.lat).toFixed(6));
                            setLongitude(Number(p.lng).toFixed(6));
                          }
                          setPlaceResults([]);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-cyan-500/20 border-b border-white/5 text-[11px]"
                      >
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-slate-400 truncate">{p.address}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Latitude (WGS84)</label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-cyan-200 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Longitude (WGS84)</label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full bg-[#091A3A] border border-white/15 rounded-xl px-3 py-2 text-cyan-200 font-mono"
                />
              </div>
            </div>
            {gpsStatus && <div className="text-xs text-cyan-300">{gpsStatus}</div>}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm shadow-gold hover:brightness-105 transition flex items-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting Complaint...' : `${t.ctaRaise} →`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
