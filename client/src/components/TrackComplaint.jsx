import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  UserCheck
} from 'lucide-react';
import { apiRequest, getProtectedMediaUrl } from '../utils/api';

const LIFECYCLE_STEPS = ['Submitted', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Citizen Verified'];

export default function TrackComplaint({ user, initialTrackingId = '', onRequireLogin }) {
  const [query, setQuery] = useState(initialTrackingId || 'KA-CC-2026-100101');
  const [complaint, setComplaint] = useState(null);
  const [myComplaints, setMyComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const fetchComplaint = async (trackingOrId) => {
    if (!trackingOrId) return;
    setLoading(true);
    setError('');
    setActionMessage('');
    try {
      const data = await apiRequest(`/api/complaints/${encodeURIComponent(trackingOrId.trim())}`);
      setComplaint(data.complaint);
    } catch (err) {
      setComplaint(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyComplaints = async () => {
    if (!user) return;
    try {
      const data = await apiRequest('/api/complaints?mine=true');
      setMyComplaints(data.complaints || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (initialTrackingId) {
      setQuery(initialTrackingId);
      fetchComplaint(initialTrackingId);
    } else {
      fetchComplaint('KA-CC-2026-100101');
    }
  }, [initialTrackingId]);

  useEffect(() => {
    fetchMyComplaints();
  }, [user]);

  const handleRate = async (e) => {
    e.preventDefault();
    if (!user) return onRequireLogin();
    try {
      await apiRequest(`/api/complaints/${complaint.id}/rate`, {
        method: 'POST',
        body: JSON.stringify({ rating, feedback })
      });
      setActionMessage('Thank you! Your rating has verified the resolution.');
      fetchComplaint(complaint.trackingId);
      fetchMyComplaints();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReopen = async (e) => {
    e.preventDefault();
    if (!user) return onRequireLogin();
    try {
      await apiRequest(`/api/complaints/${complaint.id}/reopen`, {
        method: 'POST',
        body: JSON.stringify({ reason: reopenReason })
      });
      setActionMessage('Complaint reopened and escalated back to the department officer.');
      setReopenReason('');
      fetchComplaint(complaint.trackingId);
      fetchMyComplaints();
    } catch (err) {
      setError(err.message);
    }
  };

  const currentStepIndex = complaint
    ? complaint.status === 'Reopened'
      ? 2
      : LIFECYCLE_STEPS.indexOf(complaint.status)
    : -1;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Search Bar */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Track Complaint Progress</h2>
          <p className="text-xs text-slate-400">
            Submitted → Verified → Assigned → In Progress → Resolved → Citizen Verified / Reopened
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchComplaint(query);
          }}
          className="flex items-center gap-2 w-full md:w-auto"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Tracking ID (e.g., KA-CC-2026-100101)"
            className="flex-1 md:w-72 bg-[#06132C] border border-cyan-500/30 rounded-xl px-3.5 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm flex items-center gap-1.5 hover:bg-cyan-400 transition"
          >
            <Search className="w-4 h-4" />
            Track
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {actionMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Complaint Detail & Stepper */}
        <div className="lg:col-span-8 space-y-5">
          {loading ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-cyan-300 animate-pulse">
              Loading complaint telemetry...
            </div>
          ) : complaint ? (
            <div className="glass-panel rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2.5 py-0.5 rounded-lg">
                      {complaint.trackingId}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">
                      {complaint.status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10 text-slate-200 capitalize">
                      {complaint.areaType}
                    </span>
                    {complaint.isDemo && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                        DEMO DATA
                      </span>
                    )}
                    {complaint.isEscalated && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/25 text-rose-200 border border-rose-400/40">
                        ESCALATED
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-2">{complaint.title}</h3>
                  <p className="text-sm text-slate-300 mt-1">{complaint.description}</p>
                </div>
              </div>

              {/* 6-Step Lifecycle Stepper */}
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-3">Resolution Lifecycle</div>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {LIFECYCLE_STEPS.map((step, idx) => {
                    const done = idx <= currentStepIndex;
                    return (
                      <div
                        key={step}
                        className={`p-2.5 rounded-xl border text-center transition ${
                          done
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                            : 'bg-white/5 border-white/10 text-slate-500'
                        }`}
                      >
                        <div className="text-[10px] font-bold">STEP {idx + 1}</div>
                        <div className="text-xs font-semibold mt-0.5">{step}</div>
                      </div>
                    );
                  })}
                </div>
                {complaint.status === 'Reopened' && (
                  <div className="mt-2 text-xs text-rose-300 font-medium">
                    Reopened by citizen: {complaint.reopenReason}
                  </div>
                )}
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#06132C]/70 p-4 rounded-xl border border-white/10">
                <div>
                  <span className="text-slate-400">Location Hierarchy:</span>
                  <div className="text-white font-medium mt-0.5">
                    {complaint.districtName} → {complaint.taluk} → {complaint.hobli}
                  </div>
                  <div className="text-cyan-200">
                    {complaint.localityName} • {complaint.localBody} • {complaint.ward}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Department & Officer:</span>
                  <div className="text-white font-medium mt-0.5">{complaint.departmentName}</div>
                  <div className="text-slate-300">
                    Field Worker: {complaint.fieldWorkerName || 'Pending assignment'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">GPS Coordinates:</span>
                  <div className="font-mono text-cyan-300 mt-0.5">
                    {complaint.latitude}, {complaint.longitude}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">SLA Deadline:</span>
                  <div className={`font-medium mt-0.5 ${complaint.isOverdue ? 'text-rose-300' : 'text-emerald-300'}`}>
                    {new Date(complaint.slaDeadline).toLocaleString()} {complaint.isOverdue ? '(OVERDUE)' : ''}
                  </div>
                </div>
              </div>

              {complaint.resolutionNotes && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30">
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4" />
                    Officer Resolution Summary
                  </div>
                  <p className="text-sm text-slate-200 mt-1">{complaint.resolutionNotes}</p>
                </div>
              )}

              {/* Before / After / Evidence Media */}
              {complaint.media?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    Attached Evidence & Before/After Inspection Photos
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {complaint.media.map((m) => (
                      <div key={m.id} className="rounded-xl overflow-hidden border border-white/15 bg-[#06132C]">
                        {m.mediaType === 'video' ? (
                          <video src={getProtectedMediaUrl(m.url)} controls className="w-full h-32 object-cover" />
                        ) : (
                          <img
                            src={getProtectedMediaUrl(m.url)}
                            alt={m.mediaStage}
                            className="w-full h-32 object-cover"
                          />
                        )}
                        <div className="px-2 py-1 text-[10px] uppercase font-bold text-cyan-300 flex justify-between">
                          <span>{m.mediaStage}</span>
                          <span className="text-slate-400 truncate max-w-[90px]">{m.originalName}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Citizen Rating & Reopen Controls */}
              {['Resolved', 'Citizen Verified'].includes(complaint.status) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <form onSubmit={handleRate} className="p-4 rounded-xl bg-[#06132C]/80 border border-emerald-400/30 space-y-3">
                    <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Rate & Verify Resolution
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRating(s)}
                          className={`p-1 ${s <= rating ? 'text-amber-400' : 'text-slate-600'}`}
                        >
                          <Star className="w-5 h-5 fill-current" />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Optional feedback on work quality..."
                      className="w-full bg-[#091A3A] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400"
                    >
                      Confirm & Rate Resolution
                    </button>
                  </form>

                  <form onSubmit={handleReopen} className="p-4 rounded-xl bg-[#06132C]/80 border border-rose-400/30 space-y-3">
                    <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                      <RefreshCw className="w-4 h-4" />
                      Unsatisfactory Work? Reopen Case
                    </div>
                    <input
                      type="text"
                      required
                      value={reopenReason}
                      onChange={(e) => setReopenReason(e.target.value)}
                      placeholder="Explain why the issue is still unresolved..."
                      className="w-full bg-[#091A3A] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-lg bg-rose-500/25 border border-rose-400 text-rose-200 font-bold text-xs hover:bg-rose-500/40"
                    >
                      Reopen Complaint
                    </button>
                  </form>
                </div>
              )}

              {/* Timeline History */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-xs font-semibold text-slate-300">Audit Timeline</div>
                {complaint.history?.map((h) => (
                  <div key={h.id} className="flex items-start gap-3 text-xs bg-white/5 p-2.5 rounded-xl">
                    <Clock className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="text-white font-semibold">
                        {h.fromStatus ? `${h.fromStatus} → ` : ''}
                        {h.toStatus}
                      </div>
                      <div className="text-slate-300">{h.remarks}</div>
                    </div>
                    <div className="text-[10px] text-slate-400 shrink-0">
                      {new Date(h.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-10 text-center text-slate-400">
              Enter a Karnataka CivicConnect Tracking ID above to view live complaint progress.
            </div>
          )}
        </div>

        {/* Citizen's Own Complaints Sidebar */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-cyan-300">My Submitted Complaints</h3>
          {!user ? (
            <div className="text-xs text-slate-400 space-y-3 py-4">
              <p>Sign in to view all complaints filed from your citizen account, receive real-time alerts, and rate resolved works.</p>
              <button
                type="button"
                onClick={onRequireLogin}
                className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
              >
                Citizen Sign In
              </button>
            </div>
          ) : myComplaints.length === 0 ? (
            <div className="text-xs text-slate-400 py-4">You haven't filed any complaints yet.</div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {myComplaints.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setQuery(c.trackingId);
                    fetchComplaint(c.trackingId);
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    complaint?.id === c.id
                      ? 'bg-cyan-500/20 border-cyan-400'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="flex justify-between text-[10px]">
                    <span className="font-mono font-bold text-amber-300">{c.trackingId}</span>
                    <span className="text-cyan-200">{c.status}</span>
                  </div>
                  <div className="text-xs font-semibold text-white mt-1 line-clamp-2">{c.title}</div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    {c.localityName} • {c.departmentCode}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
