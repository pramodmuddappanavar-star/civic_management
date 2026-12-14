import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  Box,
  Building2,
  CheckCircle2,
  Clock,
  Construction,
  Droplets,
  FileText,
  Globe2,
  GraduationCap,
  HardHat,
  HeartPulse,
  Home,
  Info,
  Layers,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Search,
  Shield,
  ShieldAlert,
  Sprout,
  Trash2,
  Trees,
  User,
  Users,
  Waves,
  X,
  Zap
} from 'lucide-react';
import { TRANSLATIONS } from './i18n/translations';
import { apiRequest, getToken, setToken } from './utils/api';
import { CivicCrest, HampiChariotIllustration, VidhanaSoudhaBackdrop } from './components/KarnatakaVisuals';
import Karnataka3DMap from './components/Karnataka3DMap';
import LiveMapCockpit from './components/LiveMapCockpit';
import ComplaintForm from './components/ComplaintForm';
import TrackComplaint from './components/TrackComplaint';
import OfficerPortal from './components/OfficerPortal';
import AdminPortal from './components/AdminPortal';
import AuthModal from './components/AuthModal';

const DEPT_ICONS = {
  Construction,
  Trash2,
  Home,
  Droplets,
  Zap,
  HeartPulse,
  GraduationCap,
  Sprout,
  ShieldAlert,
  Bus: MapPin,
  Trees,
  Landmark: Building2,
  Leaf,
  Building2,
  Users,
  PackageCheck,
  Waves
};

function AnimatedCounter({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = Number(value || 0);
    if (target === 0) {
      setDisplay(0);
      return;
    }
    let frame = 0;
    const steps = 18;
    const timer = setInterval(() => {
      frame += 1;
      setDisplay(Math.round((target * frame) / steps));
      if (frame >= steps) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{display.toLocaleString()}</span>;
}

export default function App() {
  const [lang, setLang] = useState('en');
  const t = TRANSLATIONS[lang];

  const [activePage, setActivePage] = useState('home'); // home | departments | report | track | map | cockpit | officer | admin | about
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [districts, setDistricts] = useState([]);
  const [borderCoords, setBorderCoords] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [projects, setProjects] = useState([]);
  const [kpis, setKpis] = useState({
    totalComplaints: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    districtsCovered: 31,
    includesDemoData: true
  });

  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const [preselectedDeptId, setPreselectedDeptId] = useState('');
  const [trackTargetId, setTrackTargetId] = useState('');
  const [deptSearch, setDeptSearch] = useState('');
  const [deptCat, setDeptCat] = useState('All');
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | 'contact' | null
  const [javaStatus, setJavaStatus] = useState('checking');

  const loadBootstrapData = async () => {
    try {
      const [distRes, deptRes, overviewRes, compRes, healthRes] = await Promise.all([
        apiRequest('/api/meta/districts'),
        apiRequest('/api/meta/departments'),
        apiRequest('/api/meta/overview'),
        apiRequest('/api/complaints'),
        apiRequest('/api/health').catch(() => null)
      ]);
      setDistricts(distRes.districts || []);
      setBorderCoords(distRes.borderCoords || []);
      setDepartments(deptRes.departments || []);
      setKpis(overviewRes.kpis || kpis);
      setProjects(overviewRes.projects || []);
      setComplaints(compRes.complaints || []);
      if (healthRes?.javaEngine?.status === 'ok') {
        setJavaStatus(`Java ${healthRes.javaEngine.javaVersion} Online`);
      } else {
        setJavaStatus('Fallback Mode');
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  };

  const loadNotifications = async () => {
    if (!getToken()) return;
    try {
      const data = await apiRequest('/api/notifications');
      setNotifications(data.notifications || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBootstrapData();
    if (getToken()) {
      apiRequest('/api/auth/me')
        .then((res) => {
          setUser(res.user);
          if (res.user?.preferredLanguage) setLang(res.user.preferredLanguage);
          loadNotifications();
        })
        .catch(() => {
          setToken('');
        });
    }
  }, []);

  const handleAuthSuccess = (loggedUser) => {
    setUser(loggedUser);
    if (loggedUser?.preferredLanguage) setLang(loggedUser.preferredLanguage);
    loadNotifications();
    loadBootstrapData();
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setNotifications([]);
    setNotifOpen(false);
    if (['officer', 'admin'].includes(activePage)) setActivePage('home');
  };

  const toggleLanguage = async () => {
    const next = lang === 'en' ? 'kn' : 'en';
    setLang(next);
    if (user) {
      try {
        await apiRequest('/api/auth/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLanguage: next })
        });
      } catch {
        // ignore
      }
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const shortcutDepts = [
    departments.find((d) => d.id === 'pwd'),
    departments.find((d) => d.id === 'water'),
    departments.find((d) => d.id === 'municipal'),
    departments.find((d) => d.id === 'electricity'),
    departments.find((d) => d.id === 'health'),
    departments.find((d) => d.id === 'education')
  ].filter(Boolean);

  const navItems = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'departments', label: t.navDepartments, icon: Layers },
    { id: 'report', label: t.navReport, icon: FileText },
    { id: 'track', label: t.navTrack, icon: Search },
    { id: 'map', label: t.navMap, icon: MapPin },
    { id: 'cockpit', label: t.navCockpit, icon: Box },
    { id: 'officer', label: t.navOfficer, icon: HardHat },
    { id: 'admin', label: t.navAdmin, icon: Shield },
    { id: 'about', label: t.navAbout, icon: Info }
  ];

  const filteredDepartments = departments.filter((d) => {
    if (deptCat !== 'All' && d.category !== deptCat) return false;
    if (!deptSearch.trim()) return true;
    const q = deptSearch.toLowerCase();
    return (
      d.nameEn.toLowerCase().includes(q) ||
      d.nameKn.toLowerCase().includes(q) ||
      d.code.toLowerCase().includes(q) ||
      d.descriptionEn.toLowerCase().includes(q)
    );
  });

  const deptCategories = ['All', ...new Set(departments.map((d) => d.category))];

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      {/* Top Smart Governance Header (Image 5 Inspired) */}
      <header className="sticky top-0 z-40 bg-[#040E24]/85 backdrop-blur-xl border-b border-cyan-400/15">
        <div className="max-w-[1400px] mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          {/* Brand Crest */}
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="flex items-center gap-3 text-left shrink-0"
          >
            <CivicCrest className="w-10 h-10 sm:w-11 sm:h-11" />
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-wide leading-tight">
                <span className="text-white">{t.brandTitle} </span>
                <span className="text-amber-400">{t.brandAccent}</span>
              </div>
              <div className="text-[9px] sm:text-[10px] tracking-wider text-slate-300 font-semibold">
                {t.brandSub}
              </div>
              <div className="text-[8px] tracking-widest text-cyan-300/85 hidden sm:block">
                {t.brandTag}
              </div>
            </div>
          </button>

          {/* Desktop Center Navigation */}
          <nav className="hidden xl:flex items-center gap-1 bg-[#081736]/80 border border-white/10 rounded-2xl p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-glow'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Language, Notifications, Auth */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-3 py-1.5 rounded-xl bg-[#0A1D42] border border-cyan-400/25 text-xs font-semibold text-slate-200 hover:border-cyan-400 flex items-center gap-1.5"
            >
              <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>{lang === 'en' ? 'ಕನ್ನಡ | English' : 'English | ಕನ್ನಡ'}</span>
            </button>

            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="p-2 rounded-xl bg-[#0A1D42] border border-white/15 hover:border-cyan-400/40 relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4 text-cyan-300" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 glass-panel rounded-2xl p-3 border border-cyan-400/35 shadow-2xl z-50">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                      <span className="text-xs font-bold text-cyan-300">Notifications</span>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] text-slate-300 hover:text-white"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="text-xs text-slate-400 py-4 text-center">No notifications yet.</div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-2 rounded-xl text-xs border ${
                              n.isRead ? 'bg-white/5 border-white/5 text-slate-400' : 'bg-cyan-500/15 border-cyan-400/30 text-white'
                            }`}
                          >
                            <div className="font-semibold">{n.title}</div>
                            <div className="text-[11px] mt-0.5">{n.message}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0A1D42] border border-cyan-400/30 text-xs">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-semibold text-white max-w-[130px] truncate">{user.fullName}</span>
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] uppercase font-bold">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.logoutBtn}
                  className="p-2 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-200 hover:bg-rose-500/30"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold shadow-glow hover:brightness-110 flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" />
                <span>{t.loginBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              className="xl:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-slate-200"
              aria-label="Toggle Menu"
            >
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenu && (
          <div className="xl:hidden border-t border-white/10 bg-[#05122D] px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenu(false);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    activePage === item.id ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {/* HERO SECTION (Directly modeled after Reference Image 5) */}
              <section className="relative overflow-hidden border-b border-cyan-400/15">
                <VidhanaSoudhaBackdrop />

                <div className="relative z-10 max-w-[1400px] mx-auto px-4 pt-8 pb-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    {/* Left Hero Headline & CTAs */}
                    <div className="lg:col-span-6 space-y-5">
                      <motion.h1
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35 }}
                        className="text-4xl sm:text-5xl xl:text-[54px] font-extrabold leading-[1.08] tracking-tight"
                      >
                        <span className="block text-white">{t.heroLine1}</span>
                        <span className="block text-amber-400">{t.heroLine2}</span>
                        <span className="block text-white">{t.heroLine3}</span>
                      </motion.h1>

                      <p className="text-base sm:text-lg text-slate-200/90 max-w-xl">
                        {t.heroDesc}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setActivePage('report')}
                          className="px-6 py-3.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm shadow-gold hover:brightness-105 transition flex items-center gap-2"
                        >
                          {t.ctaRaise}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActivePage('track')}
                          className="px-6 py-3.5 rounded-full bg-[#091C42]/80 border border-cyan-400/35 text-white font-bold text-sm hover:bg-cyan-500/15 transition flex items-center gap-2 backdrop-blur-md"
                        >
                          <MapPin className="w-4 h-4 text-cyan-400" />
                          {t.ctaTrack}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Right Interactive 3D Karnataka State Map */}
                    <div className="lg:col-span-6 relative">
                      <Karnataka3DMap
                        districts={districts}
                        complaints={complaints}
                        projects={projects}
                        borderCoords={borderCoords}
                        mode="hero"
                        onSelectDistrict={() => setActivePage('map')}
                        className="h-[360px] sm:h-[420px] border border-cyan-400/20 bg-[#05122B]/30"
                      />
                      <div className="text-right mt-2 pr-2 italic text-sm text-cyan-200/80 font-medium">
                        {t.developedFor}
                      </div>
                    </div>
                  </div>

                  {/* 4 GLASSMORPHIC KPI CARDS (Image 5 Blueprint) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
                    <div className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4 relative overflow-hidden">
                      <div className="w-12 h-12 rounded-full bg-blue-500/20 border border-blue-400/40 flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6 text-blue-300" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-300 font-medium">{t.kpiReceived}</div>
                        <div className="text-2xl font-extrabold text-white mt-0.5 flex items-center gap-2">
                          <AnimatedCounter value={kpis.totalComplaints} />
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-bold">
                            {t.demoBadge}
                          </span>
                        </div>
                        <div className="text-xs text-emerald-400 font-semibold mt-0.5">↑ +12%</div>
                      </div>
                    </div>

                    <div className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                        <Clock className="w-6 h-6 text-amber-300" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-300 font-medium">{t.kpiProgress}</div>
                        <div className="text-2xl font-extrabold text-white mt-0.5">
                          <AnimatedCounter value={kpis.inProgress + kpis.pending} />
                        </div>
                        <div className="text-xs text-emerald-400 font-semibold mt-0.5">↑ +8%</div>
                      </div>
                    </div>

                    <div className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6 text-emerald-300" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-300 font-medium">{t.kpiResolved}</div>
                        <div className="text-2xl font-extrabold text-white mt-0.5">
                          <AnimatedCounter value={kpis.resolved} />
                        </div>
                        <div className="text-xs text-emerald-400 font-semibold mt-0.5">↑ +15%</div>
                      </div>
                    </div>

                    <div className="glass-panel glass-card-hover rounded-2xl p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-purple-500/20 border border-purple-400/40 flex items-center justify-center shrink-0">
                        <MapPin className="w-6 h-6 text-purple-300" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-300 font-medium">{t.kpiDistricts}</div>
                        <div className="text-2xl font-extrabold text-white mt-0.5">
                          <AnimatedCounter value={kpis.districtsCovered} /> / 31
                        </div>
                        <div className="text-xs text-emerald-400 font-semibold mt-0.5">↑ 100%</div>
                      </div>
                    </div>
                  </div>

                  {/* DEPARTMENT SHORTCUTS + HAMPI SUSTAINABLE FEATURE CARD (Image 5 Blueprint) */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 mt-7 items-stretch">
                    <div className="xl:col-span-9 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                          <Layers className="w-4 h-4 text-amber-400" />
                          {t.deptShortcuts}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActivePage('departments')}
                          className="text-xs font-semibold text-amber-400 hover:underline flex items-center gap-1"
                        >
                          {t.viewAllDepts}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                        {shortcutDepts.map((dept) => {
                          const Icon = DEPT_ICONS[dept.icon] || Building2;
                          return (
                            <button
                              key={dept.id}
                              type="button"
                              onClick={() => {
                                setPreselectedDeptId(dept.id);
                                setActivePage('report');
                              }}
                              className="glass-panel glass-card-hover rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2.5 min-h-[120px]"
                            >
                              <div
                                className="w-11 h-11 rounded-xl flex items-center justify-center border border-white/15"
                                style={{ backgroundColor: `${dept.accentColor}22` }}
                              >
                                <Icon className="w-6 h-6" style={{ color: dept.accentColor }} />
                              </div>
                              <span className="text-xs font-semibold text-slate-100 leading-snug">
                                {dept.code === 'PWD'
                                  ? lang === 'kn' ? 'ರಸ್ತೆಗಳು ಮತ್ತು ಪಿಡಬ್ಲ್ಯೂಡಿ' : 'Roads & PWD'
                                  : dept.code === 'DMA'
                                    ? lang === 'kn' ? 'ನೈರ್ಮಲ್ಯ ಮತ್ತು ಪೌರಾಡಳಿತ' : 'Sanitation & Municipal'
                                    : lang === 'kn' ? dept.nameKn : dept.nameEn.split('(')[0].trim()}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Hampi Feature Card */}
                    <div className="xl:col-span-3 glass-panel rounded-2xl overflow-hidden flex items-stretch border border-amber-400/25">
                      <div className="w-2/5 relative min-h-[140px]">
                        <HampiChariotIllustration className="w-full h-full" />
                      </div>
                      <div className="w-3/5 p-4 flex flex-col justify-between">
                        <div className="text-sm font-bold text-white leading-snug">
                          {t.sustainableTitle}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActivePage('about')}
                          className="mt-3 self-start px-3.5 py-1.5 rounded-full border border-amber-400/60 text-amber-300 text-xs font-bold hover:bg-amber-400 hover:text-slate-950 transition flex items-center gap-1"
                        >
                          {t.knowMore}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {activePage === 'departments' && (
            <motion.div
              key="departments"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-[1400px] mx-auto px-4 py-8 space-y-6"
            >
              <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">Centralized Karnataka Department Directory (17 Departments)</h2>
                  <p className="text-sm text-slate-300 mt-1">
                    Rural Gram Panchayats & Urban Municipalities connected to dedicated SLA-tracked departments.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={deptSearch}
                    onChange={(e) => setDeptSearch(e.target.value)}
                    placeholder="Search department or Kannada name..."
                    className="bg-[#06132C] border border-cyan-500/30 rounded-xl px-3.5 py-2 text-xs text-white w-64"
                  />
                  <select
                    value={deptCat}
                    onChange={(e) => setDeptCat(e.target.value)}
                    className="bg-[#06132C] border border-cyan-500/30 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {deptCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDepartments.map((d) => {
                  const Icon = DEPT_ICONS[d.icon] || Building2;
                  return (
                    <div key={d.id} className="glass-panel glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${d.accentColor}22`, border: `1px solid ${d.accentColor}55` }}
                          >
                            <Icon className="w-5 h-5" style={{ color: d.accentColor }} />
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-white/10 text-cyan-200 font-bold">{d.code}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 font-semibold">
                              SLA: {d.slaHours}h
                            </span>
                          </div>
                        </div>
                        <h3 className="text-base font-bold text-white mt-3">{d.nameEn}</h3>
                        <div className="text-xs text-cyan-200 font-medium mt-0.5">{d.nameKn}</div>
                        <p className="text-xs text-slate-300 mt-2">
                          {lang === 'kn' ? d.descriptionKn : d.descriptionEn}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          Helpline: <strong className="text-white">{d.helpline}</strong> • {d.stats?.resolved || 0}/{d.stats?.total || 0} resolved
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPreselectedDeptId(d.id);
                            setActivePage('report');
                          }}
                          className="text-amber-400 font-bold hover:underline"
                        >
                          Raise Issue →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {activePage === 'report' && (
            <motion.div
              key="report"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="px-4 py-8"
            >
              <ComplaintForm
                user={user}
                lang={lang}
                t={t}
                districts={districts}
                departments={departments}
                initialDepartmentId={preselectedDeptId}
                onRequireLogin={() => setAuthOpen(true)}
                onSubmitted={(created) => {
                  loadBootstrapData();
                  loadNotifications();
                  setTrackTargetId(created.trackingId);
                  setActivePage('track');
                }}
              />
            </motion.div>
          )}

          {activePage === 'track' && (
            <motion.div
              key="track"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="px-4 py-8"
            >
              <TrackComplaint
                user={user}
                initialTrackingId={trackTargetId}
                onRequireLogin={() => setAuthOpen(true)}
              />
            </motion.div>
          )}

          {(activePage === 'map' || activePage === 'cockpit') && (
            <motion.div
              key="map-cockpit"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-[1400px] mx-auto px-4 py-6"
            >
              <LiveMapCockpit
                districts={districts}
                departments={departments}
                complaints={complaints}
                projects={projects}
                borderCoords={borderCoords}
                initialMode={activePage === 'cockpit' ? 'cockpit' : 'map'}
                onInspectComplaint={(trackingId) => {
                  setTrackTargetId(trackingId);
                  setActivePage('track');
                }}
              />
            </motion.div>
          )}

          {activePage === 'officer' && (
            <motion.div
              key="officer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="px-4 py-8"
            >
              <OfficerPortal
                user={user}
                onRequireLogin={() => setAuthOpen(true)}
                onRefreshAll={loadBootstrapData}
              />
            </motion.div>
          )}

          {activePage === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="px-4 py-8"
            >
              <AdminPortal
                user={user}
                districts={districts}
                departments={departments}
                onRequireLogin={() => setAuthOpen(true)}
                onRefreshAll={loadBootstrapData}
              />
            </motion.div>
          )}

          {activePage === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto px-4 py-10 space-y-6"
            >
              <div className="glass-panel rounded-2xl p-8 space-y-4">
                <h2 className="text-2xl font-bold text-white">About Karnataka CivicConnect</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Karnataka CivicConnect is an independent civic technology prototype designed to unite citizens across Karnataka's 31 districts—from rural Gram Panchayats to urban Municipal Corporations—with department officers and state administrators on one transparent platform.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
                  <div className="p-4 rounded-xl bg-[#06132C] border border-cyan-500/20">
                    <div className="font-bold text-cyan-300 mb-1">6-Tier Karnataka Geo Architecture</div>
                    <p className="text-slate-300">
                      Supports District → Taluk → Hobli → Village / City → Gram Panchayat / Municipality → Ward with WGS84 coordinates and PostGIS spatial schema.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#06132C] border border-cyan-500/20">
                    <div className="font-bold text-amber-300 mb-1">AI & Bilingual Kannada Support</div>
                    <p className="text-slate-300">
                      Includes Kannada & English UI, voice-to-text grievance entry, automatic department/priority classification, duplicate geo-detection, and image damage pre-screening.
                    </p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200">
                  <strong>Transparency Notice:</strong> This is an independent civic technology project for demonstration and civic engineering evaluation. It is not an official Government of Karnataka portal and does not claim official government authorization. Seeded records are clearly labelled as Demo Data.
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer (Image 5 Blueprint) */}
      <footer className="border-t border-cyan-400/15 bg-[#030A1A]/90 py-4 px-4 mt-8">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="italic text-slate-300">{t.disclaimer}</span>
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-[10px] font-semibold">
              AI & Geo Engine: {javaStatus}
            </span>
          </div>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-cyan-300">
              {t.privacyPolicy}
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-cyan-300">
              {t.termsOfUse}
            </button>
            <button type="button" onClick={() => setLegalModal('contact')} className="hover:text-cyan-300">
              {t.contactUs}
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        districts={districts}
        onAuthSuccess={handleAuthSuccess}
      />

      {legalModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel rounded-2xl p-6 space-y-3 border border-cyan-400/35">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white capitalize">{legalModal}</h3>
              <button type="button" onClick={() => setLegalModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {legalModal === 'privacy' &&
                'Citizen contact numbers, emails, and uploaded evidence photos are protected by role-based access control. Public maps mask citizen PII and show only anonymized civic location markers.'}
              {legalModal === 'terms' &&
                'Karnataka CivicConnect is an independent civic technology project. Users should file accurate civic reports without uploading sensitive personal identification numbers.'}
              {legalModal === 'contact' &&
                'CivicConnect Engineering Desk • Bengaluru, Karnataka • Support Email: hello@civicconnect.ka.demo (Demo Contact).'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
