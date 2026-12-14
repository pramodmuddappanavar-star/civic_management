import React, { useState } from 'react';
import { KeyRound, ShieldCheck, UserPlus, X } from 'lucide-react';
import { apiRequest, setToken } from '../utils/api';

const DEMO_ACCOUNTS = [
  { label: 'Urban Citizen (Demo)', email: 'citizen@civicconnect.ka.demo', role: 'Citizen' },
  { label: 'Rural Citizen (Demo)', email: 'rural.citizen@civicconnect.ka.demo', role: 'Citizen' },
  { label: 'PWD Dept Officer (Demo)', email: 'officer.pwd@civicconnect.ka.demo', role: 'Officer' },
  { label: 'Water Supply Officer (Demo)', email: 'officer.water@civicconnect.ka.demo', role: 'Officer' },
  { label: 'State Admin (Demo)', email: 'admin@civicconnect.ka.demo', role: 'Admin' }
];

export default function AuthModal({ isOpen, onClose, districts, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [districtId, setDistrictId] = useState('bengaluru-urban');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const submitForm = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { fullName, email, phone, password, districtId, preferredLanguage };
      const data = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) });
      setToken(data.token);
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (demoEmail) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'Karnataka@2026' })
      });
      setToken(data.token);
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg glass-panel rounded-2xl p-6 border border-cyan-400/35 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-6 h-6 text-cyan-400" />
          <h3 className="text-lg font-bold text-white">
            {mode === 'login' ? 'Karnataka CivicConnect Sign In' : 'Create Citizen Account'}
          </h3>
        </div>

        <div className="flex gap-2 mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'login' ? 'bg-cyan-500 text-slate-950' : 'bg-white/5 text-slate-300'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'register' ? 'bg-cyan-500 text-slate-950' : 'bg-white/5 text-slate-300'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Citizen Registration
          </button>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={submitForm} className="space-y-3 text-xs">
          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                placeholder="Full Name (e.g., Kavya Hegde)"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  placeholder="Mobile (+91-...)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                />
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2.5 text-white"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>{d.nameEn}</option>
                  ))}
                </select>
              </div>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3 py-2.5 text-white"
              >
                <option value="en">Preferred Language: English</option>
                <option value="kn">ಆದ್ಯತೆಯ ಭಾಷೆ: ಕನ್ನಡ (Kannada)</option>
              </select>
            </>
          )}

          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-[#06132C] border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm hover:brightness-105 disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Citizen Account'}
          </button>
        </form>

        {/* Clearly Labelled Demo Accounts */}
        <div className="mt-5 pt-4 border-t border-white/10">
          <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider mb-2">
            Demo Accounts (1-Click Evaluation Login)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => quickDemoLogin(acc.email)}
                className="text-left px-3 py-2 rounded-xl bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 transition text-[11px]"
              >
                <div className="font-semibold text-white">{acc.label}</div>
                <div className="text-cyan-300 font-mono text-[10px] truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
