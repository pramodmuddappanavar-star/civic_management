import React, { useEffect, useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Clock, HardHat, Save } from 'lucide-react';
import { apiRequest } from '../utils/api';

const TRANSITIONS = {
  Submitted: ['Verified', 'Assigned', 'In Progress'],
  Verified: ['Assigned', 'In Progress', 'Resolved'],
  Assigned: ['In Progress', 'Resolved'],
  'In Progress': ['Resolved'],
  Reopened: ['Verified', 'Assigned', 'In Progress', 'Resolved'],
  Resolved: [],
  'Citizen Verified': []
};

export default function OfficerPortal({ user, onRequireLogin, onRefreshAll }) {
  const [complaints, setComplaints] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [nextStatus, setNextStatus] = useState('');
  const [fieldWorkerName, setFieldWorkerName] = useState('');
  const [fieldWorkerPhone, setFieldWorkerPhone] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [beforeFile, setBeforeFile] = useState(null);
  const [afterFile, setAfterFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadQueue = async () => {
    if (!user || !['officer', 'admin'].includes(user.role)) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/complaints?assignedToMe=true');
      setComplaints(data.complaints || []);
      if (data.complaints?.length && !selected) {
        selectItem(data.complaints[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectItem = (item) => {
    setSelected(item);
    setFieldWorkerName(item.fieldWorkerName || '');
    setFieldWorkerPhone(item.fieldWorkerPhone || '');
    setResolutionNotes(item.resolutionNotes || '');
    const opts = TRANSITIONS[item.status] || [];
    setNextStatus(opts[0] || item.status);
    setBeforeFile(null);
    setAfterFile(null);
    setSuccess('');
  };

  useEffect(() => {
    loadQueue();
  }, [user]);

  if (!user || !['officer', 'admin'].includes(user.role)) {
    return (
      <div className="max-w-2xl mx-auto glass-panel rounded-2xl p-8 text-center space-y-4">
        <HardHat className="w-12 h-12 text-amber-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Department Officer Portal</h2>
        <p className="text-sm text-slate-300">
          Sign in with an Officer or State Admin account (e.g., PWD, Water Supply, Municipal, or RDPR Demo Officer) to assign field workers, upload before/after photos, and resolve grievances.
        </p>
        <button
          type="button"
          onClick={onRequireLogin}
          className="px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm hover:bg-amber-300"
        >
          Open Sign-In & Demo Accounts
        </button>
      </div>
    );
  }

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      if (nextStatus) fd.append('status', nextStatus);
      if (fieldWorkerName) fd.append('fieldWorkerName', fieldWorkerName);
      if (fieldWorkerPhone) fd.append('fieldWorkerPhone', fieldWorkerPhone);
      if (resolutionNotes) fd.append('resolutionNotes', resolutionNotes);
      if (beforeFile) fd.append('beforePhoto', beforeFile);
      if (afterFile) fd.append('afterPhoto', afterFile);

      const res = await apiRequest(`/api/complaints/${selected.id}/officer`, {
        method: 'PATCH',
        body: fd
      });
      setSuccess(`Updated ${res.complaint.trackingId} → ${res.complaint.status}`);
      await loadQueue();
      selectItem(res.complaint);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const overdueCount = complaints.filter((c) => c.isOverdue).length;

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <HardHat className="w-6 h-6 text-cyan-400" />
            Officer Action Dashboard {user.departmentId ? `(${user.departmentId.toUpperCase()})` : '(All Departments)'}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Logged in as <strong>{user.fullName}</strong> • Monitor SLA deadlines, dispatch field crews, and upload before/after proof.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
            Active Queue: <strong>{complaints.length}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200">
            Overdue SLA: <strong>{overdueCount}</strong>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-sm">{error}</div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Queue List */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-4 space-y-2.5 max-h-[650px] overflow-y-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
            Department Grievance Queue
          </div>
          {loading ? (
            <div className="text-xs text-cyan-300 py-8 text-center animate-pulse">Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">No complaints assigned to this department yet.</div>
          ) : (
            complaints.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectItem(c)}
                className={`w-full text-left p-3.5 rounded-xl border transition ${
                  selected?.id === c.id
                    ? 'bg-cyan-500/20 border-cyan-400'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-amber-300">{c.trackingId}</span>
                  <div className="flex items-center gap-1.5">
                    {c.isOverdue && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 font-bold text-[10px]">
                        OVERDUE
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-white/10 text-cyan-200">{c.status}</span>
                  </div>
                </div>
                <div className="text-sm font-semibold text-white mt-1 line-clamp-1">{c.title}</div>
                <div className="text-xs text-slate-400 mt-1 flex justify-between">
                  <span>{c.localityName}, {c.districtName}</span>
                  <span className="text-slate-300">{c.priority}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Action Editor */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
          {!selected ? (
            <div className="text-sm text-slate-400 py-16 text-center">
              Select a complaint from the queue to manage status and field resolution.
            </div>
          ) : (
            <form onSubmit={handleUpdate} className="space-y-5">
              <div className="border-b border-white/10 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-amber-300">{selected.trackingId}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs bg-cyan-500/20 text-cyan-200">
                    Current: {selected.status}
                  </span>
                  {selected.isOverdue && (
                    <span className="text-xs text-rose-300 flex items-center gap-1 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      SLA Deadline Passed
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white mt-2">{selected.title}</h3>
                <p className="text-xs text-slate-300 mt-1">{selected.description}</p>
                <div className="text-xs text-cyan-300 mt-2 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5" />
                  SLA Deadline: {new Date(selected.slaDeadline).toLocaleString()} • {selected.localBody} ({selected.ward})
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Update Workflow Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full bg-[#06132C] border border-cyan-500/30 rounded-xl px-3 py-2 text-white"
                  >
                    <option value={selected.status}>Keep: {selected.status}</option>
                    {(TRANSITIONS[selected.status] || []).map((st) => (
                      <option key={st} value={st}>Move to → {st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Assign Field Worker / Engineer</label>
                  <input
                    type="text"
                    value={fieldWorkerName}
                    onChange={(e) => setFieldWorkerName(e.target.value)}
                    placeholder="e.g., Suresh Gowda (AE)"
                    className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Field Worker Contact</label>
                  <input
                    type="text"
                    value={fieldWorkerPhone}
                    onChange={(e) => setFieldWorkerPhone(e.target.value)}
                    placeholder="+91-98450-XXXXX"
                    className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 font-medium mb-1">
                  Resolution / Action Taken Description
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe repair work completed, materials used, or field verification remarks..."
                  className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              {/* Before & After Photo Uploads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="p-3 rounded-xl bg-[#06132C] border border-dashed border-amber-400/40 cursor-pointer hover:bg-amber-500/5">
                  <div className="flex items-center gap-2 font-semibold text-amber-300 mb-1">
                    <Camera className="w-4 h-4" />
                    Upload "BEFORE" Photo
                  </div>
                  <div className="text-slate-400 truncate">
                    {beforeFile ? beforeFile.name : 'Choose site inspection image...'}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setBeforeFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>

                <label className="p-3 rounded-xl bg-[#06132C] border border-dashed border-emerald-400/40 cursor-pointer hover:bg-emerald-500/5">
                  <div className="flex items-center gap-2 font-semibold text-emerald-300 mb-1">
                    <Camera className="w-4 h-4" />
                    Upload "AFTER" Resolution Photo
                  </div>
                  <div className="text-slate-400 truncate">
                    {afterFile ? afterFile.name : 'Choose completed work image...'}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAfterFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-sm flex items-center gap-2 hover:opacity-95 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving Update...' : 'Save Officer Action'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
