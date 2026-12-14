import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Building2,
  Download,
  Shield,
  TrendingUp,
  UserPlus,
  Users
} from 'lucide-react';
import { apiRequest } from '../utils/api';

export default function AdminPortal({ user, districts, departments, onRequireLogin, onRefreshAll }) {
  const [tab, setTab] = useState('overview'); // 'overview' | 'delayed' | 'users' | 'governance'
  const [dashboard, setDashboard] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Create officer form
  const [offName, setOffName] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offPassword, setOffPassword] = useState('');
  const [offDept, setOffDept] = useState('pwd');
  const [offDistrict, setOffDistrict] = useState('bengaluru-urban');

  const loadAdminData = async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      const [dash, usr] = await Promise.all([
        apiRequest('/api/admin/dashboard'),
        apiRequest('/api/admin/users')
      ]);
      setDashboard(dash);
      setUsersList(usr.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto glass-panel rounded-2xl p-8 text-center space-y-4">
        <Shield className="w-12 h-12 text-cyan-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">State-Level Admin Command Center</h2>
        <p className="text-sm text-slate-300">
          Sign in with the State Administrator demo account to manage all 31 Karnataka districts, 17 departments, citizen & officer accounts, SLA escalations, and export analytical reports.
        </p>
        <button
          type="button"
          onClick={onRequireLogin}
          className="px-6 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm hover:bg-cyan-400"
        >
          Open Sign-In & Admin Demo Account
        </button>
      </div>
    );
  }

  const escalateCase = async (id, trackingId) => {
    try {
      await apiRequest(`/api/admin/complaints/${id}/escalate`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Escalated by State Administrator due to SLA deadline breach.' })
      });
      setMessage(`Escalated ${trackingId} to Critical priority & notified officer.`);
      loadAdminData();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const createOfficer = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiRequest('/api/admin/users/officers', {
        method: 'POST',
        body: JSON.stringify({
          fullName: offName,
          email: offEmail,
          password: offPassword,
          departmentId: offDept,
          districtId: offDistrict
        })
      });
      setMessage(`Created officer account for ${offName}.`);
      setOffName('');
      setOffEmail('');
      setOffPassword('');
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleUserActive = async (u) => {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive })
      });
      loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateDeptSla = async (deptId, currentSla) => {
    const val = window.prompt('Enter new SLA deadline (hours):', String(currentSla));
    if (!val || Number.isNaN(Number(val))) return;
    try {
      await apiRequest(`/api/admin/departments/${deptId}`, {
        method: 'PATCH',
        body: JSON.stringify({ slaHours: Number(val) })
      });
      setMessage(`Updated SLA to ${val} hours.`);
      loadAdminData();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const downloadCsvReport = async () => {
    try {
      const csvText = await apiRequest('/api/admin/reports/export?format=csv');
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `karnataka-civicconnect-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield className="w-6 h-6 text-cyan-400" />
            Karnataka State Administration & Escalation Command
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            31 Districts • 17 Departments • SLA Monitoring • Citizen & Officer Governance
          </p>
        </div>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 hover:brightness-105"
        >
          <Download className="w-4 h-4" />
          Export Analytical CSV Report
        </button>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Analytics & Performance', icon: TrendingUp },
          { id: 'delayed', label: `Delayed & Escalations (${dashboard?.delayedComplaints?.length || 0})`, icon: AlertOctagon },
          { id: 'users', label: `Citizens & Officers (${usersList.length})`, icon: Users },
          { id: 'governance', label: 'Departments & Districts SLA', icon: Building2 }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition ${
                tab === item.id
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'glass-panel text-slate-200 border-white/10 hover:border-cyan-400/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-sm">{error}</div>}
      {message && <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-sm">{message}</div>}

      {loading && !dashboard ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-cyan-300 animate-pulse">Loading state telemetry...</div>
      ) : null}

      {tab === 'overview' && dashboard && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
            <h3 className="text-sm font-bold text-cyan-300 mb-3">Department Performance & SLA</h3>
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2">Department</th>
                  <th className="py-2">SLA</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Resolved</th>
                  <th className="py-2">Escalated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {dashboard.byDepartment.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 font-medium text-white">{d.code} — {d.nameEn}</td>
                    <td className="py-2 text-cyan-300">{d.slaHours}h</td>
                    <td className="py-2 font-bold text-white">{d.total}</td>
                    <td className="py-2 text-emerald-300">{d.resolved}</td>
                    <td className="py-2 text-rose-300">{d.escalated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="glass-panel rounded-2xl p-5 overflow-x-auto max-h-[520px] overflow-y-auto">
            <h3 className="text-sm font-bold text-cyan-300 mb-3">District-Wise Rural vs Urban Load (31 Districts)</h3>
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2">District</th>
                  <th className="py-2">Region</th>
                  <th className="py-2">Rural</th>
                  <th className="py-2">Urban</th>
                  <th className="py-2">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {dashboard.byDistrict.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 font-medium text-white">{d.nameEn}</td>
                    <td className="py-2 text-slate-400">{d.region}</td>
                    <td className="py-2 text-emerald-300">{d.rural}</td>
                    <td className="py-2 text-sky-300">{d.urban}</td>
                    <td className="py-2 font-bold text-white">{d.resolved}/{d.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'delayed' && dashboard && (
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-rose-300">Overdue / Delayed Complaints Beyond SLA</h3>
          {dashboard.delayedComplaints.length === 0 ? (
            <div className="text-xs text-emerald-300 py-6">Zero overdue complaints right now!</div>
          ) : (
            <div className="space-y-3">
              {dashboard.delayedComplaints.map((c) => (
                <div key={c.id} className="p-4 rounded-xl bg-[#06132C]/80 border border-rose-400/30 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-amber-300">{c.trackingId}</span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/25 text-rose-200 font-bold">
                        +{c.hoursOverdue}h overdue
                      </span>
                      <span className="text-slate-400">{c.districtName} • {c.departmentName}</span>
                    </div>
                    <div className="font-semibold text-white mt-1">{c.title}</div>
                    {c.isEscalated && (
                      <div className="text-xs text-amber-300 mt-0.5">Escalated: {c.escalatedReason}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => escalateCase(c.id, c.trackingId)}
                    className="px-4 py-2 rounded-xl bg-rose-500 text-white font-bold text-xs hover:bg-rose-400 transition"
                  >
                    {c.isEscalated ? 'Re-Escalate Urgent' : 'Escalate Overdue Case'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={createOfficer} className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-3 text-xs h-fit">
            <h3 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Create Department Officer
            </h3>
            <input
              type="text"
              required
              placeholder="Officer Full Name"
              value={offName}
              onChange={(e) => setOffName(e.target.value)}
              className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="email"
              required
              placeholder="Official / Demo Email"
              value={offEmail}
              onChange={(e) => setOffEmail(e.target.value)}
              className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={offPassword}
              onChange={(e) => setOffPassword(e.target.value)}
              className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
            />
            <select
              value={offDept}
              onChange={(e) => setOffDept(e.target.value)}
              className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.nameEn}</option>
              ))}
            </select>
            <select
              value={offDistrict}
              onChange={(e) => setOffDistrict(e.target.value)}
              className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2 text-white"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.nameEn}</option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400"
            >
              Register Officer Account
            </button>
          </form>

          <div className="lg:col-span-8 glass-panel rounded-2xl p-5 overflow-x-auto">
            <h3 className="text-sm font-bold text-cyan-300 mb-3">Registered Citizens, Officers & Admins</h3>
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2">Name</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Dept / District</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5">
                      <div className="font-semibold text-white">{u.fullName}</div>
                      <div className="text-slate-400 text-[11px]">{u.email}</div>
                    </td>
                    <td className="py-2.5 uppercase font-bold text-cyan-300">{u.role}</td>
                    <td className="py-2.5 text-slate-300">
                      {u.departmentId || '—'} / {u.districtId || 'Statewide'}
                    </td>
                    <td className="py-2.5">
                      <span className={u.isActive ? 'text-emerald-300' : 'text-rose-300'}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-2.5">
                      {u.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => toggleUserActive(u)}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'governance' && dashboard && (
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-cyan-300">Manage Department SLA Targets</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {dashboard.byDepartment.map((d) => (
              <div key={d.id} className="p-3.5 rounded-xl bg-[#06132C]/80 border border-white/10 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-white">{d.code} — {d.nameEn}</div>
                  <div className="text-cyan-300 mt-0.5">Target SLA: {d.slaHours} hours</div>
                </div>
                <button
                  type="button"
                  onClick={() => updateDeptSla(d.id, d.slaHours)}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 hover:bg-cyan-500/30"
                >
                  Edit SLA
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
