import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Activity,
  Box,
  CheckCircle2,
  Clock,
  Filter,
  Globe2,
  MapPin,
  Satellite,
  Sparkles,
  Trees
} from 'lucide-react';
import Karnataka3DMap from './Karnataka3DMap';

function RadialRing({ percent, color, label, sublabel }) {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.min(100, Math.max(0, percent)) / 100) * circ;
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-20 h-20 flex items-center justify-center">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
          <circle cx="36" cy="36" r={radius} stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" />
          <circle
            cx="36"
            cy="36"
            r={radius}
            stroke={color}
            strokeWidth="6"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <span className="absolute text-sm font-bold text-white">{percent}%</span>
      </div>
      <span className="text-xs font-medium text-slate-200 mt-1">{label}</span>
      {sublabel && <span className="text-[10px] text-slate-400">{sublabel}</span>}
    </div>
  );
}

export default function LiveMapCockpit({
  districts,
  departments,
  complaints,
  projects,
  borderCoords,
  onInspectComplaint,
  initialMode = 'map' // 'map' | 'cockpit' | 'village'
}) {
  const [viewMode, setViewMode] = useState(initialMode);
  const [tileMode, setTileMode] = useState('street'); // 'street' | 'satellite'
  const [districtFilter, setDistrictFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'progress' | 'resolved'
  const [areaFilter, setAreaFilter] = useState('all'); // 'all' | 'rural' | 'urban'
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showProjects, setShowProjects] = useState(true);
  const [selectedPin, setSelectedPin] = useState(null);

  const mapDivRef = useRef(null);
  const leafletMapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const tileLayerRef = useRef(null);

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (districtFilter && c.districtId !== districtFilter) return false;
      if (departmentFilter && c.departmentId !== departmentFilter) return false;
      if (areaFilter !== 'all' && c.areaType !== areaFilter) return false;
      if (viewMode === 'village' && c.areaType !== 'rural') return false;

      if (statusFilter === 'pending' && !['Submitted', 'Verified', 'Reopened'].includes(c.status)) return false;
      if (statusFilter === 'progress' && !['Assigned', 'In Progress'].includes(c.status)) return false;
      if (statusFilter === 'resolved' && !['Resolved', 'Citizen Verified'].includes(c.status)) return false;

      if (dateFrom && new Date(c.createdAt) < new Date(dateFrom)) return false;
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(c.createdAt) > end) return false;
      }
      return true;
    });
  }, [complaints, districtFilter, departmentFilter, statusFilter, areaFilter, dateFrom, dateTo, viewMode]);

  const filteredProjects = useMemo(() => {
    if (!showProjects) return [];
    return projects.filter((p) => {
      if (districtFilter && p.districtId !== districtFilter) return false;
      if (departmentFilter && p.departmentId !== departmentFilter) return false;
      if (areaFilter !== 'all' && p.areaType !== areaFilter) return false;
      if (viewMode === 'village' && p.areaType !== 'rural') return false;
      return true;
    });
  }, [projects, showProjects, districtFilter, departmentFilter, areaFilter, viewMode]);

  const stats = useMemo(() => {
    const total = filteredComplaints.length || 1;
    const resolved = filteredComplaints.filter((c) => ['Resolved', 'Citizen Verified'].includes(c.status)).length;
    const progress = filteredComplaints.filter((c) => ['Assigned', 'In Progress'].includes(c.status)).length;
    const pending = filteredComplaints.filter((c) => ['Submitted', 'Verified', 'Reopened'].includes(c.status)).length;
    return {
      totalCount: filteredComplaints.length,
      resolvedPct: Math.round((resolved / total) * 100),
      activePct: Math.round(((progress + pending) / total) * 100),
      resolved,
      progress,
      pending
    };
  }, [filteredComplaints]);

  // Initialize Leaflet Map when in 'map' mode
  useEffect(() => {
    if (viewMode !== 'map' || !mapDivRef.current) return undefined;

    const map = L.map(mapDivRef.current, {
      center: [14.85, 76.15],
      zoom: 7,
      zoomControl: false
    });
    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    leafletMapRef.current = map;
    markersLayerRef.current = layerGroup;

    // Draw Karnataka State Polygon Border
    if (borderCoords?.length) {
      L.polygon(borderCoords, {
        color: '#22D3EE',
        weight: 2,
        fillColor: '#0B2149',
        fillOpacity: 0.14
      }).addTo(map);
    }

    return () => {
      map.remove();
      leafletMapRef.current = null;
    };
  }, [viewMode, borderCoords]);

  // Switch OSM vs Satellite tiles
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || viewMode !== 'map') return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      tileMode === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    const tl = L.tileLayer(url, {
      maxZoom: 18,
      attribution: tileMode === 'satellite' ? 'Esri World Imagery' : 'OpenStreetMap / CARTO'
    }).addTo(map);
    tileLayerRef.current = tl;
  }, [tileMode, viewMode]);

  // Update Markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    const map = leafletMapRef.current;
    if (!layer || !map || viewMode !== 'map') return;
    layer.clearLayers();

    filteredComplaints.forEach((c) => {
      const color = ['Resolved', 'Citizen Verified'].includes(c.status)
        ? '#10B981'
        : ['Assigned', 'In Progress'].includes(c.status)
          ? '#38BDF8'
          : c.isEscalated
            ? '#F43F5E'
            : '#F59E0B';

      const marker = L.circleMarker([c.latitude, c.longitude], {
        radius: c.isEscalated ? 9 : 7,
        fillColor: color,
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92
      });

      marker.on('click', () => {
        setSelectedPin({ type: 'complaint', data: c });
      });

      marker.bindTooltip(`${c.trackingId} • ${c.localityName} (${c.status})`, { direction: 'top' });
      marker.addTo(layer);
    });

    filteredProjects.forEach((p) => {
      const marker = L.circleMarker([p.latitude, p.longitude], {
        radius: 8,
        fillColor: '#A855F7',
        color: '#FDE68A',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9
      });
      marker.on('click', () => setSelectedPin({ type: 'project', data: p }));
      marker.bindTooltip(`Completed Project: ${p.titleEn}`, { direction: 'top' });
      marker.addTo(layer);
    });

    if (districtFilter) {
      const d = districts.find((x) => x.id === districtFilter);
      if (d) map.setView([d.latitude, d.longitude], 10, { animate: true });
    }
  }, [filteredComplaints, filteredProjects, districtFilter, districts, viewMode]);

  // Top department counts for bar chart (Image 4 right-bottom panel)
  const deptBars = useMemo(() => {
    const map = new Map();
    filteredComplaints.forEach((c) => {
      map.set(c.departmentCode || c.departmentId, (map.get(c.departmentCode || c.departmentId) || 0) + 1);
    });
    const entries = Array.from(map.entries()).slice(0, 5);
    const max = Math.max(1, ...entries.map((e) => e[1]));
    return entries.map(([code, count]) => ({ code, count, pct: Math.round((count / max) * 100) }));
  }, [filteredComplaints]);

  return (
    <div className="space-y-4">
      {/* Top Cockpit Mode Switcher (Images 1-4 Synthesis) */}
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Karnataka Geo-Governance & 3D Smart Cockpit
            </h2>
            <p className="text-xs text-slate-400">
              Real WGS84 district & village coordinates • Pending, Processing, Resolved & Public Works layers
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === 'map'
                ? 'bg-cyan-500 text-slate-950 shadow-glow'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            Live Geo Map
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cockpit')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === 'cockpit'
                ? 'bg-cyan-500 text-slate-950 shadow-glow'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            3D Smart Cockpit
          </button>
          <button
            type="button"
            onClick={() => setViewMode('village')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === 'village'
                ? 'bg-emerald-400 text-slate-950 shadow-glow'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Trees className="w-3.5 h-3.5" />
            Rural Village HUD
          </button>
        </div>
      </div>

      {/* Main Spatial Canvas + Floating Left Filter & Right Analytics Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left HUD Panel: Filters & Governance Matrix (Images 2 & 4 style) */}
        <div className="xl:col-span-3 glass-panel hud-corner rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
              <Filter className="w-4 h-4" />
              Spatial & Governance Filters
            </div>
            <button
              type="button"
              onClick={() => {
                setDistrictFilter('');
                setDepartmentFilter('');
                setStatusFilter('all');
                setAreaFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-[11px] text-cyan-300 hover:underline"
            >
              Reset
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">District (31 Districts)</label>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="w-full bg-[#06132C] border border-cyan-500/25 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                <option value="">All 31 Karnataka Districts</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameEn} ({d.nameKn})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Department</label>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full bg-[#06132C] border border-cyan-500/25 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-cyan-400"
              >
                <option value="">All 17 Departments</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    [{dept.code}] {dept.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Status Layer</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'all', label: 'All Status' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'progress', label: 'Processing' },
                  { id: 'resolved', label: 'Resolved' }
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`px-2.5 py-1.5 rounded-lg font-medium border text-left transition ${
                      statusFilter === st.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Settlement Type</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['all', 'rural', 'urban'].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAreaFilter(a)}
                    className={`px-2 py-1.5 rounded-lg capitalize font-medium border ${
                      areaFilter === a
                        ? 'bg-blue-500/25 border-blue-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 mb-1">From Date</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full bg-[#06132C] border border-white/15 rounded-lg px-2 py-1.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">To Date</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full bg-[#06132C] border border-white/15 rounded-lg px-2 py-1.5 text-slate-200"
                />
              </div>
            </div>

            <label className="flex items-center justify-between pt-1 cursor-pointer">
              <span className="text-slate-200">Show Completed Projects</span>
              <input
                type="checkbox"
                checked={showProjects}
                onChange={(e) => setShowProjects(e.target.checked)}
                className="accent-purple-400 w-4 h-4"
              />
            </label>
          </div>

          {/* Map Legend */}
          <div className="pt-3 border-t border-white/10 space-y-1.5 text-[11px] text-slate-300">
            <div className="font-semibold text-slate-200 mb-1">Marker Legend</div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Pending / Submitted</div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overdue / Escalated</div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Assigned / In Progress</div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Resolved / Citizen Verified</div>
            <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Completed Public Project</div>
          </div>
        </div>

        {/* Center Interactive Map or 3D Cockpit */}
        <div className="xl:col-span-6 relative glass-panel rounded-2xl overflow-hidden min-h-[520px] flex flex-col">
          {viewMode === 'map' ? (
            <>
              <div className="absolute top-3 right-3 z-[450] flex items-center gap-1.5 bg-[#071633]/90 border border-cyan-400/30 rounded-xl p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setTileMode('street')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${
                    tileMode === 'street' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Civic Grid
                </button>
                <button
                  type="button"
                  onClick={() => setTileMode('satellite')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${
                    tileMode === 'satellite' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  <Satellite className="w-3.5 h-3.5" />
                  Satellite
                </button>
              </div>
              <div ref={mapDivRef} className="w-full h-[540px]" />

              {selectedPin && (
                <div className="absolute bottom-4 right-4 z-[450] max-w-sm glass-panel rounded-2xl p-3.5 border border-cyan-400/40 shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {selectedPin.type === 'complaint' ? (
                        <>
                          <span className="font-mono text-xs font-bold text-amber-300">
                            {selectedPin.data.trackingId}
                          </span>
                          <h4 className="font-bold text-sm text-white mt-0.5">{selectedPin.data.title}</h4>
                          <p className="text-xs text-slate-300 mt-1">
                            {selectedPin.data.localityName} ({selectedPin.data.localBody}) • {selectedPin.data.districtName}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="px-2 py-0.5 rounded-full text-[11px] bg-cyan-500/20 text-cyan-200">
                              {selectedPin.data.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => onInspectComplaint(selectedPin.data.trackingId)}
                              className="text-xs font-semibold text-amber-300 hover:underline"
                            >
                              Track Full Details →
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-bold text-purple-300 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> Completed Public Project
                          </span>
                          <h4 className="font-bold text-sm text-white mt-0.5">{selectedPin.data.titleEn}</h4>
                          <p className="text-xs text-slate-300 mt-1">{selectedPin.data.summaryEn}</p>
                          <p className="text-[11px] text-cyan-300 mt-1">
                            Budget: ₹{selectedPin.data.budgetLakhs} Lakhs • {selectedPin.data.districtName}
                          </p>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPin(null)}
                      className="text-slate-400 hover:text-white text-xs px-1.5"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between bg-[#071633]/80">
                <span className="text-xs font-semibold tracking-wider uppercase text-cyan-300">
                  {viewMode === 'village'
                    ? '3D Real-Scene Rural & Gram Panchayat Governance HUD'
                    : 'Karnataka Smart Governance 3D Cockpit'}
                </span>
                <span className="text-[11px] text-slate-400">
                  Showing {filteredComplaints.length} complaints • {filteredProjects.length} projects
                </span>
              </div>
              <Karnataka3DMap
                districts={districts}
                complaints={filteredComplaints}
                projects={filteredProjects}
                borderCoords={borderCoords}
                mode={viewMode === 'village' ? 'village' : 'cockpit'}
                selectedDistrictId={districtFilter || null}
                onSelectDistrict={(d) => setDistrictFilter(d.id)}
                onSelectComplaint={(c) => onInspectComplaint(c.trackingId)}
                className="flex-1 min-h-[490px]"
              />
            </div>
          )}
        </div>

        {/* Right HUD Panel: Live Analytics & Telemetry (Images 1, 3, 4 style) */}
        <div className="xl:col-span-3 glass-panel hud-corner rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
              <Activity className="w-4 h-4" />
              General Status Telemetry
            </div>
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-200 text-[10px]">LIVE + DEMO</span>
          </div>

          {/* Radial Progress Rings (Image 4 style) */}
          <div className="grid grid-cols-2 gap-3 py-2 bg-[#06132C]/70 rounded-xl border border-white/5 p-3">
            <RadialRing
              percent={stats.resolvedPct}
              color="#10B981"
              label="Resolved"
              sublabel={`${stats.resolved} cases`}
            />
            <RadialRing
              percent={stats.activePct}
              color="#F59E0B"
              label="Active Queue"
              sublabel={`${stats.pending + stats.progress} cases`}
            />
          </div>

          {/* Department Load Bars (Image 1 & 4 style) */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-200">Department Load Distribution</div>
            {deptBars.length === 0 ? (
              <div className="text-xs text-slate-400 py-3">No complaints match active filters.</div>
            ) : (
              deptBars.map((b) => (
                <div key={b.code} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-medium">{b.code}</span>
                    <span className="text-cyan-300 font-semibold">{b.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Feed of Matching Complaints */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="text-xs font-semibold text-slate-200">Filtered Geo Feed</div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {filteredComplaints.slice(0, 6).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onInspectComplaint(c.trackingId)}
                  className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-cyan-500/15 border border-white/10 transition"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono text-amber-300 font-bold">{c.trackingId}</span>
                    <span className="text-cyan-300 flex items-center gap-1">
                      {['Resolved', 'Citizen Verified'].includes(c.status) ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Clock className="w-3 h-3 text-amber-400" />
                      )}
                      {c.status}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-white truncate mt-0.5">{c.title}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {c.localityName} • {c.districtName}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
